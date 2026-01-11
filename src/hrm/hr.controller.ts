// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { HRService } from './hr.service';

@ApiTags('HRM')
@Controller('hrm')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
export class HRController {
  constructor(private readonly hrService: HRService) {}

  // ============ Employee Management ============

  @Get('employees')
  @ApiOperation({ summary: 'Get all employees with filtering' })
  @Roles('admin', 'hr_manager', 'hr_staff')
  findAllEmployees(
    @Query('department') department?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    return this.hrService.findAllEmployees(
      department,
      status,
      search,
      page ? parseInt(page) : undefined,
      limit ? parseInt(limit) : undefined
    );
  }

  @Get('employees/:id')
  @ApiOperation({ summary: 'Get employee by ID with full details' })
  @Roles('admin', 'hr_manager', 'hr_staff', 'manager')
  findEmployeeById(@Param('id') id: string) {
    return this.hrService.findEmployeeById(id);
  }

  @Post('employees')
  @ApiOperation({ summary: 'Create new employee' })
  @Roles('admin', 'hr_manager')
  createEmployee(
    @Body() employeeData: {
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
      department: string;
      position: string;
      hireDate: string;
      salary: number;
      employmentType?: string;
      status?: string;
    }
  ) {
    return this.hrService.createEmployee(employeeData);
  }

  @Put('employees/:id')
  @ApiOperation({ summary: 'Update employee details' })
  @Roles('admin', 'hr_manager')
  updateEmployee(
    @Param('id') id: string,
    @Body() updateData: any
  ) {
    return this.hrService.updateEmployee(id, updateData);
  }

  @Post('employees/:id/terminate')
  @ApiOperation({ summary: 'Terminate employee' })
  @Roles('admin', 'hr_manager')
  terminateEmployee(
    @Param('id') id: string,
    @Body('terminationDate') terminationDate: string,
    @Body('reason') reason?: string
  ) {
    return this.hrService.terminateEmployee(
      id,
      new Date(terminationDate),
      reason
    );
  }

  @Get('employees/department/:department')
  @ApiOperation({ summary: 'Get employees by department' })
  @Roles('admin', 'hr_manager', 'hr_staff', 'manager')
  getEmployeesByDepartment(@Param('department') department: string) {
    return this.hrService.getEmployeesByDepartment(department);
  }

  // ============ Payroll Management ============

  @Get('payroll')
  @ApiOperation({ summary: 'Get all payroll records with filtering' })
  @Roles('admin', 'hr_manager', 'accountant')
  findAllPayrolls(
    @Query('employeeId') employeeId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('status') status?: string
  ) {
    return this.hrService.findAllPayrolls(
      employeeId,
      startDate,
      endDate,
      status
    );
  }

  @Post('payroll/generate')
  @ApiOperation({ summary: 'Generate payroll for employee/department' })
  @Roles('admin', 'hr_manager')
  generatePayroll(
    @Body() payrollData: {
      employeeId: string;
      payPeriodStart: string;
      payPeriodEnd: string;
      basicPay: number;
      lines?: Array<{
        type: string;
        description: string;
        amount: number;
      }>;
    }
  ) {
    return this.hrService.generatePayroll(
      payrollData.employeeId,
      new Date(payrollData.payPeriodStart),
      new Date(payrollData.payPeriodEnd),
      payrollData.basicPay,
      payrollData.lines
    );
  }

  @Post('payroll/:id/approve')
  @ApiOperation({ summary: 'Approve payroll' })
  @Roles('admin', 'hr_manager')
  approvePayroll(
    @Param('id') id: string,
    @Body('approvedBy') approvedBy: string
  ) {
    return this.hrService.approvePayroll(id, approvedBy);
  }

  @Post('payroll/:id/process-payment')
  @ApiOperation({ summary: 'Process payroll payment with GL entries' })
  @Roles('admin', 'hr_manager', 'accountant')
  processPayrollPayment(
    @Param('id') id: string,
    @Body('paymentMethod') paymentMethod: string,
    @Body('paymentRef') paymentRef?: string
  ) {
    return this.hrService.processPayrollPayment(id, paymentMethod, paymentRef);
  }

  // ============ Attendance Management ============

  @Get('attendance')
  @ApiOperation({ summary: 'Get attendance records with filtering' })
  @Roles('admin', 'hr_manager', 'hr_staff', 'manager')
  findAllAttendance(
    @Query('employeeId') employeeId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('status') status?: string
  ) {
    return this.hrService.findAllAttendance(
      employeeId,
      startDate,
      endDate,
      status
    );
  }

