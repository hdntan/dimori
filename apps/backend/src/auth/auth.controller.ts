import { AuthService } from '@backend/auth/auth.service';
import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import { Public } from '@backend/auth/decorators/public.decorator';
import {
  ChangePasswordDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  UpdateProfileDto,
} from '@backend/auth/dto/auth.dto';
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Public()
  async register(@Body() dto: RegisterDto) {
    const result = await this.authService.register(dto.username, dto.password, dto.displayName);
    return {
      message: 'Registration successful',
      data: result,
    };
  }

  @Post('login')
  @Public()
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto) {
    const result = await this.authService.login(dto.username, dto.password);
    return {
      message: 'Login successful',
      data: result,
    };
  }

  @Post('refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshTokenDto) {
    const result = await this.authService.refreshAccessToken(dto.refreshToken);
    return {
      message: 'Token refreshed',
      data: result,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser() userId: string) {
    await this.authService.revokeRefreshTokensForUser(userId);
    return {
      message: 'Logged out successfully',
    };
  }

  @Get('profile')
  async getProfile(@CurrentUser() userId: string) {
    const profile = await this.authService.getProfile(userId);
    return {
      message: 'Profile retrieved',
      data: profile,
    };
  }

  @Put('profile')
  async updateProfile(@CurrentUser() userId: string, @Body() dto: UpdateProfileDto) {
    const profile = await this.authService.updateProfile(userId, {
      displayName: dto.displayName,
    });
    return {
      message: 'Profile updated',
      data: profile,
    };
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(@CurrentUser() userId: string, @Body() dto: ChangePasswordDto) {
    await this.authService.changePassword(userId, dto.currentPassword, dto.newPassword);
    return {
      message: 'Password changed successfully',
    };
  }
}
