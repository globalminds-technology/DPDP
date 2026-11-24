import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Headers,
  UseGuards,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiHeader } from '@nestjs/swagger';
import { ConnectorsService } from './connectors.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

@ApiTags('Data Connectors (Zero-Trust Polling)')
@Controller('connectors')
export class ConnectorsController {
  constructor(private connectorsService: ConnectorsService) {}

  private extractToken(tokenHeader?: string, authHeader?: string): string {
    if (tokenHeader) return tokenHeader;
    if (authHeader && authHeader.startsWith('Bearer ')) return authHeader.slice(7);
    throw new UnauthorizedException('Missing machine token credentials.');
  }

  @Get()
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'List all registered connector agents and heartbeat telemetry' })
  async listConnectors(@CurrentUser() user: UserSessionPayload, @Query('organizationId') queryOrgId?: string) {
    const orgId = queryOrgId || user.organizationId;
    return this.connectorsService.getConnectors(orgId);
  }

  @Post('heartbeat')
  @ApiOperation({ summary: 'Outbound daemon ping: Update 15s health status' })
  @ApiHeader({ name: 'x-connector-token', description: 'Connector machine authentication token' })
  @ApiHeader({ name: 'authorization', description: 'Bearer token format' })
  async heartbeat(
    @Headers('x-connector-token') tokenHeader?: string,
    @Headers('authorization') authHeader?: string,
    @Body() body?: { version?: string },
  ) {
    const token = this.extractToken(tokenHeader, authHeader);
    return this.connectorsService.heartbeat(token, body?.version);
  }

  @Post('jobs/poll')
  @ApiOperation({ summary: 'Outbound daemon job polling: Fetch pending discovery / erasure tasks' })
  @ApiHeader({ name: 'x-connector-token', description: 'Connector machine authentication token' })
  @ApiHeader({ name: 'authorization', description: 'Bearer token format' })
  async pollJobs(
    @Headers('x-connector-token') tokenHeader?: string,
    @Headers('authorization') authHeader?: string,
  ) {
    const token = this.extractToken(tokenHeader, authHeader);
    return this.connectorsService.pollJobs(token);
  }

  @Post('jobs/:id/claim')
  @ApiOperation({ summary: 'Daemon task locking: Claim pending job before execution' })
  @ApiHeader({ name: 'x-connector-token', description: 'Connector machine authentication token' })
  @ApiHeader({ name: 'authorization', description: 'Bearer token format' })
  async claimJob(
    @Param('id') jobId: string,
    @Headers('x-connector-token') tokenHeader?: string,
    @Headers('authorization') authHeader?: string,
  ) {
    const token = this.extractToken(tokenHeader, authHeader);
    return this.connectorsService.claimJob(token, jobId);
  }

  @Post('jobs/:id/result')
  @ApiOperation({ summary: 'Daemon reporting: Submit task execution proof and status' })
  @ApiHeader({ name: 'x-connector-token', description: 'Connector machine authentication token' })
  @ApiHeader({ name: 'authorization', description: 'Bearer token format' })
  async submitResult(
    @Param('id') jobId: string,
    @Headers('x-connector-token') tokenHeader?: string,
    @Headers('authorization') authHeader?: string,
    @Body() body?: { status: string; resultMetadata?: any; details?: string },
  ) {
    const token = this.extractToken(tokenHeader, authHeader);
    return this.connectorsService.submitJobResult(token, jobId, body || { status: 'COMPLETED' });
  }
}
