import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PSAService {
  constructor(private prisma: PrismaService) {}

  async getProjects() {
    return this.prisma.project.findMany({
      include: {
        tasks: true,
        timeEntries: true,
      },
      orderBy: {
        startDate: 'desc',
      },
    });
  }
}

