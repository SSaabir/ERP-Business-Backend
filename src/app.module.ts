import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CustomersModule } from './customers/customers.module';
import { ProductsModule } from './products/products.module';
import { InvoicesModule } from './invoices/invoices.module';
import { SalesModule } from './sales/sales.module';
import { POSModule } from './pos/pos.module';
import { FinanceModule } from './finance/finance.module';
import { ProcurementModule } from './procurement/procurement.module';
import { ManufacturingModule } from './manufacturing/manufacturing.module';
import { WarehouseModule } from './warehouse/warehouse.module';
import { CRMModule } from './crm/crm.module';
import { PSAModule } from './psa/psa.module';
import { WFMModule } from './wfm/wfm.module';
import { HRMModule } from './hrm/hrm.module';
import { EcommerceModule } from './ecommerce/ecommerce.module';
import { MarketingModule } from './marketing/marketing.module';
import { TenantModule } from './tenant/tenant.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuthModule,
    TenantModule,
    UsersModule,
    CustomersModule,
    ProductsModule,
    InvoicesModule,
    SalesModule,
    POSModule,
    FinanceModule,
    ProcurementModule,
    ManufacturingModule,
    WarehouseModule,
    CRMModule,
    PSAModule,
    WFMModule,
    HRMModule,
    EcommerceModule,
    MarketingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
