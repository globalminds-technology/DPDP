import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { IncidentsService } from './incidents.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

@ApiTags('Breach Management & 72-Hour DPBI Reporting')
@Controller('incidents')
@UseGuards(TenantGuard)
export class IncidentsController {
  constructor(private incidentsService: IncidentsService) {}

  @Get()
  @ApiOperation({ summary: 'List all active and triaged incidents with 72-hour statutory countdown timers' })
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
  async createIncident(
    @CurrentUser() user: UserSessionPayload,
    @Body()
    body: {
      title: string;
      description: string;
      severity: string;
      ownerId?: string;
      organizationId?: string;
    },
  ) {
    const orgId = body.organizationId || user.organizationId;
    return this.incidentsService.createIncident(orgId, body, user.email || user.name);
  }

  @Post(':id/events')
  @ApiOperation({ summary: 'Add a timeline event (CONTAINMENT, TRIAGE, RESOLUTION)' })
  async addEvent(
    @Param('id') id: string,
    @CurrentUser() user: UserSessionPayload,
    @Body() body: { eventType: string; description: string },
  ) {
    return this.incidentsService.addEvent(id, {
      eventType: body.eventType,
      description: body.description,
      actorId: user.name || user.email,
    });
  }

  @Post(':id/status')
  @ApiOperation({ summary: 'Update incident containment and resolution status' })
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string; notes?: string },
  ) {
    return this.incidentsService.updateStatus(id, body.status, body.notes);
  }

  @Get(':id/dpbi-notice')
  @ApiOperation({ summary: 'Generate official Section 9 DPBI breach disclosure dossier' })
  async getDpbiNotice(@Param('id') id: string) {
    return this.incidentsService.generateDpbiReport(id);
  }
}

