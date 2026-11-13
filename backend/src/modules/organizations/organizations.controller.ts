import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiProperty, ApiBody } from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'Balaji Healthcare Ltd', description: 'Legal company or organization name' })
  name: string;

  @ApiProperty({ example: 'balaji-care', description: 'Unique URL slug identifier for citizen portals' })
  slug: string;
}

@ApiTags('Multi-Tenant Organizations')
@Controller('organizations')
@UseGuards(TenantGuard)
export class OrganizationsController {
  constructor(private orgsService: OrganizationsService) {}

  @Get('current')
  @ApiOperation({ summary: 'Get details, members, and settings for current active tenant' })
  async getCurrentOrg(@CurrentUser() user: UserSessionPayload) {
    return this.orgsService.getOrganization(user.organizationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details for a specific organization' })
  async getOrg(@Param('id') id: string) {
    return this.orgsService.getOrganization(id);
  }

  @Get()
  @ApiOperation({ summary: 'List all tenant organizations (Platform Admin)' })
  async listAllOrgs() {
    return this.orgsService.getAllOrganizations();
  }

  @Post()
  @ApiOperation({ summary: 'Provision a new tenant organization' })
  @ApiBody({ type: CreateOrganizationDto })
  async createOrg(@Body() body: CreateOrganizationDto, @CurrentUser() user: UserSessionPayload) {
    return this.orgsService.createOrganization(body, user?.userId);
  }
}

