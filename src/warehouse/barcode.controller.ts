// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WarehouseService } from './warehouse.service';

@ApiTags('Warehouse - Barcodes')
@Controller('api/warehouse/barcodes')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BarcodeController {
  constructor(private warehouseService: WarehouseService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Barcode created' })
  async create(@Body() data: any) {
    return await this.warehouseService.createBarcode(data);
  }

  @Get('lookup/:barcode')
  @ApiResponse({ status: 200, description: 'Barcode found' })
  async lookupBarcode(@Param('barcode') barcode: string) {
    return await this.warehouseService.findBarcodeByCode(barcode);
  }

  @Post('generate')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Barcode generated' })
  async generate(@Body() data: any) {
    return await this.warehouseService.generateBarcode(data);
  }

  @Get('product/:productId')
  @ApiResponse({ status: 200, description: 'Product barcodes' })
  async getProductBarcodes(
    @Param('productId') productId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      productId,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.warehouseService.getProductBarcodes(filters);
  }
}
