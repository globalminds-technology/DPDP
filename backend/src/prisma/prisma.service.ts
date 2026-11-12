import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log(' Connected to Neon PostgreSQL database successfully.');
    } catch (err: any) {
      this.logger.warn(` Database connection warning: ${err.message}. Backend will retry on query execution.`);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
