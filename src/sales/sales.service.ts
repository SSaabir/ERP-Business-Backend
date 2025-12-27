import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.sale.findMany({
      include: {
        invoice: {
          include: {
            items: {
              include: {
                product: true,
              },
            },
          },
        },
        customer: true,
        employee: true,
      },
      orderBy: {
        date: 'desc',
      },
    });
  }

  async findOne(id: string) {
    return this.prisma.sale.findUnique({
      where: { id },
      include: {
        invoice: {
          include: {
            items: {
              include: {
                product: {
                  include: {
                    brand: true,
                  },
                },
              },
            },
          },
        },
        customer: true,
        employee: true,
      },
    });
  }

  async getSalesByDateRange(startDate: Date, endDate: Date) {
    return this.prisma.sale.findMany({
      where: {
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        invoice: true,
        customer: true,
        employee: true,
      },
      orderBy: {
        date: 'desc',
      },
    });
  }
}

