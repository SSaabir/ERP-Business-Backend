import { Module } from '@nestjs/common';
import { WarehouseController } from './warehouse.controller';
import { WarehouseService } from './warehouse.service';
import { StockMovementController } from './stock-movement.controller';
import { LotTrackingController } from './lot-tracking.controller';
import { ReplenishmentController } from './replenishment.controller';
import { PickingListController } from './picking-list.controller';
import { BarcodeController } from './barcode.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [
    WarehouseController,
    StockMovementController,
    LotTrackingController,
    ReplenishmentController,
    PickingListController,
    BarcodeController,
  ],
  providers: [WarehouseService],
  exports: [WarehouseService],
})
export class WarehouseModule {}

