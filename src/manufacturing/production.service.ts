// @ts-nocheck
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
const { Decimal } = Prisma;

@Injectable()
export class ProductionService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all production orders with filtering
   */
  async findAll(
    status?: string,
    productId?: string,
    startDate?: string,
    endDate?: string
  ) {
    return this.prisma.productionOrder.findMany({
      where: {
        ...(status && { status }),
        ...(productId && { productId }),
        ...(startDate && endDate && {
          scheduledStart: {
            gte: new Date(startDate),
            lte: new Date(endDate)
          }
        })
      },
      include: {
        product: true,
        bom: {
          include: {
            items: {
              include: {
                component: true
              }
            }
          }
        },
        workOrders: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  /**
   * Get production order by ID
   */
  async findById(id: string) {
    const order = await this.prisma.productionOrder.findUnique({
      where: { id },
      include: {
        product: true,
        bom: {
          include: {
            items: {
              include: {
                component: true
              }
            }
          }
        },
        workOrders: {
          include: {
            assignedTo: true,
            qualityChecks: true
          }
        }
      }
    });

    if (!order) {
      throw new NotFoundException('Production order not found');
    }

    return order;
  }

  /**
   * Create production order
   */
  async create(
    productId: string,
    bomId: string,
    quantityToProduct: number,
    scheduledStart: Date,
    scheduledEnd: Date,
    priority?: string,
    notes?: string
  ) {
    // Validate BOM exists
    const bom = await this.prisma.billOfMaterials.findUnique({
      where: { id: bomId },
      include: {
        items: {
          include: {
            component: true
          }
        }
      }
    });

    if (!bom) {
      throw new BadRequestException('BOM not found');
    }

    // Generate production order number
    const orderNumber = `PO-${Date.now()}`;

    // Calculate total cost
    const totalCost = bom.totalCost.times(quantityToProduct);

    return this.prisma.productionOrder.create({
      data: {
        orderNumber,
        productId,
        bomId,
        quantityToProduce: quantityToProduct,
        quantityProduced: 0,
        scheduledStart,
        scheduledEnd,
        status: 'planned',
        priority: priority || 'normal',
        totalCost,
        notes
      },
      include: {
        product: true,
        bom: {
          include: {
            items: {
              include: {
                component: true
              }
            }
          }
        }
      }
    });
  }

  /**
   * Update production order
   */
  async update(
    id: string,
    status?: string,
    quantityProduced?: number,
    actualStart?: Date,
    actualEnd?: Date,
    notes?: string
  ) {
    const order = await this.prisma.productionOrder.findUnique({
      where: { id }
    });

    if (!order) {
      throw new NotFoundException('Production order not found');
    }

    return this.prisma.productionOrder.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(quantityProduced !== undefined && { quantityProduced }),
        ...(actualStart && { actualStart }),
        ...(actualEnd && { actualEnd }),
        ...(notes && { notes })
      },
      include: {
        product: true,
        bom: true,
        workOrders: true
      }
    });
  }

  /**
   * Start production (planned → in-progress)
   */
  async startProduction(id: string) {
    const order = await this.prisma.productionOrder.findUnique({
      where: { id }
    });

    if (!order) {
      throw new NotFoundException('Production order not found');
    }

    if (order.status !== 'planned') {
      throw new BadRequestException('Can only start planned orders');
    }

    return this.prisma.productionOrder.update({
      where: { id },
      data: {
        status: 'in_progress',
        actualStart: new Date()
      }
    });
  }

  /**
   * Complete production order
   */
  async completeProduction(id: string, quantityProduced: number) {
    const order = await this.prisma.productionOrder.findUnique({
      where: { id },
      include: { bom: { include: { items: true } } }
    });

    if (!order) {
      throw new NotFoundException('Production order not found');
    }

    if (order.status !== 'in_progress') {
      throw new BadRequestException('Can only complete in-progress orders');
    }

    await this.prisma.$transaction(async (tx) => {
      // Update order status
      await tx.productionOrder.update({
        where: { id },
        data: {
          status: 'completed',
          quantityProduced,
          actualEnd: new Date()
        }
      });

      // Consume raw materials
      for (const item of order.bom.items) {
        const consumedQty = item.quantity.times(quantityProduced);

        const stock = await tx.stock.findFirst({
          where: {
            productId: item.componentId,
            status: 'active'
          }
        });

        if (stock) {
          await tx.stock.update({
            where: { id: stock.id },
            data: {
              qty: Math.max(0, stock.qty - consumedQty.toNumber())
            }
          });

          // Create movement record
          await tx.stockMovement.create({
            data: {
              movementType: 'out',
              productId: item.componentId,
              quantity: consumedQty,
              referenceType: 'production',
              referenceId: id,
              notes: `Consumed in production order ${order.orderNumber}`
            }
          });
        }
      }

      // Add finished goods to inventory
      const finishedStock = await tx.stock.findFirst({
        where: {
          productId: order.productId,
          status: 'active'
        }
      });

      if (finishedStock) {
        await tx.stock.update({
          where: { id: finishedStock.id },
          data: {
            qty: finishedStock.qty + quantityProduced
          }
        });
      } else {
        await tx.stock.create({
          data: {
            productId: order.productId,
            qty: quantityProduced,
            status: 'active'
          }
        });
      }

      // Create movement for finished goods
      await tx.stockMovement.create({
        data: {
          movementType: 'in',
          productId: order.productId,
          quantity: new Decimal(quantityProduced),
          referenceType: 'production',
          referenceId: id,
          notes: `Produced from order ${order.orderNumber}`
        }
      });
    });

    return this.findById(id);
  }

  /**
   * Cancel production order
   */
  async cancel(id: string, reason?: string) {
    const order = await this.prisma.productionOrder.findUnique({
      where: { id }
    });

    if (!order) {
      throw new NotFoundException('Production order not found');
    }

    if (order.status === 'completed') {
      throw new BadRequestException('Cannot cancel completed order');
    }

    return this.prisma.productionOrder.update({
      where: { id },
      data: {
        status: 'cancelled',
        notes: `${order.notes || ''}\nCancellation reason: ${reason || 'Not specified'}`
      }
    });
  }

  /**
   * Get production schedule
   */
  async getSchedule(startDate: Date, endDate: Date) {
    return this.prisma.productionOrder.findMany({
      where: {
        status: { in: ['planned', 'in_progress'] },
        scheduledStart: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        product: true,
        bom: true
      },
      orderBy: { scheduledStart: 'asc' }
    });
  }
}
