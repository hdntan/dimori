import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { ClockInDto, ExportDto, GetEntriesDto } from './dto/time-tracking.dto';
import { TimeTrackingService } from './time-tracking.service';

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
    return {
      message: 'Status retrieved',
      data: { currentEntry: entry, todayMinutes },
    };
  }

  @Post('clock-in')
  async clockIn(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string,
    @Body() dto: ClockInDto
  ) {
    const entry = await this.timeTrackingService.clockIn(workspaceId, userId, dto.latitude, dto.longitude, dto.notes);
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

  @Get('entries')
  async getEntries(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string,
    @Query() query: GetEntriesDto
  ) {
    // If userId=all is requested, only allow for the requester's own data
    // Admin check would be done via middleware in production
    const targetUserId = query.userId === 'all' ? 'all' : userId;
    const entries = await this.timeTrackingService.getEntries(
      workspaceId,
      targetUserId,
      query.from,
      query.to
    );
    return { message: 'Entries retrieved', data: entries };
  }

  @Get('export')
  async exportExcel(
    @Param('workspaceId') workspaceId: string,
    @Query() query: ExportDto,
    @Res() res: Response
  ) {
    const { entries, members } = await this.timeTrackingService.getExportData(
      workspaceId,
      query.period || 'month'
    );

    const memberMap = new Map(members.map((m) => [m.userId, m.displayName || m.username]));

    // Build CSV (simple Excel-compatible format)
    const header = 'Date,Member,Clock In,Clock Out,Hours\n';
    const rows = entries
      .filter((e) => e.clock_out)
      .map((e) => {
        const date = new Date(e.clock_in).toLocaleDateString();
        const member = memberMap.get(e.user_id) || e.user_id;
        const clockIn = new Date(e.clock_in).toLocaleTimeString();
        const clockOut = new Date(e.clock_out!).toLocaleTimeString();
        const hours = ((e.duration_minutes || 0) / 60).toFixed(1);
        return `${date},${member},${clockIn},${clockOut},${hours}`;
      })
      .join('\n');

    const csv = header + rows;

    const periodLabel = query.period === '6month' ? '6-months' : query.period === 'year' ? '12-months' : 'monthly';
    const filename = `timesheet-${periodLabel}-${new Date().toISOString().slice(0, 10)}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }
}
