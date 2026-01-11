// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FinanceService } from './finance.service';

@ApiTags('Finance - Invoices')
@Controller('api/finance/invoices')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InvoiceController {
  constructor(private financeService: FinanceService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Invoice created successfully' })
  async create(@Body() data: any) {
    if (!data.customerId) {
      throw new BadRequestException('customerId is required');
    }
    return await this.financeService.createInvoice(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'List of invoices' })
  async findAll(
    @Query('customerId') customerId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      customerId,
      status,
      search,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.financeService.findAllInvoices(filters);
  }

  @Get('analytics')
  @ApiResponse({ status: 200, description: 'Invoice analytics' })
  async getAnalytics(
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const filters = { from, to };
    return await this.financeService.getInvoiceAnalytics(filters);
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Invoice details' })
  async findById(@Param('id') id: string) {
    return await this.financeService.findInvoiceById(id);
  }

  @Patch(':id')
  @ApiResponse({ status: 200, description: 'Invoice updated' })
  async update(@Param('id') id: string, @Body() data: any) {
    return await this.financeService.updateInvoice(id, data);
  }

  @Post(':id/record-payment')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Payment recorded' })
  async recordPayment(
    @Param('id') id: string,
    @Body() data: any,
  ) {
    if (!data.amount) {
      throw new BadRequestException('Payment amount is required');
    }
    return await this.financeService.recordInvoicePayment(id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Invoice deleted' })
  async delete(@Param('id') id: string) {
    await this.financeService.deleteInvoice(id);
  }
}
