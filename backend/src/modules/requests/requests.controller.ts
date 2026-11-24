import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiProperty, ApiBody } from '@nestjs/swagger';
import { RequestsService } from './requests.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

export class CitizenIntakeDto {
  @ApiProperty({ example: 'cmw0iogwv0000451bs0ayk7kb', description: 'Target organization ID' })
  organizationId: string;

  @ApiProperty({ example: 'Rahul Sharma', description: 'Citizen full name' })
  requesterName: string;

  @ApiProperty({ example: 'rahul.sharma@example.in', description: 'Citizen email address' })
  requesterEmail: string;

  @ApiProperty({ example: '+919876543210', required: false, description: 'Citizen phone number' })
  requesterPhone?: string;

  @ApiProperty({ example: 'ACCESS', enum: ['ACCESS', 'ERASURE', 'CORRECTION', 'NOMINATION'], description: 'Type of DPDP request' })
  requestType: string;

  @ApiProperty({ example: 'Requesting summary of all personal data held across HR and CRM systems.', required: false })
  description?: string;
}

export class UpdateStatusDto {
  @ApiProperty({ example: 'IN_REVIEW', enum: ['SUBMITTED', 'VERIFIED', 'IN_REVIEW', 'ACTIONED', 'COMPLETED', 'REJECTED'] })
  status: string;

  @ApiProperty({ example: 'Identity verified and statutory fulfillment initiated.' })
  reason: string;
}

@ApiTags('Data Principal Rights (DPR) Workflow')
@Controller('requests')
export class RequestsController {
  constructor(private requestsService: RequestsService) {}

  @Get()
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'List all citizen data requests for organization' })
  @ApiQuery({
    name: 'organizationId',
    required: false,
    description: 'Filter by organization ID or name (leave blank to list all)',
    example: 'cmw0iogwv0000451bs0ayk7kb',
  })
  async listRequests(@CurrentUser() user: UserSessionPayload, @Query('organizationId') queryOrgId?: string) {
    const orgId = queryOrgId || user?.organizationId;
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
  @ApiBody({ type: CitizenIntakeDto })
  async createCitizenRequest(
    @Body()
    data: CitizenIntakeDto,
  ) {
    return this.requestsService.createCitizenRequest(data);
  }

  @Post(':id/status')
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'Transition request lifecycle status with audit justification' })
  @ApiBody({ type: UpdateStatusDto })
  async updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: UserSessionPayload,
    @Body() body: UpdateStatusDto,
  ) {
    return this.requestsService.updateStatus(id, body.status, user.name || user.email, body.reason);
  }
}

