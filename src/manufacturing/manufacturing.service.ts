import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ManufacturingService {
  constructor(private prisma: PrismaService) {}

  async getProductionOrders() {
    return this.prisma.productionOrder.findMany({
      include: {
        product: true,
        workOrders: true,
      },
      orderBy: {
        startDate: 'desc',
      },
    });
  }

  async getBOMs() {
    return this.prisma.billOfMaterials.findMany({
      include: {
        product: true,
        components: {
          include: {
            component: true,
          },
        },
      },
    });
  }
}

