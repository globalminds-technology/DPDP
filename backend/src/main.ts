import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Parse cookies for session validation
  app.use(cookieParser());

  // Enable CORS for Next.js frontend (Port 3000)
  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Accept,Authorization,x-connector-token,x-organization-id',
  });

  // Global API Prefix: /api/v1
  const prefix = process.env.API_PREFIX || 'api/v1';
  app.setGlobalPrefix(prefix);

  // Configure Interactive Swagger OpenAPI Documentation
  const config = new DocumentBuilder()
    .setTitle('DPDP Compliance Management System — API')
    .setDescription(
      'Enterprise REST API backend powering Data Principal Rights workflows, RoPA inventory, zero-trust data connectors, and SHA-256 tamper-evident compliance ledgers under the DPDP Act 2023.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('Authentication & Identity')
    .addTag('Multi-Tenant Organizations')
    .addTag('RoPA & Personal Data Inventory')
    .addTag('Data Principal Rights (DPR) Workflow')
    .addTag('Data Connectors (Zero-Trust Polling)')
    .addTag('Cryptographic Audit Ledger')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port);

  console.log(`================================================================`);
  console.log(`🛡️  DPDP NestJS Backend is running!`);
  console.log(`🚀 API Base URL:       http://localhost:${port}/${prefix}`);
  console.log(`📚 Interactive Swagger: http://localhost:${port}/api/docs`);
  console.log(`================================================================`);
}

bootstrap();

