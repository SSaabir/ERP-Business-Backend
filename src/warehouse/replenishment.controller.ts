// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Patch,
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

@ApiTags('Warehouse - Replenishment')
@Controller('api/warehouse/replenishment')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReplenishmentController {
  constructor(private warehouseService: WarehouseService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Replenishment rule created' })
  async create(@Body() data: any) {
    return await this.warehouseService.createReplenishmentRule(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Replenishment rules' })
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
    return await this.warehouseService.findAllReplenishmentRules(filters);
  }

  @Get('check-needed')
  @ApiResponse({ status: 200, description: 'Items needing replenishment' })
  async checkReplenishmentNeeded() {
    return await this.warehouseService.checkReplenishmentNeeded();
  }

  @Patch(':id')
  @ApiResponse({ status: 200, description: 'Rule updated' })
  async update(@Param('id') id: string, @Body() data: any) {
    return await this.warehouseService.updateReplenishmentRule(id, data);
  }
}
