import { Module } from '@nestjs/common';
import { HRMService, RecruitmentService, PayrollService, EmployeeExpenseService } from './hrm.service';
import { HRMController } from './hrm.controller';
import { RecruitmentController } from './recruitment.controller';
import { PayrollController } from './payroll.controller';
import { EmployeeExpenseController } from './employee-expense.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [
    HRMController,
    RecruitmentController,
    PayrollController,
    EmployeeExpenseController,
  ],
  providers: [HRMService, RecruitmentService, PayrollService, EmployeeExpenseService],
  exports: [HRMService, RecruitmentService, PayrollService, EmployeeExpenseService],
})
export class HRMModule {}

