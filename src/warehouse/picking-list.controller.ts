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

@ApiTags('Warehouse - Picking Lists')
@Controller('api/warehouse/picking-lists')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PickingListController {
  constructor(private warehouseService: WarehouseService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Picking list created' })
  async create(@Body() data: any) {
    return await this.warehouseService.createPickingList(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Picking lists' })
  async findAll(
    @Query('orderId') orderId?: string,
    @Query('status') status?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      orderId,
      status,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.warehouseService.findAllPickingLists(filters);
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Picking list details' })
  async findById(@Param('id') id: string) {
    return await this.warehouseService.getPickingListById(id);
  }

  @Patch(':id/lines/:lineId/mark-picked')
  @ApiResponse({ status: 200, description: 'Line marked as picked' })
  async markLinePicked(
    @Param('id') id: string,
    @Param('lineId') lineId: string,
    @Body() data: any,
  ) {
    return await this.warehouseService.markPickingLinePicked(lineId, data.quantity);
  }

  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Picking list completed' })
  async complete(@Param('id') id: string) {
    return await this.warehouseService.completePickingList(id);
  }
}
