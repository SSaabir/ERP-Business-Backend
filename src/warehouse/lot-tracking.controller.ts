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

@ApiTags('Warehouse - Lot Tracking')
@Controller('api/warehouse/lots')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class LotTrackingController {
  constructor(private warehouseService: WarehouseService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Lot created' })
  async create(@Body() data: any) {
    return await this.warehouseService.createLot(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Lots list' })
  async findAll(
    @Query('productId') productId?: string,
    @Query('status') status?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      productId,
      status,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.warehouseService.findAllLots(filters);
  }

  @Get('expiry-check')
  @ApiResponse({ status: 200, description: 'Expired lots' })
  async checkExpiryLots() {
    return await this.warehouseService.checkExpiryLots();
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Lot details' })
  async findById(@Param('id') id: string) {
    return await this.warehouseService.getLotById(id);
  }
}
