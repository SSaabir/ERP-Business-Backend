// @ts-nocheck
import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FinanceService } from './finance.service';

@ApiTags('Finance - Financial Statements')
@Controller('api/finance/statements')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FinancialStatementController {
  constructor(private financeService: FinanceService) {}

  @Get('income-statement')
  @ApiResponse({ status: 200, description: 'Income statement (P&L)' })
  async getIncomeStatement(
    @Query('period') period?: string,
  ) {
    return await this.financeService.generateIncomeStatement(period);
  }

  @Get('balance-sheet')
  @ApiResponse({ status: 200, description: 'Balance sheet' })
  async getBalanceSheet(
    @Query('period') period?: string,
  ) {
    return await this.financeService.generateBalanceSheet(period);
  }

  @Get('cash-flow')
  @ApiResponse({ status: 200, description: 'Cash flow statement' })
  async getCashFlowStatement(
    @Query('period') period?: string,
  ) {
    return await this.financeService.generateCashFlowStatement(period);
  }
}
