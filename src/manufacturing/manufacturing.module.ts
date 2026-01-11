import { Module } from '@nestjs/common';
import { ManufacturingController } from './manufacturing.controller';
import { ManufacturingService } from './manufacturing.service';
import { BOMController } from './bom.controller';
import { RoutingController } from './routing.controller';
import { WorkOrderController } from './work-order.controller';
import { QualityControlController } from './quality-control.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [
    ManufacturingController,
    BOMController,
    RoutingController,
    WorkOrderController,
    QualityControlController,
  ],
  providers: [ManufacturingService],
  exports: [ManufacturingService],
})
export class ManufacturingModule {}

