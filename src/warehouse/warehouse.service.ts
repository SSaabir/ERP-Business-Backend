import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WarehouseService {
  constructor(private prisma: PrismaService) {}

  async getWarehouses() {
    return this.prisma.warehouse.findMany({
      include: {
        locations: true,
      },
    });
  }

  async getWarehouseStock(warehouseId: string) {
    return this.prisma.warehouseStock.findMany({
      where: {
        location: {
          warehouseId,
        },
      },
      include: {
        product: {
          include: {
            brand: true,
          },
        },
        location: true,
      },
    });
  }

  async getTransfers() {
    return this.prisma.warehouseTransfer.findMany({
      include: {
        fromWarehouse: true,
        toWarehouse: true,
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: {
        transferDate: 'desc',
      },
    });
  }
}

