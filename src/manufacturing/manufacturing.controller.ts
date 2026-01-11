// @ts-nocheck
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ManufacturingService } from './manufacturing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('manufacturing')
@Controller('manufacturing')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ManufacturingController {
  constructor(private readonly manufacturingService: ManufacturingService) {}

  @Get('production-orders')
  @ApiOperation({ summary: 'Get all production orders' })
  getProductionOrders() {
    return this.manufacturingService.getProductionOrders();
  }

  @Get('boms')
  @ApiOperation({ summary: 'Get all bills of materials' })
  getBOMs() {
    return this.manufacturingService.getBOMs();
  }
}

