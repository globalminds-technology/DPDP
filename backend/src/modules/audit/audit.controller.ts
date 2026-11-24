import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser, UserSessionPayload } from '../../common/decorators/current-user.decorator';

@ApiTags('Cryptographic Audit Ledger')
@Controller('audit-events')
@UseGuards(TenantGuard)
export class AuditController {
  constructor(private auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'Retrieve immutable, SHA-256 chained audit records for compliance proofs' })
  async listAuditEvents(
    @CurrentUser() user: UserSessionPayload,
    @Query('organizationId') queryOrgId?: string,
    @Query('limit') limit?: number,
  ) {
    const orgId = queryOrgId || user.organizationId;
    return this.auditService.getAuditEvents(orgId, limit ? Number(limit) : 50);
  }
}

