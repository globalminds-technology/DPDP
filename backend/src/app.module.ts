import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AppController } from './app.controller';
import { AuthModule } from './modules/auth/auth.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { RequestsModule } from './modules/requests/requests.module';
import { ConnectorsModule } from './modules/connectors/connectors.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { AuditModule } from './modules/audit/audit.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    PrismaModule,
    AuthModule,
    OrganizationsModule,
    InventoryModule,
    RequestsModule,
    ConnectorsModule,
    IncidentsModule,
    AuditModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
