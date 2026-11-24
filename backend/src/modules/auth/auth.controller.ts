import { Controller, Post, Get, Body, Res, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiProperty, ApiBody } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

export class LoginDto {
  @ApiProperty({
    example: 'orgadmin@acmecorp.in',
    description: 'User login email (e.g. orgadmin@acmecorp.in, dpo@acmecorp.in, admin@dpdp-platform.gov)',
  })
  email: string;

  @ApiProperty({
    example: 'Password@12345',
    description: 'User password (default demo password is Password@12345)',
  })
  password: string;
}

export class SwitchRoleDto {
  @ApiProperty({
    example: 'dpo@acmecorp.in',
    description: 'Email of demo persona: dpo@acmecorp.in, orgadmin@acmecorp.in, admin@dpdp-platform.gov, privacy@acmecorp.in',
  })
  email: string;
}

@ApiTags('Authentication & Identity')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Authenticate user with email and password' })
  @ApiBody({
    type: LoginDto,
    description: 'Login credentials (default: orgadmin@acmecorp.in / Password@12345)',
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'orgadmin@acmecorp.in' },
        password: { type: 'string', example: 'Password@12345' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Login successful. Returns JWT session token and sets cookie.' })
  async login(@Body() body: LoginDto, @Res() res: Response) {
    const email = body?.email || 'orgadmin@acmecorp.in';
    const password = body?.password || 'Password@12345';
    const result = await this.authService.login(email, password);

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
  @ApiBody({
    type: SwitchRoleDto,
    description: 'Persona email to switch to: dpo@acmecorp.in, orgadmin@acmecorp.in, or admin@dpdp-platform.gov',
    schema: {
      type: 'object',
      properties: {
        email: {
          type: 'string',
          example: 'dpo@acmecorp.in',
          description: 'dpo@acmecorp.in | orgadmin@acmecorp.in | admin@dpdp-platform.gov',
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Switched persona role successfully.' })
  async switchDemoRole(@Body() body: SwitchRoleDto, @Res() res: Response) {
    const targetEmail = body?.email || 'dpo@acmecorp.in';
    const result = await this.authService.switchRole(targetEmail);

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
