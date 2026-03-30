import { IsArray, IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateMemberDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;

  @IsString()
  @IsOptional()
  displayName?: string;

  @IsString()
  @IsOptional()
  @IsEnum(['ADMIN', 'MEMBER'])
  role?: string;
}

export class BulkCreateMembersDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateMemberDto)
  members: CreateMemberDto[];
}

export class UpdateMemberDto {
  @IsString()
  @IsOptional()
  displayName?: string;

  @IsString()
  @IsOptional()
  @IsEnum(['ADMIN', 'MEMBER'])
  role?: string;

  @IsString()
  @IsOptional()
  @MinLength(8)
  password?: string;
}

export class ActivateMemberDto {
  @IsBoolean()
  @IsNotEmpty()
  isActive: boolean;
}
