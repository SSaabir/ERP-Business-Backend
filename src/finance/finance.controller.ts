// @ts-nocheck
import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FinanceService } from './finance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('finance')
@Controller('finance')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('ledger')
  @ApiOperation({ summary: 'Get general ledger' })
  getGeneralLedger() {
    return this.financeService.getGeneralLedger();
  }

  @Get('payables')
  @ApiOperation({ summary: 'Get accounts payable' })
  getAccountsPayable() {
    return this.financeService.getAccountsPayable();
  }

  @Get('receivables')
  @ApiOperation({ summary: 'Get accounts receivable' })
  getAccountsReceivable() {
    return this.financeService.getAccountsReceivable();
  }
}

