// @ts-nocheck
import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { WarehouseService } from './warehouse.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('warehouse')
@Controller('warehouse')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WarehouseController {
  constructor(private readonly warehouseService: WarehouseService) {}

  @Get()
  @ApiOperation({ summary: 'Get all warehouses' })
  getWarehouses() {
    return this.warehouseService.getWarehouses();
  }

  @Get(':id/stock')
  @ApiOperation({ summary: 'Get warehouse stock' })
  getWarehouseStock(@Param('id') id: string) {
    return this.warehouseService.getWarehouseStock(id);
  }

  @Get('transfers')
  @ApiOperation({ summary: 'Get all warehouse transfers' })
  getTransfers() {
    return this.warehouseService.getTransfers();
  }
}

