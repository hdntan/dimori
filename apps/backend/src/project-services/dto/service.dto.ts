import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateServiceDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  type?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  serverInfo?: string;

  @IsString()
  @IsOptional()
  sshCommand?: string;

  @IsArray()
  @IsOptional()
  techStack?: string[];

  @IsOptional()
  urls?: Record<string, string>;
}

export class UpdateServiceDto extends CreateServiceDto {
  @IsNumber()
  @IsOptional()
  sortOrder?: number;
}

export class EncryptSecretDto {
  @IsString()
  @IsNotEmpty()
  field: 'env' | 'credentials';

  @IsString()
  @IsNotEmpty()
  environment: string;

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsString()
  @IsNotEmpty()
  superPassword: string;
}

export class DecryptSecretDto {
  @IsString()
  @IsNotEmpty()
  field: 'env' | 'credentials';

  @IsString()
  @IsNotEmpty()
  environment: string;

  @IsString()
  @IsNotEmpty()
  superPassword: string;
}

export class BatchDecryptDto {
  @IsString()
  @IsNotEmpty()
  superPassword: string;
}
