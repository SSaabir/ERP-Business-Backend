import {
  Controller,
  Get,
  Query,
  UseGuards
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ReportingService } from './reporting.service';

@ApiTags('Reporting & Analytics')
@Controller('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportingController {
  constructor(private readonly reportingService: ReportingService) {}

  @Get('dashboard/kpis')
  @ApiOperation({ summary: 'Get dashboard KPIs - overall business metrics' })
  @Roles('admin', 'manager', 'finance_manager', 'ceo')
  getDashboardKPIs() {
    return this.reportingService.getDashboardKPIs();
  }

  @Get('sales/analytics')
  @ApiOperation({ summary: 'Get sales analytics - revenue trends and breakdowns' })
  @Roles('admin', 'sales_manager', 'finance_manager', 'ceo')
  getSalesAnalytics(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string
  ) {
    return this.reportingService.getSalesAnalytics(
      new Date(startDate),
      new Date(endDate)
    );
  }

  @Get('inventory/analytics')
  @ApiOperation({ summary: 'Get inventory analytics - turnover, ABC analysis' })
  @Roles('admin', 'inventory_manager', 'warehouse_manager', 'ceo')
  getInventoryAnalytics() {
    return this.reportingService.getInventoryAnalytics();
  }

  @Get('financial/summary')
  @ApiOperation({ summary: 'Get financial summary - P&L, AR/AP aging' })
  @Roles('admin', 'finance_manager', 'accountant', 'ceo')
  getFinancialSummary(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string
  ) {
    return this.reportingService.getFinancialSummary(
      new Date(startDate),
      new Date(endDate)
    );
  }

  @Get('hr/analytics')
  @ApiOperation({ summary: 'Get HR analytics - headcount, payroll, attendance' })
  @Roles('admin', 'hr_manager', 'ceo')
  getHRAnalytics(
    @Query('month') month?: string,
    @Query('year') year?: string
  ) {
    return this.reportingService.getHRAnalytics(
      month ? parseInt(month) : undefined,
      year ? parseInt(year) : undefined
    );
  }
}
