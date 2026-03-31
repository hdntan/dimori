import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTechStackDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  color?: string;
}
