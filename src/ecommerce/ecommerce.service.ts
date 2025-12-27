import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EcommerceService {
  constructor(private prisma: PrismaService) {}

  async getStores() {
    return this.prisma.store.findMany({
      include: {
        orders: {
          take: 10,
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
  }

  async getOrders() {
    return this.prisma.ecommerceOrder.findMany({
      include: {
        store: true,
        customer: true,
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}

