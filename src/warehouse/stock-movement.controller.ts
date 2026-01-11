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

@ApiTags('Warehouse - Stock Movements')
@Controller('api/warehouse/stock-movements')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StockMovementController {
  constructor(private warehouseService: WarehouseService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Stock movement recorded' })
  async create(@Body() data: any) {
    return await this.warehouseService.createStockMovement(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Stock movements list' })
  async findAll(
    @Query('productId') productId?: string,
    @Query('movementType') movementType?: string,
    @Query('referenceType') referenceType?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      productId,
      movementType,
      referenceType,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.warehouseService.findAllStockMovements(filters);
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Movement details' })
  async findById(@Param('id') id: string) {
    return await this.warehouseService.getStockMovementById(id);
  }
}
