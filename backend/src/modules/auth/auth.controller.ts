import { Controller, Post, Get, Body, Res, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

@ApiTags('Authentication & Identity')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Authenticate user with email and password' })
  @ApiResponse({ status: 200, description: 'Login successful. Returns JWT session token and sets cookie.' })
  async login(@Body() body: { email: string; password: string }, @Res() res: Response) {
    const result = await this.authService.login(body.email, body.password);

    res.cookie('dpdp_session', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 86400000, // 24 hours
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: 'Authentication successful',
      token: result.token,
      user: result.user,
    });
  }

  @Post('switch-demo-role')
  @ApiOperation({ summary: 'Switch demo persona session (for compliance testing)' })
  @ApiResponse({ status: 200, description: 'Switched persona role successfully.' })
  async switchDemoRole(@Body() body: { email: string }, @Res() res: Response) {
    const result = await this.authService.switchRole(body.email);

    res.cookie('dpdp_session', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 86400000,
    });

    return res.status(HttpStatus.OK).json({
      success: true,
      message: `Switched session to ${result.user.name} (${result.user.role})`,
      token: result.token,
      user: result.user,
    });
  }

  @Get('me')
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'Get current authenticated user profile and active memberships' })
  async getMe(@CurrentUser() user: UserSessionPayload) {
    return this.authService.getMe(user.userId);
  }

  @Post('logout')
  @ApiOperation({ summary: 'Clear session cookies and log out' })
  async logout(@Res() res: Response) {
    res.clearCookie('dpdp_session');
    res.clearCookie('dpdp_session_token');
    return res.status(HttpStatus.OK).json({
      success: true,
      message: 'Logged out successfully',
    });
  }
}

