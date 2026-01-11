// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RecruitmentService {
  constructor(private prisma: PrismaService) {}

  async createJobPosition(data: any) {
    return await this.prisma.jobPosition.create({ data });
  }

  async createApplicant(data: any) {
    return await this.prisma.jobApplicant.create({
      data,
      include: { position: true, interviews: true },
    });
  }

  async updateApplicantStatus(applicantId: string, status: string) {
    return await this.prisma.jobApplicant.update({
      where: { id: applicantId },
      data: { status },
    });
  }

  async scheduleInterview(applicantId: string, data: any) {
    return await this.prisma.interview.create({
      data: {
        applicantId,
        ...data,
        scheduledAt: new Date(data.scheduledAt),
      },
      include: { applicant: true },
    });
  }

  async recordInterviewFeedback(interviewId: string, data: any) {
    return await this.prisma.interview.update({
      where: { id: interviewId },
      data: {
        feedback: data.feedback,
        rating: data.rating,
        status: data.status,
      },
    });
  }

  async getApplicantsByPosition(positionId: string) {
    return await this.prisma.jobApplicant.findMany({
      where: { positionId },
      include: { interviews: true },
      orderBy: { appliedDate: 'desc' },
    });
  }
}

@Injectable()
export class PayrollService {
  constructor(private prisma: PrismaService) {}

  async createSalaryStructure(data: any) {
    return await this.prisma.salaryStructure.create({
      data: {
        ...data,
        components: { createMany: { data: data.components || [] } },
      },
      include: { components: true },
    });
  }

  async assignSalaryStructure(employeeId: string, structureId: string) {
    return await this.prisma.employeeRecord.update({
      where: { id: employeeId },
      data: { salaryStructureId: structureId },
    });
  }

  async createPayrollPeriod(data: any) {
    return await this.prisma.payrollPeriod.create({
      data: {
        ...data,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
      },
    });
  }

  async generatePayroll(periodId: string) {
    const period = await this.prisma.payrollPeriod.findUnique({
      where: { id: periodId },
    });

    if (period.status !== 'open') {
      throw new ConflictException('Payroll period is not open');
    }

    const employees = await this.prisma.employeeRecord.findMany({
      where: { salaryStructure: { isNot: null } },
      include: { salaryStructure: { include: { components: true } } },
    });

    const entries = [];

    for (const employee of employees) {
      const components = employee.salaryStructure.components;
      const grossSalary = components
        .filter((c) => c.type === 'basic' || c.type === 'allowance')
        .reduce((sum, c) => sum + Number(c.amount), 0);

      const deductions = components
        .filter((c) => c.type === 'deduction')
        .reduce((sum, c) => sum + Number(c.amount), 0);

      const netSalary = grossSalary - deductions;

      const entry = await this.prisma.payrollEntry.create({
        data: {
          employeeId: employee.id,
          periodId,
          grossSalary,
          totalDeduction: deductions,
          netSalary,
          payrollLines: {
            createMany: {
              data: components.map((c) => ({
                salaryComponentId: c.id,
                amount: c.amount,
              })),
            },
          },
        },
        include: { payrollLines: true },
      });

      entries.push(entry);
    }

    return entries;
  }

  async approveSalary(payrollEntryId: string) {
    return await this.prisma.payrollEntry.update({
      where: { id: payrollEntryId },
      data: { status: 'approved' },
    });
  }

  async markAsPaid(payrollEntryId: string) {
    return await this.prisma.payrollEntry.update({
      where: { id: payrollEntryId },
      data: { status: 'paid' },
    });
  }
}

@Injectable()
export class EmployeeExpenseService {
  constructor(private prisma: PrismaService) {}

  async submitExpense(data: any) {
    return await this.prisma.employeeExpense.create({
      data: {
        ...data,
        date: new Date(data.date),
      },
      include: { employee: true, category: true },
    });
  }

  async getPendingExpenses() {
    return await this.prisma.employeeExpense.findMany({
      where: { status: 'submitted' },
      include: { employee: true, category: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async approveExpense(expenseId: string) {
    return await this.prisma.employeeExpense.update({
      where: { id: expenseId },
      data: { status: 'approved' },
    });
  }

  async rejectExpense(expenseId: string) {
    return await this.prisma.employeeExpense.update({
      where: { id: expenseId },
      data: { status: 'rejected' },
    });
  }

  async markAsPaid(expenseId: string) {
    return await this.prisma.employeeExpense.update({
      where: { id: expenseId },
      data: { status: 'paid' },
    });
  }

  async getEmployeeExpenses(employeeId: string, filters: any = {}) {
    const where: any = { employeeId };
    if (filters.status) where.status = filters.status;

    return await this.prisma.employeeExpense.findMany({
      where,
      include: { category: true },
      skip: filters.skip || 0,
      take: filters.take || 50,
      orderBy: { date: 'desc' },
    });
  }
}

// Keep original HRM service for backward compatibility
@Injectable()
export class HRMService {
  constructor(private prisma: PrismaService) {}

  async getEmployeeRecords() {
    return this.prisma.employeeRecord.findMany({
      include: {
        performanceReviews: true,
        leaveRequests: true,
      },
    });
  }
}


