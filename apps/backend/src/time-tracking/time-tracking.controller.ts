import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import { BadRequestException, Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { AdminEditEntryDto, BatchForceClockOutDto, ClockInDto, ExportDto, GetEntriesDto } from './dto/time-tracking.dto';
import { TimeTrackingService } from './time-tracking.service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateUUID(id: string, label = 'ID'): void {
  if (!UUID_REGEX.test(id)) {
    throw new BadRequestException(`Invalid ${label} format.`);
  }
}

@Controller('workspaces/:workspaceId/time-tracking')
export class TimeTrackingController {
  constructor(private readonly timeTrackingService: TimeTrackingService) {}

  @Get('status')
  async getStatus(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string
  ) {
    const entry = await this.timeTrackingService.getStatus(workspaceId, userId);
    const todayMinutes = await this.timeTrackingService.getTodayTotal(workspaceId, userId);
    // Include elapsed minutes for active session and server timestamp (#42 timezone awareness)
    const elapsedMinutes = entry
      ? Math.max(0, Math.round((Date.now() - new Date(entry.clock_in).getTime()) / 60000))
      : 0;

    return {
      message: 'Status retrieved',
      data: {
        currentEntry: entry,
        todayMinutes,
        elapsedMinutes,
        serverTime: new Date().toISOString(),
      },
    };
  }

  @Post('clock-in')
  async clockIn(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string,
    @Body() dto: ClockInDto
  ) {
    const entry = await this.timeTrackingService.clockIn(workspaceId, userId, dto.latitude, dto.longitude, dto.notes, dto.device_id, dto.accuracy);
    return { message: 'Clocked in', data: entry };
  }

  @Post('clock-out')
  @HttpCode(HttpStatus.OK)
  async clockOut(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string
  ) {
    const entry = await this.timeTrackingService.clockOut(workspaceId, userId);
    return { message: 'Clocked out', data: entry };
  }

  @Get('stale-sessions')
  async getStaleSessions(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string
  ) {
    const sessions = await this.timeTrackingService.getStaleSessions(workspaceId, userId);
    return { message: 'Stale sessions retrieved', data: sessions };
  }

  @Post('force-clock-out/:entryId')
  @HttpCode(HttpStatus.OK)
  async forceClockOut(
    @Param('workspaceId') workspaceId: string,
    @Param('entryId') entryId: string,
    @CurrentUser() userId: string
  ) {
    validateUUID(entryId, 'entry ID');
    const entry = await this.timeTrackingService.forceClockOut(workspaceId, entryId, userId);
    return { message: 'Session force-closed', data: entry };
  }

  @Delete('entries/:entryId')
  @HttpCode(HttpStatus.OK)
  async adminDeleteEntry(
    @Param('workspaceId') workspaceId: string,
    @Param('entryId') entryId: string,
    @CurrentUser() userId: string
  ) {
    validateUUID(entryId, 'entry ID');
    await this.timeTrackingService.adminDeleteEntry(workspaceId, entryId, userId);
    return { message: 'Entry deleted' };
  }

  @Post('entries/:entryId/edit')
  @HttpCode(HttpStatus.OK)
  async adminEditEntry(
    @Param('workspaceId') workspaceId: string,
    @Param('entryId') entryId: string,
    @Body() dto: AdminEditEntryDto,
    @CurrentUser() userId: string
  ) {
    const entry = await this.timeTrackingService.adminEditEntry(workspaceId, entryId, userId, dto);
    return { message: 'Entry updated', data: entry };
  }

  @Post('batch-force-clock-out')
  @HttpCode(HttpStatus.OK)
  async batchForceClockOut(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: BatchForceClockOutDto,
    @CurrentUser() userId: string
  ) {
    const result = await this.timeTrackingService.batchForceClockOut(workspaceId, dto.entryIds, userId);
    return { message: `Batch complete: ${result.closed} closed, ${result.failed} failed`, data: result };
  }

  @Get('summary')
  async getWorkspaceSummary(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string
  ) {
    const summary = await this.timeTrackingService.getWorkspaceSummary(workspaceId, userId);
    return { message: 'Summary retrieved', data: summary };
  }

  @Get('inconsistent-entries')
  async getInconsistentEntries(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string
  ) {
    const entries = await this.timeTrackingService.getInconsistentEntries(workspaceId, userId);
    return { message: 'Inconsistent entries retrieved', data: entries, meta: { count: entries.length } };
  }

