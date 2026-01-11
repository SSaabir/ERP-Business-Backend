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
import { PayrollService } from './hrm.service';

@ApiTags('HRM - Payroll')
@Controller('api/hrm/payroll')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PayrollController {
  constructor(private payrollService: PayrollService) {}

  @Post('salary-structures')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Salary structure created' })
  async createSalaryStructure(@Body() data: any) {
    return await this.payrollService.createSalaryStructure(data);
  }

  @Post('salary-structures/:id/assign/:employeeId')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Salary structure assigned' })
  async assignSalaryStructure(
    @Param('id') id: string,
    @Param('employeeId') employeeId: string,
  ) {
    return await this.payrollService.assignSalaryStructure(employeeId, id);
  }

  @Post('periods')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Payroll period created' })
  async createPayrollPeriod(@Body() data: any) {
    return await this.payrollService.createPayrollPeriod(data);
  }

  @Post('periods/:id/generate')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Payroll generated' })
  async generatePayroll(@Param('id') id: string) {
    return await this.payrollService.generatePayroll(id);
  }

  @Post('entries/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Payroll entry approved' })
  async approveSalary(@Param('id') id: string) {
    return await this.payrollService.approveSalary(id);
  }

  @Post('entries/:id/pay')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Marked as paid' })
  async markAsPaid(@Param('id') id: string) {
    return await this.payrollService.markAsPaid(id);
  }
}
