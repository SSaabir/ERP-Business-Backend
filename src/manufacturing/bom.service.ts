// @ts-nocheck
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
const { Decimal } = Prisma;

@Injectable()
export class BOMService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all BOMs with optional filtering
   */
  async findAll(productId?: string, status?: string) {
    return this.prisma.billOfMaterials.findMany({
      where: {
        ...(productId && { productId }),
        ...(status && { status })
      },
      include: {
        product: true,
        items: {
          include: {
            component: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  /**
   * Get BOM by ID
   */
  async findById(id: string) {
    const bom = await this.prisma.billOfMaterials.findUnique({
      where: { id },
      include: {
        product: true,
        items: {
          include: {
            component: true
          }
        }
      }
    });

    if (!bom) {
      throw new NotFoundException('BOM not found');
    }

    return bom;
  }

  /**
   * Create new BOM
   */
  async create(
    productId: string,
    items: Array<{
      componentId: string;
      quantity: number;
      unit: string;
      wastagePercent?: number;
    }>,
    version?: string,
    notes?: string
  ) {
    // Calculate total cost
    let totalCost = new Decimal(0);

    for (const item of items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.componentId }
      });

      if (product) {
        const qty = new Decimal(item.quantity);
        const wastage = new Decimal(item.wastagePercent || 0).dividedBy(100);
        const effectiveQty = qty.times(new Decimal(1).plus(wastage));
        const cost = effectiveQty.times(product.costPrice || 0);
        totalCost = totalCost.plus(cost);
      }
    }

    return this.prisma.billOfMaterials.create({
      data: {
        productId,
        version: version || '1.0',
        totalCost,
        status: 'active',
        notes,
        items: {
          create: items.map(item => ({
            componentId: item.componentId,
            quantity: new Decimal(item.quantity),
            unit: item.unit,
            wastagePercent: new Decimal(item.wastagePercent || 0)
          }))
        }
      },
      include: {
        product: true,
        items: {
          include: {
            component: true
          }
        }
      }
    });
  }

  /**
   * Update BOM
   */
  async update(
    id: string,
    items?: Array<{
      componentId: string;
      quantity: number;
      unit: string;
      wastagePercent?: number;
    }>,
    version?: string,
    status?: string,
    notes?: string
  ) {
    const bom = await this.prisma.billOfMaterials.findUnique({
      where: { id }
    });

    if (!bom) {
      throw new NotFoundException('BOM not found');
    }

    let totalCost = bom.totalCost;

    // If items provided, recalculate cost
    if (items && items.length > 0) {
      // Delete existing items
      await this.prisma.bOMItem.deleteMany({
        where: { bomId: id }
      });

      totalCost = new Decimal(0);

      for (const item of items) {
        const product = await this.prisma.product.findUnique({
          where: { id: item.componentId }
        });

        if (product) {
          const qty = new Decimal(item.quantity);
          const wastage = new Decimal(item.wastagePercent || 0).dividedBy(100);
          const effectiveQty = qty.times(new Decimal(1).plus(wastage));
          const cost = effectiveQty.times(product.costPrice || 0);
          totalCost = totalCost.plus(cost);
        }
      }
    }

    return this.prisma.billOfMaterials.update({
      where: { id },
      data: {
        ...(version && { version }),
        ...(status && { status }),
        ...(notes && { notes }),
        totalCost,
        ...(items && items.length > 0 && {
          items: {
            create: items.map(item => ({
              componentId: item.componentId,
              quantity: new Decimal(item.quantity),
              unit: item.unit,
              wastagePercent: new Decimal(item.wastagePercent || 0)
            }))
          }
        })
      },
      include: {
        product: true,
        items: {
          include: {
            component: true
          }
        }
      }
    });
  }

  /**
   * Delete BOM
   */
  async delete(id: string) {
    const bom = await this.prisma.billOfMaterials.findUnique({
      where: { id },
      include: {
        productionOrders: true
      }
    });

    if (!bom) {
      throw new NotFoundException('BOM not found');
    }

    if (bom.productionOrders.length > 0) {
      throw new BadRequestException(
        'Cannot delete BOM with existing production orders. Archive it instead.'
      );
    }

    // Delete items first
    await this.prisma.bOMItem.deleteMany({
      where: { bomId: id }
    });

    return this.prisma.billOfMaterials.delete({
      where: { id }
    });
  }

  /**
   * BOM explosion - calculate total raw material requirements
   */
  async explodeBOM(bomId: string, quantity: number) {
    const bom = await this.findById(bomId);
    const requirements = new Map<string, { componentId: string; quantity: Decimal; unit: string; name: string }>();

    for (const item of bom.items) {
      const qty = new Decimal(item.quantity);
      const wastage = item.wastagePercent.dividedBy(100);
      const effectiveQty = qty.times(new Decimal(1).plus(wastage));
      const totalQty = effectiveQty.times(quantity);

      const key = item.componentId;
      if (requirements.has(key)) {
        const existing = requirements.get(key)!;
        existing.quantity = existing.quantity.plus(totalQty);
      } else {
        requirements.set(key, {
          componentId: item.componentId,
          quantity: totalQty,
          unit: item.unit,
          name: item.component.name
        });
      }
    }

    return {
      bomId,
      productId: bom.productId,
      productName: bom.product.name,
      quantity,
      requirements: Array.from(requirements.values()).map(req => ({
        componentId: req.componentId,
        componentName: req.name,
        requiredQuantity: req.quantity.toNumber(),
        unit: req.unit
      })),
      totalCost: bom.totalCost.times(quantity)
    };
  }

  /**
   * Get BOM costing
   */
  async getBOMCosting(bomId: string, quantity: number = 1) {
    const bom = await this.findById(bomId);
    const breakdown: Array<{
      component: string;
      quantity: number;
      unitCost: Decimal;
      totalCost: Decimal;
    }> = [];

    for (const item of bom.items) {
      const qty = new Decimal(item.quantity);
      const wastage = item.wastagePercent.dividedBy(100);
      const effectiveQty = qty.times(new Decimal(1).plus(wastage)).times(quantity);
      const unitCost = item.component.costPrice || new Decimal(0);
      const totalCost = effectiveQty.times(unitCost);

      breakdown.push({
        component: item.component.name,
        quantity: effectiveQty.toNumber(),
        unitCost,
        totalCost
      });
    }

    return {
      bomId,
      quantity,
      breakdown,
      totalCost: bom.totalCost.times(quantity)
    };
  }
}
