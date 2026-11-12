import { Controller, Get, Post, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

@ApiTags('RoPA & Personal Data Inventory')
@Controller()
@UseGuards(TenantGuard)
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  @Get('data-sources')
  @ApiOperation({ summary: 'List all registered data sources (DBs, HRMS, CRM, Cloud)' })
  async listDataSources(@CurrentUser() user: UserSessionPayload, @Query('organizationId') queryOrgId?: string) {
    const orgId = queryOrgId || user.organizationId;
    return this.inventoryService.getDataSources(orgId);
  }

  @Get('processing-purposes')
  @ApiOperation({ summary: 'List all defined Section 4 lawful processing purposes' })
  async listPurposes(@CurrentUser() user: UserSessionPayload, @Query('organizationId') queryOrgId?: string) {
    const orgId = queryOrgId || user.organizationId;
    return this.inventoryService.getPurposes(orgId);
  }

  @Get('inventory')
  @ApiOperation({ summary: 'List personal data inventory records (RoPA items)' })
  async listInventory(@CurrentUser() user: UserSessionPayload, @Query('organizationId') queryOrgId?: string) {
    const orgId = queryOrgId || user.organizationId;
    return this.inventoryService.getInventoryItems(orgId);
  }

  @Post('inventory')
  @ApiOperation({ summary: 'Catalog a new personal data item under RoPA' })
  async createItem(@CurrentUser() user: UserSessionPayload, @Body() data: any) {
    const orgId = data.organizationId || user.organizationId;
    return this.inventoryService.createInventoryItem(orgId, data);
  }
}

