// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StockMovementService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return await this.prisma.stockMovement.create({
      data: {
        ...data,
        createdAt: new Date(),
      },
      include: { product: true, variant: true, lot: true },
    });
  }

  async findAll(filters: any = {}) {
    const where: any = {};
    if (filters.productId) where.productId = filters.productId;
    if (filters.movementType) where.movementType = filters.movementType;
    if (filters.referenceType) where.referenceType = filters.referenceType;

    const movements = await this.prisma.stockMovement.findMany({
      where,
      include: { product: true, variant: true, lot: true },
      skip: filters.skip || 0,
      take: filters.take || 50,
      orderBy: { createdAt: 'desc' },
    });
    const total = await this.prisma.stockMovement.count({ where });
    return { data: movements, total };
  }
}

@Injectable()
export class LotTrackingService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const existing = await this.prisma.lot.findUnique({
      where: { productId_lotNumber: { productId: data.productId, lotNumber: data.lotNumber } },
    });

    if (existing) {
      throw new BadRequestException('Lot number already exists for this product');
    }

    return await this.prisma.lot.create({
      data,
      include: { product: true },
    });
  }

  async findAll(filters: any = {}) {
    const where: any = {};
    if (filters.productId) where.productId = filters.productId;
    if (filters.status) where.status = filters.status;

    const lots = await this.prisma.lot.findMany({
      where,
      include: { product: true },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });
    return lots;
  }

  async checkExpiry() {
    const today = new Date();
    return await this.prisma.lot.updateMany({
      where: { expiryDate: { lt: today } },
      data: { status: 'expired' },
    });
  }
}

@Injectable()
export class ReplenishmentService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const existing = await this.prisma.replenishmentRule.findUnique({
      where: { productId: data.productId },
    });

    if (existing) {
      return await this.update(existing.id, data);
    }

    return await this.prisma.replenishmentRule.create({
      data,
      include: { product: true },
    });
  }

  async update(id: string, data: any) {
    return await this.prisma.replenishmentRule.update({
      where: { id },
      data,
    });
  }

  async checkReplenishment() {
    const rules = await this.prisma.replenishmentRule.findMany({
      where: { isActive: true },
      include: { product: { include: { stock: true } } },
    });

    const toReplenish = [];
    for (const rule of rules) {
      const currentStock = rule.product.stock.reduce((sum, s) => sum + s.qty, 0);
      if (currentStock <= rule.reorderPoint) {
        toReplenish.push({
          productId: rule.productId,
          quantity: rule.reorderQty,
          rule,
        });
      }
    }

    return toReplenish;
  }
}

@Injectable()
export class PickingService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const pickingNumber = `PICK-${Date.now()}`;
    return await this.prisma.pickingList.create({
      data: {
        ...data,
        pickingNumber,
        lines: {
          createMany: { data: data.lines || [] },
        },
      },
      include: { lines: { include: { product: true, variant: true } } },
    });
  }

  async findAll(filters: any = {}) {
    const where: any = {};
    if (filters.status) where.status = filters.status;

    const lists = await this.prisma.pickingList.findMany({
      where,
      include: { lines: { include: { product: true } } },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });
    return lists;
  }

  async markPicked(pickingListId: string, lineId: string, quantity: number) {
    return await this.prisma.pickingListLine.update({
      where: { id: lineId },
      data: { pickedQty: quantity },
    });
  }

  async complete(id: string) {
    return await this.prisma.pickingList.update({
      where: { id },
      data: { status: 'completed', pickedDate: new Date() },
    });
  }
}

@Injectable()
export class BarcodeService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const existing = await this.prisma.barcode.findUnique({
      where: { barcode: data.barcode },
    });

    if (existing) {
      throw new BadRequestException('Barcode already exists');
    }

    return await this.prisma.barcode.create({
      data,
      include: { product: true, variant: true },
    });
  }

  async findByBarcode(barcode: string) {
    return await this.prisma.barcode.findUnique({
      where: { barcode },
      include: { product: true, variant: true },
    });
  }

  async generateBarcode(productId: string, variantId?: string) {
    const baseCode = `${productId.substring(0, 8)}${variantId ? variantId.substring(0, 4) : '0000'}`;
    const barcode = `${baseCode}${Math.random().toString().substring(2, 8)}`;

    return await this.create({
      barcode,
      productId,
      variantId,
      type: 'code128',
    });
  }
}

// Keep original warehouse service for backward compatibility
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


