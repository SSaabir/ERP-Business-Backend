import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import 'dotenv/config';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  });

  // Set global API prefix
  app.setGlobalPrefix('api');

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger API documentation
  const config = new DocumentBuilder()
    .setTitle('SuperERP API')
    .setDescription(
      `# Enterprise Resource Planning System API\n\n` +
      `Complete ERP solution with modules for:\n` +
      `- **CRM** - Customer Relationship Management\n` +
      `- **Sales** - Sales Orders, Invoices, Quotes\n` +
      `- **Finance** - Accounting, GL, AR/AP\n` +
      `- **Inventory** - Stock, Warehouses, Purchase Orders\n` +
      `- **Manufacturing** - BOM, Production, Work Orders\n` +
      `- **HRM** - Employees, Payroll, Recruitment\n` +
      `- **POS** - Point of Sale, Real-time transactions\n` +
      `- **Procurement** - Vendor management, RFQs\n` +
      `- **WFM** - Workforce Management\n` +
      `- **PSA** - Professional Services Automation\n\n` +
      `Authentication: All endpoints (except /auth/login and /auth/register) require Bearer token authentication.`
    )
    .setVersion('1.0.0')
    .setContact('SuperERP Team', 'https://supererp.com', 'support@supererp.com')
    .setLicense('MIT', 'https://opensource.org/licenses/MIT')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('Auth', 'Authentication and authorization endpoints')
    .addTag('Customers', 'Customer management')
    .addTag('Products', 'Product catalog management')
    .addTag('CRM', 'Customer relationship management')
    .addTag('Sales', 'Sales orders and management')
    .addTag('Invoices', 'Invoice generation and tracking')
    .addTag('Finance', 'Financial management and accounting')
    .addTag('Inventory', 'Stock and warehouse management')
    .addTag('Manufacturing', 'Production and manufacturing')
    .addTag('HRM', 'Human resource management')
    .addTag('POS', 'Point of sale operations')
    .addTag('Procurement', 'Procurement and vendor management')
    .addTag('WFM', 'Workforce management')
    .addTag('PSA', 'Professional services automation')
    .addTag('Users', 'User management')
    .addTag('Reporting', 'Reports and analytics')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`Swagger documentation: http://localhost:${port}/api`);
}
bootstrap();
