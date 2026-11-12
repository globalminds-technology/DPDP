import { Controller, Get, Post, Body, Headers, UseGuards, Query, UnauthorizedException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiHeader } from '@nestjs/swagger';
import { ConnectorsService } from './connectors.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

@ApiTags('Data Connectors (Zero-Trust Polling)')
@Controller('connectors')
export class ConnectorsController {
  constructor(private connectorsService: ConnectorsService) {}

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
  async heartbeat(@Headers('x-connector-token') token: string) {
    if (!token) throw new UnauthorizedException('Missing x-connector-token header.');
    return this.connectorsService.heartbeat(token);
  }

  @Post('jobs/poll')
  @ApiOperation({ summary: 'Outbound daemon job polling: Fetch pending discovery / erasure tasks' })
  @ApiHeader({ name: 'x-connector-token', description: 'Connector machine authentication token' })
  async pollJobs(@Headers('x-connector-token') token: string) {
    if (!token) throw new UnauthorizedException('Missing x-connector-token header.');
    return this.connectorsService.pollJobs(token);
  }

  @Post('jobs/result')
  @ApiOperation({ summary: 'Daemon reporting: Submit task execution proof and status' })
  @ApiHeader({ name: 'x-connector-token', description: 'Connector machine authentication token' })
  async submitResult(
    @Headers('x-connector-token') token: string,
    @Body() body: { jobId: string; status: string; metadata?: any },
  ) {
    if (!token) throw new UnauthorizedException('Missing x-connector-token header.');
    return this.connectorsService.submitJobResult(body.jobId, body);
  }
}
