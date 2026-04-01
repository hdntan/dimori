import { IsNumber, IsOptional, IsString } from 'class-validator';

export class ClockInDto {
  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class GetEntriesDto {
  @IsString()
  @IsOptional()
  from?: string;

  @IsString()
  @IsOptional()
  to?: string;

  @IsString()
  @IsOptional()
  userId?: string;
}

export class ExportDto {
  @IsString()
  period: string; // 'month' | '6month' | 'year'
}
