import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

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

