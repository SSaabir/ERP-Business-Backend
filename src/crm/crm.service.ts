import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CRMService {
  constructor(private prisma: PrismaService) {}

  async getLeads() {
    return this.prisma.lead.findMany({
      include: {
        communications: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 5,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getLead(id: string) {
    return this.prisma.lead.findUnique({
      where: { id },
      include: {
        communications: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
  }
}

