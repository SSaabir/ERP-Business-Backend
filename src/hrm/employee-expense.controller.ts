// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { EmployeeExpenseService } from './hrm.service';

@ApiTags('HRM - Employee Expenses')
@Controller('api/hrm/expenses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class EmployeeExpenseController {
  constructor(private expenseService: EmployeeExpenseService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Expense submitted' })
  async submit(@Body() data: any) {
    return await this.expenseService.submitExpense(data);
  }

  @Get('pending')
  @ApiResponse({ status: 200, description: 'Pending expenses' })
  async getPending() {
    return await this.expenseService.getPendingExpenses();
  }

  @Get('employee/:employeeId')
  @ApiResponse({ status: 200, description: 'Employee expenses' })
  async getEmployeeExpenses(
    @Param('employeeId') employeeId: string,
    @Query('status') status?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      status,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.expenseService.getEmployeeExpenses(employeeId, filters);
  }

  @Patch(':id/approve')
  @ApiResponse({ status: 200, description: 'Expense approved' })
  async approve(@Param('id') id: string) {
    return await this.expenseService.approveExpense(id);
  }

  @Patch(':id/reject')
  @ApiResponse({ status: 200, description: 'Expense rejected' })
  async reject(@Param('id') id: string) {
    return await this.expenseService.rejectExpense(id);
  }

  @Patch(':id/pay')
  @ApiResponse({ status: 200, description: 'Marked as paid' })
  async markAsPaid(@Param('id') id: string) {
    return await this.expenseService.markAsPaid(id);
  }
}
