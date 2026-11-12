import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiProperty, ApiBody } from '@nestjs/swagger';
import { IncidentsService } from './incidents.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

export class CreateIncidentDto {
  @ApiProperty({ example: 'Unauthorized access attempt detected on HRMS database cluster' })
  title: string;

  @ApiProperty({ example: 'Automated DLP alert triggered high volume export of citizen records.' })
  description: string;

  @ApiProperty({ example: 'CRITICAL', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] })
  severity: string;

  @ApiProperty({ example: 'cmw0iogwv0000451bs0ayk7kb', required: false })
  organizationId?: string;
}

export class IncidentEventDto {
  @ApiProperty({ example: 'CONTAINMENT', enum: ['DETECTION', 'CONTAINMENT', 'TRIAGE', 'DPBI_NOTIFIED', 'RESOLVED'] })
  eventType: string;

  @ApiProperty({ example: 'Compromised API machine token rotated and affected IP pool blocked.' })
  description: string;
}

export class UpdateIncidentStatusDto {
  @ApiProperty({ example: 'CONTAINED', enum: ['OPEN', 'CONTAINED', 'RESOLVED', 'CLOSED'] })
  status: string;

  @ApiProperty({ example: 'Threat neutralized within statutory 72-hour containment window.', required: false })
  notes?: string;
}

@ApiTags('Breach Management & 72-Hour DPBI Reporting')
@Controller('incidents')
@UseGuards(TenantGuard)
export class IncidentsController {
  constructor(private incidentsService: IncidentsService) {}

  @Get()
  @ApiOperation({ summary: 'List all active and triaged incidents with 72-hour statutory countdown timers' })
  @ApiQuery({ name: 'organizationId', required: false, example: 'cmw0iogwv0000451bs0ayk7kb' })
  async listIncidents(@CurrentUser() user: UserSessionPayload, @Query('organizationId') queryOrgId?: string) {
    const orgId = queryOrgId || user.organizationId;
    const incidents = await this.incidentsService.getIncidents(orgId);
    return { success: true, incidents };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get full incident dossier, timeline, and preserved evidence' })
  async getIncident(@Param('id') id: string) {
    return this.incidentsService.getIncidentById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Report a security incident (activates 72-hour regulatory countdown)' })
  @ApiBody({ type: CreateIncidentDto })
  async createIncident(
    @CurrentUser() user: UserSessionPayload,
    @Body()
    body: CreateIncidentDto,
  ) {
    const orgId = body.organizationId || user.organizationId;
    return this.incidentsService.createIncident(orgId, body, user.email || user.name);
  }

  @Post(':id/events')
  @ApiOperation({ summary: 'Add a timeline event (CONTAINMENT, TRIAGE, RESOLUTION)' })
  @ApiBody({ type: IncidentEventDto })
  async addEvent(
    @Param('id') id: string,
    @CurrentUser() user: UserSessionPayload,
    @Body() body: IncidentEventDto,
  ) {
    return this.incidentsService.addEvent(id, {
      eventType: body.eventType,
      description: body.description,
      actorId: user.name || user.email,
    });
  }

  @Post(':id/status')
  @ApiOperation({ summary: 'Update incident containment and resolution status' })
  @ApiBody({ type: UpdateIncidentStatusDto })
  async updateStatus(
    @Param('id') id: string,
    @Body() body: UpdateIncidentStatusDto,
  ) {
    return this.incidentsService.updateStatus(id, body.status, body.notes);
  }

  @Get(':id/dpbi-notice')
  @ApiOperation({ summary: 'Generate official Section 9 DPBI breach disclosure dossier' })
  async getDpbiNotice(@Param('id') id: string) {
    return this.incidentsService.generateDpbiReport(id);
  }
}

