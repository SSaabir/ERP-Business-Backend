import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WFMService {
  constructor(private prisma: PrismaService) {}

  async getAttendance() {
    return this.prisma.attendance.findMany({
      orderBy: {
        date: 'desc',
      },
      take: 100,
    });
  }

  async getPayroll() {
    return this.prisma.payroll.findMany({
      orderBy: {
        periodStart: 'desc',
      },
    });
  }
}

