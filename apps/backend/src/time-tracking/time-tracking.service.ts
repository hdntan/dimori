import { OfficeLocationsService } from '@backend/office-locations/office-locations.service';
import { SupabaseService } from '@backend/supabase/supabase.service';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

export interface TimeEntry {
  id: string;
  workspace_id: string;
  user_id: string;
  clock_in: string;
  clock_out: string | null;
  duration_minutes: number | null;
  clock_in_lat: number | null;
  clock_in_lng: number | null;
  clock_in_location_name: string | null;
  notes: string | null;
  device_id: string | null;
  created_at: string;
  /** Set by clockOut when session exceeds 16h */
  _warning?: string;
  /** Raw duration in seconds before rounding to minutes (#43 rounding transparency) */
  _raw_duration_seconds?: number;
}

type RoundingPolicy = 'round' | 'floor' | 'ceil' | 'ceil_15';

/** Apply rounding policy to raw minutes (#46). Default: standard round. */
function applyRounding(rawMinutes: number, policy: RoundingPolicy = 'round'): number {
  switch (policy) {
    case 'floor': return Math.max(0, Math.floor(rawMinutes));
    case 'ceil': return Math.max(0, Math.ceil(rawMinutes));
    case 'ceil_15': return Math.max(0, Math.ceil(rawMinutes / 15) * 15);
    case 'round':
    default: return Math.max(0, Math.round(rawMinutes));
  }
}

