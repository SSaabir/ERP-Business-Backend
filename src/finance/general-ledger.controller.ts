// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FinanceService } from './finance.service';

@ApiTags('Finance - General Ledger')
@Controller('api/finance/general-ledger')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class GeneralLedgerController {
  constructor(private financeService: FinanceService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'GL entry created' })
  async create(@Body() data: any) {
    return await this.financeService.createGeneralLedgerEntry(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'GL entries' })
  async findAll(
    @Query('accountCode') accountCode?: string,
    @Query('entryType') entryType?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      accountCode,
      entryType,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.financeService.findAllGeneralLedgerEntries(filters);
  }

  @Get('trial-balance')
  @ApiResponse({ status: 200, description: 'Trial balance report' })
  async getTrialBalance(
    @Query('asAtDate') asAtDate?: string,
  ) {
    return await this.financeService.getTrialBalance(asAtDate);
  }

  @Get('account-balance/:accountCode')
  @ApiResponse({ status: 200, description: 'Account balance' })
  async getAccountBalance(
    @Query('accountCode') accountCode: string,
    @Query('asAtDate') asAtDate?: string,
  ) {
    return await this.financeService.getAccountBalance(accountCode, asAtDate);
  }
}
