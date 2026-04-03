import { IsIn, IsISO8601, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class ClockInDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;

  /** Device fingerprint to detect buddy punching (#7) */
  @IsString()
  @IsOptional()
  @MaxLength(128)
  device_id?: string;

  /** GPS accuracy in meters — low accuracy may indicate spoofing (#14) */
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100000)
  accuracy?: number;

  /** Client timestamp (ISO 8601) for latency-aware timing */
  @IsISO8601()
  @IsOptional()
  client_timestamp?: string;
}

export class GetEntriesDto {
  @IsISO8601()
  @IsOptional()
  from?: string;

  @IsISO8601()
  @IsOptional()
  to?: string;

  @IsString()
  @IsOptional()
  userId?: string;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(1000)
  limit?: number;
}

export class AdminEditEntryDto {
  @IsISO8601()
  @IsOptional()
  clock_in?: string;

  @IsISO8601()
  @IsOptional()
  clock_out?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  edit_reason?: string;
}

export class BatchForceClockOutDto {
  @IsString({ each: true })
  entryIds: string[];
}

export class ExportDto {
  @IsString()
  @IsIn(['month', '6month', 'year'])
  period: string;
}
