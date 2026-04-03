import { AuthService, AuthResponse } from '@backend/auth/auth.service';
import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import { Public } from '@backend/auth/decorators/public.decorator';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
} from '@backend/auth/dto/auth.dto';
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

function setAuthCookies(res: Response, result: AuthResponse) {
  res.cookie('access_token', result.accessToken, {
    ...COOKIE_OPTIONS,
    maxAge: 15 * 60 * 1000, // 15 minutes
  });
  res.cookie('refresh_token', result.refreshToken, {
    ...COOKIE_OPTIONS,
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });
}

function clearAuthCookies(res: Response) {
  res.clearCookie('access_token', { path: '/' });
  res.clearCookie('refresh_token', { path: '/' });
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  // Registration requires authentication — only workspace admins can create users
  // via POST /workspaces/:id/members. This endpoint is kept for internal use.
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.register(dto.username, dto.password, dto.displayName);
    setAuthCookies(res, result);
    return {
      message: 'Registration successful',
      data: { user: result.user },
    };
  }

  @Post('login')
  @Public()
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto.username, dto.password);
    setAuthCookies(res, result);
    return {
      message: 'Login successful',
      data: { user: result.user },
    };
  }

  @Post('refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) {
      clearAuthCookies(res);
      return { message: 'No refresh token', data: null };
    }
    const result = await this.authService.refreshAccessToken(refreshToken);
    setAuthCookies(res, result);
    return {
      message: 'Token refreshed',
      data: { user: result.user },
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser() userId: string, @Res({ passthrough: true }) res: Response) {
    await this.authService.revokeRefreshTokensForUser(userId);
    clearAuthCookies(res);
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
  async changePassword(
    @CurrentUser() userId: string,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response
  ) {
    await this.authService.changePassword(userId, dto.currentPassword, dto.newPassword);
    clearAuthCookies(res);
    return {
      message: 'Password changed successfully',
    };
  }
}
