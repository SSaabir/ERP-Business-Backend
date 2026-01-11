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
import { ManufacturingService } from './manufacturing.service';

@ApiTags('Manufacturing - Work Orders')
@Controller('api/manufacturing/work-orders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WorkOrderController {
  constructor(private manufacturingService: ManufacturingService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Work order created' })
  async create(@Body() data: any) {
    return await this.manufacturingService.createWorkOrder(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Work orders list' })
  async findAll(
    @Query('bomId') bomId?: string,
    @Query('status') status?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      bomId,
      status,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.manufacturingService.findAllWorkOrders(filters);
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Work order details' })
  async findById(@Param('id') id: string) {
    return await this.manufacturingService.getWorkOrderById(id);
  }

  @Post(':id/operations/:opId/start')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Operation started' })
  async startOperation(
    @Param('id') id: string,
    @Param('opId') opId: string,
  ) {
    return await this.manufacturingService.startWorkOrderOperation(opId);
  }

  @Post(':id/operations/:opId/complete')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Operation completed' })
  async completeOperation(
    @Param('id') id: string,
    @Param('opId') opId: string,
    @Body() data: any,
  ) {
    return await this.manufacturingService.completeWorkOrderOperation(opId, data);
  }

  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Work order completed' })
  async completeWorkOrder(@Param('id') id: string) {
    return await this.manufacturingService.completeWorkOrder(id);
  }
}
