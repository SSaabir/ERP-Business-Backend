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
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FinanceService } from './finance.service';

@ApiTags('Finance - Bank Reconciliation')
@Controller('api/finance/bank-reconciliation')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BankReconciliationController {
  constructor(private financeService: FinanceService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Reconciliation created' })
  async create(@Body() data: any) {
    return await this.financeService.createBankReconciliation(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'List of reconciliations' })
  async findAll(
    @Query('bankAccountId') bankAccountId?: string,
    @Query('status') status?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = { bankAccountId, status, skip: skip ? parseInt(skip) : 0, take: take ? parseInt(take) : 50 };
    return await this.financeService.findAllBankReconciliations(filters);
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Reconciliation details' })
  async findById(@Param('id') id: string) {
    return await this.financeService.findBankReconciliationById(id);
  }

  @Patch(':id')
  @ApiResponse({ status: 200, description: 'Reconciliation updated' })
  async update(@Param('id') id: string, @Body() data: any) {
    return await this.financeService.updateBankReconciliation(id, data);
  }

  @Post(':id/match-line')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Bank line matched' })
  async matchLine(@Param('id') id: string, @Body() data: any) {
    return await this.financeService.matchBankReconciliationLine(id, data);
  }

  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Reconciliation completed' })
  async complete(@Param('id') id: string) {
    return await this.financeService.completeBankReconciliation(id);
  }
}
