import { Module } from '@nestjs/common';
import { SalesService } from './sales.service';
import { SalesController } from './sales.controller';
import { SalesOrderController } from './sales-orders/sales-order.controller';
import { SalesOrderService } from './sales-orders/sales-order.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [SalesController, SalesOrderController],
  providers: [SalesService, SalesOrderService],
  exports: [SalesService, SalesOrderService],
})
export class SalesModule {}