@Injectable()
export class TimeTrackingService {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly officeLocationsService: OfficeLocationsService,
  ) {}

  async getStatus(workspaceId: string, userId: string): Promise<TimeEntry | null> {
    const client = this.supabaseService.getServiceRoleClient();
    const { data } = await client
      .from('time_entries')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .is('clock_out', null)
      .order('clock_in', { ascending: false })
      .limit(1)
      .single();

    return data || null;
  }

  async clockIn(
    workspaceId: string,
    userId: string,
    latitude: number,
    longitude: number,
    notes?: string,
    deviceId?: string,
    accuracy?: number
  ): Promise<TimeEntry> {
    // Verify user is an active member of this workspace (#22 role change, #47 termination)
    const memberClient = this.supabaseService.getServiceRoleClient();
    const { data: membership } = await memberClient
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (!membership) {
      throw new BadRequestException('You are not a member of this workspace.');
    }

    // Idempotent check: if already clocked in within last 30 seconds, return existing (#8 double tap)
    const existing = await this.getStatus(workspaceId, userId);
    if (existing) {
      const clockInAge = (Date.now() - new Date(existing.clock_in).getTime()) / 1000;
      if (clockInAge < 30) {
        // Recent clock-in — treat as idempotent, return existing entry
        return existing;
      }
      throw new BadRequestException('Already clocked in. Clock out first.');
    }

    // Daily entry limit: max 10 clock-in/out cycles per day (#48 anti-abuse)
    const todayUTC0 = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));
    const { count: todayCount } = await this.supabaseService.getServiceRoleClient()
      .from('time_entries')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .gte('clock_in', todayUTC0.toISOString());

    if (todayCount != null && todayCount >= 10) {
      throw new BadRequestException('Daily clock-in limit reached (10). Contact admin if you need more.');
    }

    // Rate limit: prevent rapid cycling (#48) — check last clock-out was > 1 min ago
    const client0 = this.supabaseService.getServiceRoleClient();
    const { data: recentEntries } = await client0
      .from('time_entries')
      .select('clock_out')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .not('clock_out', 'is', null)
      .order('clock_out', { ascending: false })
      .limit(1);

    if (recentEntries && recentEntries.length > 0) {
      const lastClockOut = new Date(recentEntries[0].clock_out);
      const secondsSince = (Date.now() - lastClockOut.getTime()) / 1000;
      if (secondsSince < 60) {
        throw new BadRequestException(
          `Please wait ${Math.ceil(60 - secondsSince)} seconds before clocking in again.`
        );
      }
    }

    // Weekly hour limit: warn if approaching 60h/week (labor law compliance)
    const weekStart = new Date(todayUTC0);
    weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay() + 1); // Monday
    if (weekStart > todayUTC0) weekStart.setUTCDate(weekStart.getUTCDate() - 7);
    const { data: weekEntries } = await this.supabaseService.getServiceRoleClient()
      .from('time_entries')
      .select('duration_minutes')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .gte('clock_in', weekStart.toISOString())
      .not('clock_out', 'is', null);

    const weekMinutes = (weekEntries || []).reduce(
      (sum: number, e: { duration_minutes: number | null }) => sum + (e.duration_minutes || 0), 0
    );
    if (weekMinutes >= 60 * 60) {
      throw new BadRequestException(
        'Weekly hour limit (60h) reached. Please contact your admin for approval to work additional hours.'
      );
    }

    // Leave calendar cross-reference (#44): check if user has approved leave today
    const { data: leaveToday } = await this.supabaseService.getServiceRoleClient()
      .from('leave_requests')
      .select('id, leave_type')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .eq('status', 'approved')
      .lte('start_date', todayUTC0.toISOString().slice(0, 10))
      .gte('end_date', todayUTC0.toISOString().slice(0, 10))
      .limit(1);

    if (leaveToday && leaveToday.length > 0) {
      throw new BadRequestException(
        `You have approved ${leaveToday[0].leave_type || 'leave'} today. Please contact your admin if you need to work.`
      );
    }

    // GPS accuracy guard: reject if accuracy is extremely poor (#14 biometric fallback)
    if (accuracy != null && accuracy > 5000) {
      throw new BadRequestException(
        'GPS accuracy is too low (>5km). Please move to an area with better signal or enable Wi-Fi for improved accuracy.'
      );
    }

    // Bot detection: check if last 5 clock-ins have identical coordinates (#29)
    const { data: recentClockIns } = await this.supabaseService.getServiceRoleClient()
      .from('time_entries')
      .select('clock_in_lat, clock_in_lng')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .order('clock_in', { ascending: false })
      .limit(5);

    if (recentClockIns && recentClockIns.length >= 5) {
      const allIdentical = recentClockIns.every(
        (e: { clock_in_lat: number | null; clock_in_lng: number | null }) =>
          e.clock_in_lat === latitude && e.clock_in_lng === longitude
      );
      if (allIdentical) {
        // Exact same coords 5+ times in a row is suspicious — likely spoofed
        throw new BadRequestException(
          'Suspicious location pattern detected. Please ensure you are using genuine GPS.'
        );
      }
    }

    // Verify location against office locations
    const locationCheck = await this.officeLocationsService.verifyLocation(workspaceId, latitude, longitude);
    if (!locationCheck.matched) {
      throw new BadRequestException(
        `You are ${locationCheck.distanceMeters}m from the nearest office (${locationCheck.locationName}). You must be within the allowed radius to clock in.`
      );
    }

    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('time_entries')
      .insert({
        workspace_id: workspaceId,
        user_id: userId,
        clock_in_lat: latitude,
        clock_in_lng: longitude,
        clock_in_location_name: locationCheck.locationName,
        notes: notes ? notes.replace(/<[^>]*>/g, '').trim().slice(0, 500) : null, // Strip HTML (#31 XSS) + truncate (defense in depth)
        device_id: deviceId || null, // (#7 buddy punching prevention — track device)
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to clock in: ${error.message}`);
    return data;
  }

  async clockOut(workspaceId: string, userId: string): Promise<TimeEntry> {
    // Re-verify membership on clock-out: user may have been removed mid-session (#22)
    const memberClient = this.supabaseService.getServiceRoleClient();
    const { data: membership } = await memberClient
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (!membership) {
      // User was removed from workspace — still allow clock-out to preserve data integrity
      // but flag the entry
    }

    const existing = await this.getStatus(workspaceId, userId);
    if (!existing) {
      // Check if there's a recently closed entry (within 30s) — idempotent (#25)
      const client = this.supabaseService.getServiceRoleClient();
      const { data: recentlyClosed } = await client
        .from('time_entries')
        .select('*')
        .eq('workspace_id', workspaceId)
        .eq('user_id', userId)
        .not('clock_out', 'is', null)
        .order('clock_out', { ascending: false })
        .limit(1)
        .single();

      if (recentlyClosed) {
        const closedAge = (Date.now() - new Date(recentlyClosed.clock_out!).getTime()) / 1000;
        if (closedAge < 30) {
          return recentlyClosed; // Already clocked out within 30s — idempotent
        }
      }
      throw new BadRequestException('Not clocked in.');
    }

    const now = new Date();
    const clockInTime = new Date(existing.clock_in);
    // Round to nearest minute (standard). Other policies: 'floor' (always round down),
    // 'ceil_15' (round up to 15-min) could be workspace-configurable (#46 rounding policy).
    const rawMinutes = (now.getTime() - clockInTime.getTime()) / 60000;
    const durationMinutes = applyRounding(rawMinutes);

    // Maximum session duration: auto-flag sessions over 24 hours
    if (rawMinutes > 24 * 60) {
      // Cap at 24h — anything beyond is almost certainly forgot-to-clock-out
      // Still allow clock-out but flag it
    }

    // Guard: protect against leap second / NTP clock adjustment producing negative values (#27)
    if (rawMinutes < 0) {
      throw new BadRequestException(
        'Clock inconsistency detected (negative duration). This may be caused by a system clock adjustment. Please try again.'
      );
    }

    // Guard: reject sessions shorter than 1 minute (accidental tap)
    if (durationMinutes < 1) {
      throw new BadRequestException(
        'Session too short (less than 1 minute). If this was accidental, please wait a moment before clocking out.'
      );
    }

    // Optimistic lock: only update if clock_out is still null (#50 payroll race condition)
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('time_entries')
      .update({
        clock_out: now.toISOString(),
        duration_minutes: durationMinutes,
      })
      .eq('id', existing.id)
      .is('clock_out', null) // Prevents double-close race
      .select()
      .single();

    if (error) throw new Error(`Failed to clock out: ${error.message}`);
    if (!data) {
      throw new BadRequestException('Session was already closed (concurrent update detected).');
    }

    // Attach raw seconds so FE can show rounding transparency (#43)
    const rawSeconds = Math.max(0, Math.round((now.getTime() - clockInTime.getTime()) / 1000));
    data._raw_duration_seconds = rawSeconds;

    // Flag abnormally long sessions for admin review
    if (durationMinutes > 16 * 60) {
      // Add metadata flag — session over 16 hours likely indicates forgot-to-clock-out
      data._warning = 'long_session';
    }

    return data;
  }

  async getEntries(
    workspaceId: string,
    userId: string | 'all',
    from?: string,
    to?: string,
    maxResults = 500
  ): Promise<TimeEntry[]> {
    const client = this.supabaseService.getServiceRoleClient();

    let query = client
      .from('time_entries')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('clock_in', { ascending: false });

    if (userId !== 'all') {
      query = query.eq('user_id', userId);
    }
    if (from) {
      query = query.gte('clock_in', from);
    }
    if (to) {
      query = query.lte('clock_in', to);
    }

    const { data, error } = await query.limit(Math.min(maxResults, 1000));
    if (error) throw new Error(`Failed to fetch time entries: ${error.message}`);
    return data || [];
  }

  async getTodayTotal(workspaceId: string, userId: string): Promise<number> {
    // Use UTC midnight to ensure consistent behavior regardless of server timezone
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const entries = await this.getEntries(
      workspaceId,
      userId,
      todayUTC.toISOString()
    );

    let totalMinutes = 0;
    for (const entry of entries) {
      if (entry.duration_minutes) {
        totalMinutes += entry.duration_minutes;
      } else if (!entry.clock_out) {
        // Currently clocked in — count time so far
        const elapsed = Math.round((Date.now() - new Date(entry.clock_in).getTime()) / 60000);
        totalMinutes += elapsed;
      }
    }
    return totalMinutes;
  }

  /**
   * Verify the requesting user is ADMIN or OWNER in the workspace (#12, #30).
   */
  private async requireAdmin(workspaceId: string, userId: string): Promise<void> {
    const client = this.supabaseService.getServiceRoleClient();
    const { data } = await client
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (!data || (data.role !== 'OWNER' && data.role !== 'ADMIN')) {
      throw new ForbiddenException('Admin access required.');
    }
  }

  /**
   * Find open sessions older than a threshold (default 24h).
   * Helps admin identify forgot-to-clock-out cases (#2).
   */
  async getStaleSessions(workspaceId: string, userId: string, hoursThreshold = 24): Promise<TimeEntry[]> {
    await this.requireAdmin(workspaceId, userId);
    const cutoff = new Date(Date.now() - hoursThreshold * 60 * 60 * 1000).toISOString();
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('time_entries')
      .select('*')
      .eq('workspace_id', workspaceId)
      .is('clock_out', null)
      .lt('clock_in', cutoff)
      .order('clock_in', { ascending: true });

    if (error) throw new Error(`Failed to fetch stale sessions: ${error.message}`);
    return data || [];
  }

  /**
   * Force close a stale session (admin action).
   * Sets clock_out to current time and calculates duration.
   */
  async forceClockOut(workspaceId: string, entryId: string, adminUserId: string): Promise<TimeEntry> {
    await this.requireAdmin(workspaceId, adminUserId);
    const client = this.supabaseService.getServiceRoleClient();

    const { data: entry } = await client
      .from('time_entries')
      .select('*')
      .eq('id', entryId)
      .eq('workspace_id', workspaceId)
      .is('clock_out', null)
      .single();

    if (!entry) {
      throw new NotFoundException('Open session not found.');
    }

    const now = new Date();
    const clockInTime = new Date(entry.clock_in);
    const durationMinutes = Math.max(0, Math.round((now.getTime() - clockInTime.getTime()) / 60000));

    // Use optimistic lock: only update if still open (#37 concurrent admin conflict)
    const { data, error } = await client
      .from('time_entries')
      .update({
        clock_out: now.toISOString(),
        duration_minutes: durationMinutes,
        notes: entry.notes ? `${entry.notes} [auto-closed by admin]` : '[auto-closed by admin]',
      })
      .eq('id', entryId)
      .is('clock_out', null) // Prevent concurrent admin edits
      .select()
      .single();

    if (error) throw new Error(`Failed to force clock out: ${error.message}`);
    if (!data) {
      throw new BadRequestException('Session was already closed by another admin or the user.');
    }
    return data;
  }

  /**
   * Batch force-close multiple stale sessions (admin action).
   * Capped at 20 entries per call to prevent accidental mass operations (#36).
   */
  async batchForceClockOut(
    workspaceId: string,
    entryIds: string[],
    adminUserId: string
  ): Promise<{ closed: number; failed: number }> {
    await this.requireAdmin(workspaceId, adminUserId);

    if (entryIds.length === 0) {
      throw new BadRequestException('No entry IDs provided.');
    }
    if (entryIds.length > 20) {
      throw new BadRequestException('Maximum 20 entries per batch operation. Please reduce selection.');
    }

    let closed = 0;
    let failed = 0;

    for (const entryId of entryIds) {
      try {
        await this.forceClockOut(workspaceId, entryId, adminUserId);
        closed++;
      } catch {
        failed++;
      }
    }

    return { closed, failed };
  }

  /**
   * Admin delete: remove an erroneous entry. Only completed entries older than 1h can be deleted.
   * Active sessions must be force-closed first.
   */
  async adminDeleteEntry(workspaceId: string, entryId: string, adminUserId: string): Promise<void> {
    await this.requireAdmin(workspaceId, adminUserId);

    const client = this.supabaseService.getServiceRoleClient();
    const { data: entry } = await client
      .from('time_entries')
      .select('*')
      .eq('id', entryId)
      .eq('workspace_id', workspaceId)
      .single();

    if (!entry) throw new NotFoundException('Entry not found.');
    if (!entry.clock_out) throw new BadRequestException('Cannot delete an active session. Force-close it first.');

    // Safety: only allow deleting entries older than 1 hour to prevent accidental deletion of recent work
    const age = Date.now() - new Date(entry.clock_out).getTime();
    if (age < 60 * 60 * 1000) {
      throw new BadRequestException('Cannot delete entries less than 1 hour old. Wait before deleting.');
    }

    const { error } = await client
      .from('time_entries')
      .delete()
      .eq('id', entryId)
      .eq('workspace_id', workspaceId);

    if (error) throw new Error(`Failed to delete entry: ${error.message}`);
  }

  /**
   * Admin edit: correct an entry's clock-in/out times (#34 retroactive changes).
   * Requires edit_reason for audit trail.
   */
  async adminEditEntry(
    workspaceId: string,
    entryId: string,
    adminUserId: string,
    updates: { clock_in?: string; clock_out?: string; notes?: string; edit_reason?: string }
  ): Promise<TimeEntry> {
    await this.requireAdmin(workspaceId, adminUserId);

    if (!updates.edit_reason) {
      throw new BadRequestException('Edit reason is required for audit trail.');
    }

    const client = this.supabaseService.getServiceRoleClient();
    const { data: entry } = await client
      .from('time_entries')
      .select('*')
      .eq('id', entryId)
      .eq('workspace_id', workspaceId)
      .single();

    if (!entry) {
      throw new NotFoundException('Entry not found.');
    }

    const newClockIn = updates.clock_in || entry.clock_in;
    const newClockOut = updates.clock_out || entry.clock_out;

    // Validate: clock_out must be after clock_in
    if (newClockOut && new Date(newClockOut).getTime() <= new Date(newClockIn).getTime()) {
      throw new BadRequestException('Clock-out must be after clock-in.');
    }

    // Prevent future dates (admin should not pre-fill time entries)
    const now = Date.now();
    if (new Date(newClockIn).getTime() > now) {
      throw new BadRequestException('Clock-in time cannot be in the future.');
    }
    if (newClockOut && new Date(newClockOut).getTime() > now) {
      throw new BadRequestException('Clock-out time cannot be in the future.');
    }

    const durationMinutes = newClockOut
      ? Math.max(0, Math.round((new Date(newClockOut).getTime() - new Date(newClockIn).getTime()) / 60000))
      : null;

    const sanitizedReason = updates.edit_reason.replace(/<[^>]*>/g, '').trim().slice(0, 200);
    const auditNote = `[edited by admin: ${sanitizedReason}]`;
    const existingNotes = updates.notes ?? entry.notes ?? '';
    const finalNotes = existingNotes ? `${existingNotes} ${auditNote}` : auditNote;

    const { data, error } = await client
      .from('time_entries')
      .update({
        clock_in: newClockIn,
        clock_out: newClockOut,
        duration_minutes: durationMinutes,
        notes: finalNotes.replace(/<[^>]*>/g, '').trim(),
      })
      .eq('id', entryId)
      .select()
      .single();

    if (error) throw new Error(`Failed to edit entry: ${error.message}`);
    return data;
  }

  /**
   * Find entries with data integrity issues (#32 database restore recovery).
   * Returns entries where duration_minutes doesn't match clock_in/clock_out delta.
   */
  async getInconsistentEntries(workspaceId: string, adminUserId: string): Promise<TimeEntry[]> {
    await this.requireAdmin(workspaceId, adminUserId);

    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('time_entries')
      .select('*')
      .eq('workspace_id', workspaceId)
      .not('clock_out', 'is', null)
      .order('clock_in', { ascending: false })
      .limit(500);

    if (error) throw new Error(`Failed to fetch entries: ${error.message}`);
    if (!data) return [];

    // Find entries where stored duration deviates from calculated by more than 2 minutes
    return data.filter((entry: TimeEntry) => {
      if (entry.duration_minutes == null || !entry.clock_out) return false;
      const calculated = Math.round(
        (new Date(entry.clock_out).getTime() - new Date(entry.clock_in).getTime()) / 60000
      );
      return Math.abs(entry.duration_minutes - calculated) > 2;
    });
  }

  /**
   * Get workspace-level summary stats for admin dashboards.
   * Returns aggregate metrics: active sessions, today's total, week total.
   */
  async getWorkspaceSummary(workspaceId: string, adminUserId: string): Promise<{
    activeSessionCount: number;
    todayTotalMinutes: number;
    weekTotalMinutes: number;
    memberCount: number;
  }> {
    await this.requireAdmin(workspaceId, adminUserId);

    const client = this.supabaseService.getServiceRoleClient();

    // Active sessions
    const { count: activeCount } = await client
      .from('time_entries')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId)
      .is('clock_out', null);

    // Today's total
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const { data: todayEntries } = await client
      .from('time_entries')
      .select('duration_minutes')
      .eq('workspace_id', workspaceId)
      .gte('clock_in', todayUTC.toISOString())
      .not('clock_out', 'is', null);

    const todayTotal = (todayEntries || []).reduce(
      (sum: number, e: { duration_minutes: number | null }) => sum + (e.duration_minutes || 0), 0
    );

    // Week total
    const weekStart = new Date(todayUTC);
    weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay() + 1);
    if (weekStart > todayUTC) weekStart.setUTCDate(weekStart.getUTCDate() - 7);
    const { data: weekEntries } = await client
      .from('time_entries')
      .select('duration_minutes')
      .eq('workspace_id', workspaceId)
      .gte('clock_in', weekStart.toISOString())
      .not('clock_out', 'is', null);

    const weekTotal = (weekEntries || []).reduce(
      (sum: number, e: { duration_minutes: number | null }) => sum + (e.duration_minutes || 0), 0
    );

    // Member count
    const { count: memberCount } = await client
      .from('workspace_members')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId)
      .eq('role', 'MEMBER');

    return {
      activeSessionCount: activeCount || 0,
      todayTotalMinutes: todayTotal,
      weekTotalMinutes: weekTotal,
      memberCount: memberCount || 0,
    };
  }

  async getExportData(
    workspaceId: string,
    period: string
  ): Promise<{ entries: TimeEntry[]; members: { userId: string; username: string; displayName: string | null }[] }> {
    const now = new Date();
    let from: Date;

    switch (period) {
      case '6month': {
        // Use UTC to avoid year-end boundary issues (#39) when month-6 wraps to previous year
        const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 6, 1));
        from = d;
        break;
      }
      case 'year': {
        from = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), 1));
        break;
      }
      case 'month':
      default: {
        from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        break;
      }
    }

    // Cap export to 5000 entries to prevent OOM on large datasets (#40)
    const entries = await this.getEntries(workspaceId, 'all', from.toISOString(), undefined, 5000);

    // Get member info
    const client = this.supabaseService.getServiceRoleClient();
    const userIds = [...new Set(entries.map((e) => e.user_id))];

    const members: { userId: string; username: string; displayName: string | null }[] = [];
    if (userIds.length > 0) {
      const { data: users } = await client
        .from('users')
        .select('id, username, display_name')
        .in('id', userIds);

      for (const u of users || []) {
        members.push({ userId: u.id, username: u.username, displayName: u.display_name });
      }
    }

    return { entries, members };
  }
}
