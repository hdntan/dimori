import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import { ChangePasswordDto, SetupVaultDto, VerifyVaultDto } from '@backend/vault/dto/vault.dto';
import { VaultService } from '@backend/vault/vault.service';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';

@Controller('vault')
export class VaultController {
  constructor(private readonly vaultService: VaultService) {}

  @Get('status')
  async getVaultStatus(@AuthToken() token: string, @Query('workspaceId') workspaceId: string) {
    const status = await this.vaultService.getVaultStatus(token, workspaceId);
    return { message: 'Vault status retrieved', data: status };
  }

  @Post('setup')
  async setupVault(
    @AuthToken() token: string,
    @CurrentUser() userId: string,
    @Body() dto: SetupVaultDto
  ) {
    await this.vaultService.setupVault(token, dto.workspaceId, dto.superPassword, userId);
    return {
      message: 'Vault configured successfully',
      data: { isConfigured: true, workspaceId: dto.workspaceId },
    };
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyPassword(@AuthToken() token: string, @Body() dto: VerifyVaultDto) {
    const result = await this.vaultService.verifyPassword(
      token,
      dto.workspaceId,
      dto.superPassword
    );
    return { message: result.valid ? 'Password verified' : 'Invalid password', data: result };
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(@AuthToken() token: string, @Body() dto: ChangePasswordDto) {
    await this.vaultService.changePassword(
      token,
      dto.workspaceId,
      dto.currentPassword,
      dto.newPassword
    );
    return { message: 'Password changed and all data re-encrypted' };
  }
}
