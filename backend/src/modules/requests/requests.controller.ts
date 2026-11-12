import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RequestsService } from './requests.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

@ApiTags('Data Principal Rights (DPR) Workflow')
@Controller('requests')
export class RequestsController {
  constructor(private requestsService: RequestsService) {}

  @Get()
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'List all citizen data requests for organization' })
  async listRequests(@CurrentUser() user: UserSessionPayload, @Query('organizationId') queryOrgId?: string) {
    const orgId = queryOrgId || user.organizationId;
    return this.requestsService.getRequests(orgId);
  }

  @Get(':id')
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'Get details, task status, and audit events for a single request' })
  async getRequest(@Param('id') id: string) {
    return this.requestsService.getRequestById(id);
  }

  @Post('citizen-intake')
  @ApiOperation({ summary: 'Public endpoint: Submit citizen data request (Access, Erasure, Correction)' })
  async createCitizenRequest(
    @Body()
    data: {
      organizationId: string;
      requesterName: string;
      requesterEmail: string;
      requesterPhone?: string;
      requestType: string;
      description?: string;
    },
  ) {
    return this.requestsService.createCitizenRequest(data);
  }

  @Post(':id/status')
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'Transition request lifecycle status with audit justification' })
  async updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: UserSessionPayload,
    @Body() body: { status: string; reason: string },
  ) {
    return this.requestsService.updateStatus(id, body.status, user.name || user.email, body.reason);
  }
}

