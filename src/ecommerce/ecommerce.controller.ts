import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EcommerceService } from './ecommerce.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('ecommerce')
@Controller('ecommerce')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class EcommerceController {
  constructor(private readonly ecommerceService: EcommerceService) {}

  @Get('stores')
  @ApiOperation({ summary: 'Get all stores' })
  getStores() {
    return this.ecommerceService.getStores();
  }

  @Get('orders')
  @ApiOperation({ summary: 'Get all ecommerce orders' })
  getOrders() {
    return this.ecommerceService.getOrders();
  }
}