  @Post('attendance/check-in')
  @ApiOperation({ summary: 'Record employee check-in' })
  @Roles('admin', 'hr_manager', 'hr_staff', 'employee')
  recordAttendance(
    @Body('employeeId') employeeId: string,
    @Body('date') date: string,
    @Body('checkIn') checkIn: string
  ) {
    return this.hrService.recordAttendance(
      employeeId,
      new Date(date),
      new Date(checkIn)
    );
  }

  @Put('attendance/:id/check-out')
  @ApiOperation({ summary: 'Update attendance with check-out time' })
  @Roles('admin', 'hr_manager', 'hr_staff', 'employee')
  updateAttendance(
    @Param('id') id: string,
    @Body('checkOut') checkOut: string
  ) {
    return this.hrService.updateAttendance(id, new Date(checkOut));
  }

  @Get('attendance/summary/:employeeId')
  @ApiOperation({ summary: 'Get attendance summary for employee' })
  @Roles('admin', 'hr_manager', 'hr_staff', 'manager')
  getAttendanceSummary(
    @Param('employeeId') employeeId: string,
    @Query('month') month: string,
    @Query('year') year: string
  ) {
    return this.hrService.getAttendanceSummary(
      employeeId,
      parseInt(month),
      parseInt(year)
    );
  }

  // ============ Leave Management ============

  @Get('leave/requests')
  @ApiOperation({ summary: 'Get leave requests with filtering' })
  @Roles('admin', 'hr_manager', 'hr_staff', 'manager')
  findAllLeaveRequests(
    @Query('employeeId') employeeId?: string,
    @Query('status') status?: string,
    @Query('leaveType') leaveType?: string
  ) {
    return this.hrService.findAllLeaveRequests(employeeId, status, leaveType);
  }

  @Post('leave/requests')
  @ApiOperation({ summary: 'Create leave request' })
  @Roles('admin', 'hr_manager', 'hr_staff', 'employee')
  createLeaveRequest(
    @Body() leaveData: {
      employeeId: string;
      leaveType: string;
      startDate: string;
      endDate: string;
      reason?: string;
    }
  ) {
    return this.hrService.createLeaveRequest(
      leaveData.employeeId,
      leaveData.leaveType,
      new Date(leaveData.startDate),
      new Date(leaveData.endDate),
      leaveData.reason
    );
  }

  @Post('leave/requests/:id/process')
  @ApiOperation({ summary: 'Approve or reject leave request' })
  @Roles('admin', 'hr_manager', 'manager')
  processLeaveRequest(
    @Param('id') id: string,
    @Body('status') status: string,
    @Body('approvedBy') approvedBy: string,
    @Body('remarks') remarks?: string
  ) {
    return this.hrService.processLeaveRequest(
      id,
      status,
      approvedBy,
      remarks
    );
  }

  @Get('leave/balance/:employeeId')
  @ApiOperation({ summary: 'Get leave balance for employee' })
  @Roles('admin', 'hr_manager', 'hr_staff', 'manager', 'employee')
  getLeaveBalance(
    @Param('employeeId') employeeId: string,
    @Query('year') year?: string
  ) {
    return this.hrService.getLeaveBalance(
      employeeId,
      year ? parseInt(year) : undefined
    );
  }

  // ============ Recruitment ============

  @Get('recruitment/applications')
  @ApiOperation({ summary: 'Get job applications with filtering' })
  @Roles('admin', 'hr_manager', 'hr_staff')
  findAllApplications(
    @Query('position') position?: string,
    @Query('status') status?: string
  ) {
    return this.hrService.findAllApplications(position, status);
  }

  @Post('recruitment/applications')
  @ApiOperation({ summary: 'Create job application' })
  @Roles('admin', 'hr_manager', 'hr_staff')
  createApplication(
    @Body() applicationData: {
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
      position: string;
      resumeUrl?: string;
      coverLetter?: string;
    }
  ) {
    return this.hrService.createApplication(applicationData);
  }

  @Post('recruitment/applications/:id/schedule-interview')
  @ApiOperation({ summary: 'Schedule interview for applicant' })
  @Roles('admin', 'hr_manager')
  scheduleInterview(
    @Param('id') id: string,
    @Body() interviewData: {
      interviewDate: string;
      interviewType: string;
      interviewerIds: string[];
      location?: string;
      notes?: string;
    }
  ) {
    return this.hrService.scheduleInterview(
      id,
      new Date(interviewData.interviewDate),
      interviewData.interviewType,
      interviewData.interviewerIds,
      interviewData.location,
      interviewData.notes
    );
  }

  @Put('recruitment/interviews/:id/result')
  @ApiOperation({ summary: 'Update interview result' })
  @Roles('admin', 'hr_manager')
  updateInterviewResult(
    @Param('id') id: string,
    @Body('result') result: string,
    @Body('feedback') feedback?: string
  ) {
    return this.hrService.updateInterviewResult(id, result, feedback);
  }
}