  @Get('entries')
  async getEntries(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string,
    @Query() query: GetEntriesDto
  ) {
    // Allow admin to view specific member or all members
    // Non-admins can only see their own entries (#12, #41)
    let targetUserId = userId;
    if (query.userId && query.userId !== userId) {
      // Requesting another user's entries — verify admin
      const client = this.timeTrackingService['supabaseService'].getServiceRoleClient();
      const { data: membership } = await client
        .from('workspace_members')
        .select('role')
        .eq('workspace_id', workspaceId)
        .eq('user_id', userId)
        .single();

      if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ADMIN')) {
        targetUserId = userId; // Silently fall back to own entries
      } else {
        targetUserId = query.userId;
      }
    }
    const limit = query.limit ?? 500;
    const entries = await this.timeTrackingService.getEntries(
      workspaceId,
      targetUserId,
      query.from,
      query.to,
      limit
    );
    return {
      message: 'Entries retrieved',
      data: entries,
      meta: { count: entries.length, limit, truncated: entries.length >= limit },
    };
  }

  @Get('export/ical')
  async exportICal(
    @Param('workspaceId') workspaceId: string,
    @Query() query: ExportDto,
    @CurrentUser() userId: string,
    @Res() res: Response
  ) {
    // iCal export is admin-only (#38 calendar integration)
    await this.timeTrackingService['requireAdmin'](workspaceId, userId);
    const { entries, members } = await this.timeTrackingService.getExportData(
      workspaceId,
      query.period || 'month'
    );

    const memberMap = new Map(members.map((m) => [m.userId, m.displayName || m.username]));

    const events = entries
      .filter((e) => e.clock_out)
      .map((e) => {
        const dtStart = e.clock_in.replace(/[-:]/g, '').replace(/\.\d+/, '');
        const dtEnd = e.clock_out!.replace(/[-:]/g, '').replace(/\.\d+/, '');
        const summary = `Work: ${memberMap.get(e.user_id) || 'Unknown'}`;
        const location = e.clock_in_location_name || '';
        return [
          'BEGIN:VEVENT',
          `DTSTART:${dtStart}`,
          `DTEND:${dtEnd}`,
          `SUMMARY:${summary}`,
          location ? `LOCATION:${location}` : '',
          `UID:${e.id}@dimori`,
          'END:VEVENT',
        ].filter(Boolean).join('\r\n');
      });

    const ical = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Dimori//Time Tracking//EN',
      ...events,
      'END:VCALENDAR',
    ].join('\r\n');

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="timesheet.ics"');
    res.send(ical);
  }

  @Get('export')
  async exportExcel(
    @Param('workspaceId') workspaceId: string,
    @Query() query: ExportDto,
    @CurrentUser() userId: string,
    @Res() res: Response
  ) {
    // Export is admin-only (#12 permission)
    await this.timeTrackingService['requireAdmin'](workspaceId, userId);
    const { entries, members } = await this.timeTrackingService.getExportData(
      workspaceId,
      query.period || 'month'
    );

    const memberMap = new Map(members.map((m) => [m.userId, m.displayName || m.username]));

    // Build CSV with consistent UTC-based formatting
    const header = 'Date,Member,Clock In,Clock Out,Hours,Location,Notes,Status\n';
    const escapeCSV = (val: string) => val.includes(',') || val.includes('"') ? `"${val.replace(/"/g, '""')}"` : val;
    const rows = entries
      .map((e) => {
        const clockInDate = new Date(e.clock_in);
        const date = clockInDate.toISOString().slice(0, 10);
        const member = escapeCSV(memberMap.get(e.user_id) || e.user_id);
        const clockIn = clockInDate.toISOString().slice(11, 16);
        const status = e.clock_out ? 'complete' : 'open';
        const clockOut = e.clock_out ? new Date(e.clock_out).toISOString().slice(11, 16) : '';
        const hours = e.duration_minutes != null ? (e.duration_minutes / 60).toFixed(1) : '';
        const location = escapeCSV(e.clock_in_location_name || '');
        const notes = escapeCSV(e.notes || '');
        return `${date},${member},${clockIn},${clockOut},${hours},${location},${notes},${status}`;
      })
      .join('\n');

    // Summary rows by member
    const memberTotals = new Map<string, number>();
    entries.forEach((e) => {
      const current = memberTotals.get(e.user_id) || 0;
      memberTotals.set(e.user_id, current + (e.duration_minutes || 0));
    });
    const summaryRows = [...memberTotals.entries()]
      .map(([uid, total]) => {
        const name = escapeCSV(memberMap.get(uid) || uid);
        return `,,,,,,,"SUMMARY: ${name} = ${(total / 60).toFixed(1)}h"`;
      })
      .join('\n');

    // BOM prefix for Excel UTF-8 compatibility (#26 export edge case)
    const bom = '\uFEFF';
    const csv = bom + header + rows + (summaryRows ? '\n' + summaryRows : '');

    const allowedPeriods: Record<string, string> = { '6month': '6-months', year: '12-months', month: 'monthly' };
    const periodLabel = allowedPeriods[query.period] || 'monthly';
    const dateStr = new Date().toISOString().slice(0, 10);
    // Sanitize filename components to prevent header injection
    const filename = `timesheet-${periodLabel}-${dateStr}.csv`.replace(/[^a-zA-Z0-9._-]/g, '');

    const csvBuffer = Buffer.from(csv, 'utf-8');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Length', csvBuffer.length);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvBuffer);
  }
}
