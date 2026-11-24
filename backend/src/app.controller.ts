import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('System Health & Info')
@Controller()
export class AppController {
  @Get()
  @ApiOperation({ summary: 'API Root Health & Service Discovery' })
  getRootInfo() {
    return {
      service: 'DPDP Compliance Management Platform — NestJS Backend API',
      status: 'ONLINE',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      documentation: 'http://localhost:4000/api/docs',
      activeModules: [
        'Authentication & Role Management (/api/v1/auth)',
        'Data Principal Rights (DPR) Workflow (/api/v1/requests)',
        'RoPA & Personal Data Inventory (/api/v1/inventory)',
        'Zero-Trust Data Connectors (/api/v1/connectors)',
        'Multi-Tenant Organizations (/api/v1/organizations)',
        'Tamper-Evident Audit Ledger (/api/v1/audit-events)',
      ],
    };
  }
}

