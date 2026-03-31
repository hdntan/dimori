import {
  IsEnum,
  IsIP,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export enum ServerProvider {
  HOSTINGER = 'HOSTINGER',
  AWS = 'AWS',
  GOOGLE_CLOUD = 'GOOGLE_CLOUD',
  DIGITAL_OCEAN = 'DIGITAL_OCEAN',
  LINODE = 'LINODE',
  OTHER = 'OTHER',
}

export enum ServerStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
}

export class CreateServerDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  ipAddress: string;

  @IsEnum(ServerProvider)
  provider: ServerProvider;

  @IsString()
  @IsOptional()
  sshUser?: string;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(65535)
  sshPort?: number;

  @IsString()
  @IsOptional()
  os?: string;

  @IsString()
  @IsOptional()
  cpu?: string;

  @IsString()
  @IsOptional()
  ram?: string;

  @IsString()
  @IsOptional()
  disk?: string;

  @IsString()
  @IsOptional()
  region?: string;

  @IsNumber()
  @IsOptional()
  monthlyCost?: number;

  @IsString()
  @IsOptional()
  expiryDate?: string;

  @IsEnum(ServerStatus)
  @IsOptional()
  status?: ServerStatus;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateServerDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  ipAddress?: string;

  @IsEnum(ServerProvider)
  @IsOptional()
  provider?: ServerProvider;

  @IsString()
  @IsOptional()
  sshUser?: string;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(65535)
  sshPort?: number;

  @IsString()
  @IsOptional()
  os?: string;

  @IsString()
  @IsOptional()
  cpu?: string;

  @IsString()
  @IsOptional()
  ram?: string;

  @IsString()
  @IsOptional()
  disk?: string;

  @IsString()
  @IsOptional()
  region?: string;

  @IsNumber()
  @IsOptional()
  monthlyCost?: number;

  @IsString()
  @IsOptional()
  expiryDate?: string;

  @IsEnum(ServerStatus)
  @IsOptional()
  status?: ServerStatus;

  @IsString()
  @IsOptional()
  notes?: string;
}
