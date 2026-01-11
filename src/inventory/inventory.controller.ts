// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseFilters,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { StockService } from './stock.service';
import { PurchaseOrderService } from './purchase-order.service';
import { WarehouseService } from './warehouse.service';
import {
  CreateStockDto,
  UpdateStockDto,
  StockFilterDto,
  CreatePurchaseOrderDto,
  UpdatePurchaseOrderDto,
  CreateWarehouseDto,
  CreateWarehouseLocationDto,
  CreateWarehouseTransferDto,
  StockAuditDto,
  BarcodeDto,
} from './dtos/stock.dto';

@ApiTags('Inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/inventory')
export class InventoryController {
  constructor(
    private stockService: StockService,
    private purchaseOrderService: PurchaseOrderService,
    private warehouseService: WarehouseService,
  ) {}

  // ==================== BARCODE ENDPOINTS ====================

  @Post('barcodes')
  @UseGuards(RolesGuard)
  @Roles('admin', 'warehouse_manager')
  @ApiOperation({ summary: 'Create barcode' })
  async createBarcode(@Body() dto: BarcodeDto) {
    return this.warehouseService.createBarcode(dto);
  }

  @Get('barcodes/:barcode')
  @ApiOperation({ summary: 'Get product by barcode' })
  async getByBarcode(@Param('barcode') barcode: string) {
    return this.warehouseService.getProductByBarcode(barcode);
  }

  @Get('barcodes/lookup/:barcode')
  @ApiOperation({ summary: 'Lookup barcode with stock summary' })
  async lookupBarcode(@Param('barcode') barcode: string) {
    return this.warehouseService.lookupBarcode(barcode);
  }

  @Post('barcodes/generate/:productId')
  @UseGuards(RolesGuard)
  @Roles('admin', 'warehouse_manager')
  @ApiOperation({ summary: 'Auto-generate barcode for product' })
  async generateBarcode(@Param('productId') productId: string) {
    return this.warehouseService.generateBarcodeForProduct(productId);
  }

  @Get('barcodes/list/all')
  @ApiOperation({ summary: 'List all barcodes' })
  async listAllBarcodes() {
    return this.warehouseService.listBarcodes();
  }

  @Post('barcodes/test/:barcode/:productId')
  @UseGuards(RolesGuard)
  @Roles('admin', 'warehouse_manager')
  @ApiOperation({ summary: 'Create test barcode for a product' })
  async createTestBarcode(@Param('barcode') barcode: string, @Param('productId') productId: string) {
    return this.warehouseService.createBarcode({
      barcode,
      productId,
      type: 'ean13'
    });
  }
}
