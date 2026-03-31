import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export enum SslStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  NONE = 'NONE',
}

export class CreateDomainDto {
  @IsString()
  @IsNotEmpty()
  domainName: string;

  @IsString()
  @IsOptional()
  registrar?: string;

  @IsUUID()
  @IsOptional()
  serverId?: string;

  @IsEnum(SslStatus)
  @IsOptional()
  sslStatus?: SslStatus;

  @IsString()
  @IsOptional()
  expiryDate?: string;

  @IsString()
  @IsOptional()
  dnsProvider?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateDomainDto {
  @IsString()
  @IsOptional()
  domainName?: string;

  @IsString()
  @IsOptional()
  registrar?: string;

  @IsUUID()
  @IsOptional()
  serverId?: string | null;

  @IsEnum(SslStatus)
  @IsOptional()
  sslStatus?: SslStatus;

  @IsString()
  @IsOptional()
  expiryDate?: string;

  @IsString()
  @IsOptional()
  dnsProvider?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
