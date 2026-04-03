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

export class BatchForceClockOutDto {
  @IsString({ each: true })
  entryIds: string[];
}

export class ExportDto {
  @IsString()
  @IsIn(['month', '6month', 'year'])
  period: string;
}
