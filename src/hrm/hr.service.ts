// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto, UpdateEmployeeDto, CreatePayrollDto, CreateAttendanceDto, UpdateAttendanceDto, CreateLeaveRequestDto, ApproveLeaveDto, CreateJobApplicationDto, ScheduleInterviewDto } from './dtos/hr.dto';
import { Prisma } from '@prisma/client';
const { Decimal } = Prisma;

@Injectable()
export class HRService {
  constructor(private prisma: PrismaService) {}

  // ==================== EMPLOYEE MANAGEMENT ====================

  /**
   * Get all employees
   */
  async findAllEmployees(filters?: {
    department?: string;
    status?: string;
    search?: string;
  }) {
    const where: any = {};

    if (filters?.department) {
      where.department = filters.department;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.search) {
      where.OR = [
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } }
      ];
    }

    return this.prisma.employeeRecord.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            attendance: true,
            leaveRequests: true
          }
        }
      }
    });
  }

  /**
   * Get employee by ID
   */
  async findEmployeeById(id: string) {
    const employee = await this.prisma.employeeRecord.findUnique({
      where: { id },
      include: {
        attendance: {
          take: 30,
          orderBy: { date: 'desc' }
        },
        leaveRequests: {
          take: 10,
          orderBy: { startDate: 'desc' }
        },
        payrolls: {
          take: 12,
          orderBy: { periodStart: 'desc' }
        }
      }
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return employee;
  }

  /**
   * Create new employee
   */
  async createEmployee(dto: CreateEmployeeDto) {
    // Check for duplicate email
    const existing = await this.prisma.employeeRecord.findFirst({
      where: { email: dto.email }
    });

    if (existing) {
      throw new BadRequestException('Employee with this email already exists');
    }

    // Generate employee ID
    const employeeId = `EMP-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    return this.prisma.employeeRecord.create({
      data: {
        employeeId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        department: dto.department,
        position: dto.position,
        hireDate: new Date(dto.hireDate),
        salary: new Decimal(dto.salary),
        employmentType: dto.employmentType || 'full-time',
        managerId: dto.managerId,
        status: 'active'
      }
    });
  }

  /**
   * Update employee
   */
  async updateEmployee(id: string, dto: UpdateEmployeeDto) {
    const employee = await this.prisma.employeeRecord.findUnique({
      where: { id }
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const updateData: any = { ...dto };

    if (dto.salary !== undefined) {
      updateData.salary = new Decimal(dto.salary);
    }

    return this.prisma.employeeRecord.update({
      where: { id },
      data: updateData
    });
  }

  /**
   * Terminate employee
   */
  async terminateEmployee(id: string, terminationDate: Date, reason?: string) {
    const employee = await this.prisma.employeeRecord.findUnique({
      where: { id }
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return this.prisma.employeeRecord.update({
      where: { id },
      data: {
        status: 'terminated',
        terminationDate,
        terminationReason: reason
      }
    });
  }

  /**
   * Get employees by department
   */
  async getEmployeesByDepartment(department: string) {
    return this.prisma.employeeRecord.findMany({
      where: { department, status: 'active' },
      orderBy: { firstName: 'asc' }
    });
  }

  // ==================== PAYROLL MANAGEMENT ====================

  /**
   * Get all payroll records
   */
  async findAllPayrolls(filters?: {
    employeeId?: string;
    periodStart?: string;
    periodEnd?: string;
  }) {
    const where: any = {};

    if (filters?.employeeId) {
      where.employeeId = filters.employeeId;
    }

    if (filters?.periodStart || filters?.periodEnd) {
      where.periodStart = {};
      if (filters.periodStart) {
        where.periodStart.gte = new Date(filters.periodStart);
      }
      if (filters.periodEnd) {
        where.periodStart.lte = new Date(filters.periodEnd);
      }
    }

    return this.prisma.payroll.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true
          }
        },
        entries: true
      },
      orderBy: { periodStart: 'desc' }
    });
  }

  /**
   * Generate payroll for employee
   */
  async generatePayroll(dto: CreatePayrollDto) {
    const employee = await this.prisma.employeeRecord.findUnique({
      where: { id: dto.employeeId }
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Calculate totals
    let grossPay = new Decimal(dto.basicSalary);
    let deductions = new Decimal(0);
    let taxes = new Decimal(0);

    const payrollLines = dto.lines || [];

    payrollLines.forEach(line => {
      const amount = new Decimal(line.amount);
      
      if (line.type === 'earning') {
        grossPay = grossPay.plus(amount);
      } else if (line.type === 'deduction') {
        deductions = deductions.plus(amount);
      } else if (line.type === 'tax') {
        taxes = taxes.plus(amount);
      }
    });

    const netPay = grossPay.minus(deductions).minus(taxes);

    // Create payroll record
    const payroll = await this.prisma.payroll.create({
      data: {
        employeeId: dto.employeeId,
        periodStart: new Date(dto.periodStart),
        periodEnd: new Date(dto.periodEnd),
        basicSalary: new Decimal(dto.basicSalary),
        grossPay,
        deductions,
        taxes,
        netPay,
        status: 'pending',
        entries: {
          create: payrollLines.map(line => ({
            description: line.description,
            amount: new Decimal(line.amount),
            type: line.type
          }))
        }
      },
      include: {
        employee: true,
        entries: true
      }
    });

    return payroll;
  }

  /**
   * Approve payroll
   */
  async approvePayroll(id: string) {
    const payroll = await this.prisma.payroll.findUnique({
      where: { id }
    });

    if (!payroll) {
      throw new NotFoundException('Payroll not found');
    }

    if (payroll.status === 'paid') {
      throw new BadRequestException('Payroll already paid');
    }

    return this.prisma.payroll.update({
      where: { id },
      data: { status: 'approved' }
    });
  }

  /**
   * Process payroll payment
   */
  async processPayrollPayment(id: string, paymentMethod: string, reference?: string) {
    const payroll = await this.prisma.payroll.findUnique({
      where: { id },
      include: { employee: true }
    });

    if (!payroll) {
      throw new NotFoundException('Payroll not found');
    }

    if (payroll.status === 'paid') {
      throw new BadRequestException('Payroll already paid');
    }

    await this.prisma.$transaction(async (tx) => {
      // Update payroll status
      await tx.payroll.update({
        where: { id },
        data: {
          status: 'paid',
          paidDate: new Date(),
          paymentMethod,
          paymentReference: reference
        }
      });

      // Create GL entry (debit salary expense, credit cash)
      await tx.generalLedger.create({
        data: {
          account: 'Salary Expense',
          debit: payroll.netPay,
          credit: new Decimal(0),
          description: `Salary payment to ${payroll.employee.firstName} ${payroll.employee.lastName}`,
          referenceType: 'payroll',
          referenceId: id
        }
      });

      await tx.generalLedger.create({
        data: {
          account: 'Cash',
          debit: new Decimal(0),
          credit: payroll.netPay,
          description: `Salary payment to ${payroll.employee.firstName} ${payroll.employee.lastName}`,
          referenceType: 'payroll',
          referenceId: id
        }
      });
    });

    return this.prisma.payroll.findUnique({
      where: { id },
      include: { employee: true, entries: true }
    });
  }

  // ==================== ATTENDANCE MANAGEMENT ====================

  /**
   * Get attendance records
   */
  async findAllAttendance(filters?: {
    employeeId?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const where: any = {};

    if (filters?.employeeId) {
      where.employeeId = filters.employeeId;
    }

    if (filters?.startDate || filters?.endDate) {
      where.date = {};
      if (filters.startDate) {
        where.date.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.date.lte = new Date(filters.endDate);
      }
    }

    return this.prisma.attendance.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true
          }
        }
      },
      orderBy: { date: 'desc' }
    });
  }

  /**
   * Record attendance (check-in)
   */
  async recordAttendance(dto: CreateAttendanceDto) {
    const employee = await this.prisma.employeeRecord.findUnique({
      where: { id: dto.employeeId }
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Check if attendance already exists for this date
    const existing = await this.prisma.attendance.findFirst({
      where: {
        employeeId: dto.employeeId,
        date: new Date(dto.date)
      }
    });

    if (existing) {
      throw new BadRequestException('Attendance already recorded for this date');
    }

    return this.prisma.attendance.create({
      data: {
        employeeId: dto.employeeId,
        date: new Date(dto.date),
        checkIn: dto.checkIn,
        checkOut: dto.checkOut,
        status: 'present',
        notes: dto.notes
      },
      include: {
        employee: true
      }
    });
  }

  /**
   * Update attendance (check-out)
   */
  async updateAttendance(id: string, dto: UpdateAttendanceDto) {
    const attendance = await this.prisma.attendance.findUnique({
      where: { id }
    });

    if (!attendance) {
      throw new NotFoundException('Attendance record not found');
    }

    // Calculate hours worked if check-out provided
    let hoursWorked = dto.hoursWorked;

    if (dto.checkOut && attendance.checkIn) {
      const checkIn = new Date(`2000-01-01 ${attendance.checkIn}`);
      const checkOut = new Date(`2000-01-01 ${dto.checkOut}`);
      hoursWorked = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
    }

    return this.prisma.attendance.update({
      where: { id },
      data: {
        ...dto,
        hoursWorked
      }
    });
  }

  /**
   * Get attendance summary for employee
   */
  async getAttendanceSummary(employeeId: string, month: number, year: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const records = await this.prisma.attendance.findMany({
      where: {
        employeeId,
        date: {
          gte: startDate,
          lte: endDate
        }
      }
    });

    const summary = {
      totalDays: records.length,
      present: records.filter(r => r.status === 'present').length,
      absent: records.filter(r => r.status === 'absent').length,
      late: records.filter(r => r.status === 'late').length,
      totalHours: records.reduce((sum, r) => sum + (r.hoursWorked || 0), 0)
    };

    return summary;
  }

  // ==================== LEAVE MANAGEMENT ====================

  /**
   * Get all leave requests
   */
  async findAllLeaveRequests(filters?: {
    employeeId?: string;
    status?: string;
  }) {
    const where: any = {};

    if (filters?.employeeId) {
      where.employeeId = filters.employeeId;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    return this.prisma.leaveRequest.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  /**
   * Create leave request
   */
  async createLeaveRequest(dto: CreateLeaveRequestDto) {
    const employee = await this.prisma.employeeRecord.findUnique({
      where: { id: dto.employeeId }
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Calculate days if not provided
    let days = dto.days;
    if (!days) {
      const start = new Date(dto.startDate);
      const end = new Date(dto.endDate);
      days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    }

    return this.prisma.leaveRequest.create({
      data: {
        employeeId: dto.employeeId,
        leaveType: dto.leaveType,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        days,
        reason: dto.reason,
        status: 'pending'
      },
      include: {
        employee: true
      }
    });
  }

  /**
   * Approve or reject leave request
   */
  async processLeaveRequest(dto: ApproveLeaveDto) {
    const leaveRequest = await this.prisma.leaveRequest.findUnique({
      where: { id: dto.leaveRequestId }
    });

    if (!leaveRequest) {
      throw new NotFoundException('Leave request not found');
    }

    if (leaveRequest.status !== 'pending') {
      throw new BadRequestException('Leave request already processed');
    }

    return this.prisma.leaveRequest.update({
      where: { id: dto.leaveRequestId },
      data: {
        status: dto.status,
        approvedDate: new Date(),
        comments: dto.comments
      }
    });
  }

  /**
   * Get leave balance for employee
   */
  async getLeaveBalance(employeeId: string) {
    const employee = await this.prisma.employeeRecord.findUnique({
      where: { id: employeeId }
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Get approved leaves in current year
    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1);

    const approvedLeaves = await this.prisma.leaveRequest.findMany({
      where: {
        employeeId,
        status: 'approved',
        startDate: {
          gte: startOfYear
        }
      }
    });

    const usedDays = approvedLeaves.reduce((sum, leave) => sum + (leave.days || 0), 0);

    // Assume 20 days annual leave
    const totalAllowance = 20;

    return {
      totalAllowance,
      usedDays,
      remainingDays: totalAllowance - usedDays
    };
  }

  // ==================== RECRUITMENT ====================

  /**
   * Get all job applications
   */
  async findAllApplications(filters?: {
    positionId?: string;
    status?: string;
  }) {
    const where: any = {};

    if (filters?.positionId) {
      where.positionId = filters.positionId;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    return this.prisma.jobApplicant.findMany({
      where,
      orderBy: { appliedDate: 'desc' }
    });
  }

  /**
   * Create job application
   */
  async createApplication(dto: CreateJobApplicationDto) {
    return this.prisma.jobApplicant.create({
      data: {
        positionId: dto.positionId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        resumeUrl: dto.resumeUrl,
        coverLetter: dto.coverLetter,
        status: 'applied',
        appliedDate: new Date()
      }
    });
  }

  /**
   * Schedule interview
   */
  async scheduleInterview(dto: ScheduleInterviewDto) {
    const applicant = await this.prisma.jobApplicant.findUnique({
      where: { id: dto.applicantId }
    });

    if (!applicant) {
      throw new NotFoundException('Applicant not found');
    }

    // Update applicant status
    await this.prisma.jobApplicant.update({
      where: { id: dto.applicantId },
      data: { status: 'interview_scheduled' }
    });

    // Create interview record
    return this.prisma.interview.create({
      data: {
        applicantId: dto.applicantId,
        scheduledDate: new Date(dto.scheduledDate),
        interviewType: dto.interviewType,
        interviewers: dto.interviewerIds,
        location: dto.location,
        status: 'scheduled'
      },
      include: {
        applicant: true
      }
    });
  }

  /**
   * Update interview result
   */
  async updateInterviewResult(
    interviewId: string,
    result: 'passed' | 'failed',
    feedback?: string
  ) {
    const interview = await this.prisma.interview.findUnique({
      where: { id: interviewId },
      include: { applicant: true }
    });

    if (!interview) {
      throw new NotFoundException('Interview not found');
    }

    // Update interview
    await this.prisma.interview.update({
      where: { id: interviewId },
      data: {
        status: 'completed',
        result,
        feedback
      }
    });

    // Update applicant status
    await this.prisma.jobApplicant.update({
      where: { id: interview.applicantId },
      data: {
        status: result === 'passed' ? 'offer_extended' : 'rejected'
      }
    });

    return this.prisma.interview.findUnique({
      where: { id: interviewId },
      include: { applicant: true }
    });
  }
}
