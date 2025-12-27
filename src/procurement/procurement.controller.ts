import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProcurementService } from './procurement.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('procurement')
@Controller('procurement')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProcurementController {
  constructor(private readonly procurementService: ProcurementService) {}

  @Get('suppliers')
  @ApiOperation({ summary: 'Get all suppliers' })
  getSuppliers() {
    return this.procurementService.getSuppliers();
  }

  @Get('purchase-orders')
  @ApiOperation({ summary: 'Get all purchase orders' })
  getPurchaseOrders() {
    return this.procurementService.getPurchaseOrders();
  }

  @Get('rfqs')
  @ApiOperation({ summary: 'Get all RFQs' })
  getRFQs() {
    return this.procurementService.getRFQs();
  }
}

