// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
const { Decimal } = Prisma;

export class CreateSalesOrderDto {
  customerId: string;
  opportunityId?: string;
  deliveryDate?: Date;
  items: SalesOrderLineDto[];
  notes?: string;
  invoicingPolicy?: 'ordered_quantities' | 'delivered_quantities';
}

export class SalesOrderLineDto {
  productId: string;
  variantId?: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
}

export class UpdateSalesOrderDto {
  status?: string;
  deliveryDate?: Date;
  notes?: string;
  items?: SalesOrderLineDto[];
}

@Injectable()
export class SalesOrderService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all sales orders
   */
  async findAll(filters?: {
    customerId?: string;
    status?: string;
    skip?: number;
    take?: number;
  }) {
    const where: any = {};

    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }
    if (filters?.status) {
      where.status = filters.status;
    }

    return this.prisma.salesOrder.findMany({
      where,
      include: {
        customer: true,
        lineItems: {
          include: {
            product: true,
            variant: true
          }
        },
        opportunity: true,
        stage: true,
        invoice: true
      },
      orderBy: { createdAt: 'desc' },
      skip: filters?.skip || 0,
      take: filters?.take || 50
    });
  }

  /**
   * Get single sales order
   */
  async findById(id: string) {
    const order = await this.prisma.salesOrder.findUnique({
      where: { id },
      include: {
        customer: true,
        lineItems: {
          include: {
            product: true,
            variant: true
          }
        },
        opportunity: true,
        stage: true,
        invoice: true
      }
    });

    if (!order) {
      throw new NotFoundException(`Sales Order with ID ${id} not found`);
    }

    return order;
  }

  /**
   * Create new sales order
   */
  async create(dto: CreateSalesOrderDto) {
    // Validate customer
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId }
    });

    if (!customer) {
      throw new BadRequestException('Customer not found');
    }

    // Get draft stage
    let stage = await this.prisma.salesOrderStage.findUnique({
      where: { name: 'Draft' }
    });

    if (!stage) {
      stage = await this.prisma.salesOrderStage.create({
        data: { name: 'Draft', sequence: 0 }
      });
    }

    // Calculate totals
    let subtotal = new Decimal(0);
    const lineItems = [];

    for (const item of dto.items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId }
      });

      if (!product) {
        throw new BadRequestException(`Product ${item.productId} not found`);
      }

      const unitPrice = new Decimal(item.unitPrice);
      const quantity = new Decimal(item.quantity);
      const discount = item.discount ? new Decimal(item.discount) : new Decimal(0);
      const taxRate = item.taxRate ? new Decimal(item.taxRate) : new Decimal(0);

      const lineSubtotal = quantity.times(unitPrice).minus(discount);
      const taxAmount = lineSubtotal.times(taxRate).dividedBy(100);
      const lineTotal = lineSubtotal.plus(taxAmount);

      subtotal = subtotal.plus(lineSubtotal);

      lineItems.push({
        productId: item.productId,
        variantId: item.variantId,
        quantity,
        unitPrice,
        discount,
        taxRate,
        taxAmount,
        lineTotal,
        description: product.name
      });
    }

    // Calculate tax and total
    const taxAmount = subtotal.times(new Decimal(0.10)); // Default 10% tax
    const totalAmount = subtotal.plus(taxAmount);

    // Generate order number
    const orderNumber = `SO-${Date.now()}`;

    const order = await this.prisma.salesOrder.create({
      data: {
        orderNumber,
        customerId: dto.customerId,
        opportunityId: dto.opportunityId,
        orderDate: new Date(),
        deliveryDate: dto.deliveryDate,
        subtotal,
        taxAmount,
        totalAmount,
        stageId: stage.id,
        status: 'draft',
        invoicingPolicy: dto.invoicingPolicy || 'ordered_quantities',
        notes: dto.notes,
        lineItems: {
          create: lineItems
        }
      },
      include: {
        customer: true,
        lineItems: {
          include: {
            product: true,
            variant: true
          }
        },
        stage: true
      }
    });

    return order;
  }

  /**
   * Update sales order
   */
  async update(id: string, dto: UpdateSalesOrderDto) {
    const order = await this.findById(id);

    if (order.status !== 'draft' && order.status !== 'quotation') {
      throw new BadRequestException('Can only edit draft or quotation orders');
    }

    const updateData: any = {};

    if (dto.status) {
      updateData.status = dto.status;
    }
    if (dto.deliveryDate) {
      updateData.deliveryDate = new Date(dto.deliveryDate);
    }
    if (dto.notes) {
      updateData.notes = dto.notes;
    }

    const updated = await this.prisma.salesOrder.update({
      where: { id },
      data: updateData,
      include: {
        customer: true,
        lineItems: { include: { product: true, variant: true } },
        stage: true
      }
    });

    return updated;
  }

  /**
   * Convert to quotation
   */
  async convertToQuote(id: string) {
    const order = await this.findById(id);

    if (order.status !== 'draft') {
      throw new BadRequestException('Only draft orders can be converted to quotation');
    }

    // Get quotation stage
    let stage = await this.prisma.salesOrderStage.findUnique({
      where: { name: 'Quotation' }
    });

    if (!stage) {
      stage = await this.prisma.salesOrderStage.create({
        data: { name: 'Quotation', sequence: 1 }
      });
    }

    return this.prisma.salesOrder.update({
      where: { id },
      data: {
        status: 'quotation',
        stageId: stage.id,
        expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      },
      include: {
        customer: true,
        lineItems: { include: { product: true } },
        stage: true
      }
    });
  }

  /**
   * Confirm order
   */
  async confirmOrder(id: string) {
    const order = await this.findById(id);

    if (!['draft', 'quotation'].includes(order.status)) {
      throw new BadRequestException('Only draft or quotation orders can be confirmed');
    }

    // Get confirmed stage
    let stage = await this.prisma.salesOrderStage.findUnique({
      where: { name: 'Order' }
    });

    if (!stage) {
      stage = await this.prisma.salesOrderStage.create({
        data: { name: 'Order', sequence: 2 }
      });
    }

    // Reserve inventory
    for (const item of order.lineItems) {
      const stock = await this.prisma.stock.findFirst({
        where: {
          productId: item.productId,
          qty: { gte: item.quantity }
        },
        orderBy: { createdAt: 'asc' }
      });

      if (!stock) {
        throw new BadRequestException(
          `Insufficient stock for product ${item.product.name}`
        );
      }
    }

    return this.prisma.salesOrder.update({
      where: { id },
      data: {
        status: 'order',
        stageId: stage.id
      },
      include: {
        customer: true,
        lineItems: { include: { product: true } },
        stage: true
      }
    });
  }

  /**
   * Create invoice from sales order
   */
  async createInvoice(id: string) {
    const order = await this.findById(id);

    if (order.status !== 'order') {
      throw new BadRequestException('Only confirmed orders can be invoiced');
    }

    if (order.invoiceId) {
      throw new BadRequestException('Invoice already exists for this order');
    }

    // Create invoice
    const invoice = await this.prisma.invoice.create({
      data: {
        invoiceId: `INV-${Date.now()}`,
        customerId: order.customerId,
        employeeId: 'system', // Default to system user
        totalAmount: order.totalAmount,
        tax: order.taxAmount,
        discount: new Decimal(0),
        paymentMethod: 'pending',
        status: 'pending',
        items: {
          create: order.lineItems.map(line => ({
            productId: line.productId,
            quantity: line.quantity,
            price: line.unitPrice,
            discount: line.discount,
            total: line.lineTotal
          }))
        }
      },
      include: {
        items: true,
        customer: true
      }
    });

    // Update sales order
    await this.prisma.salesOrder.update({
      where: { id },
      data: {
        status: 'invoiced',
        invoiceId: invoice.id
      }
    });

    // Create accounts receivable
    await this.prisma.accountsReceivable.create({
      data: {
        customerId: order.customerId,
        invoiceId: invoice.id,
        amount: invoice.totalAmount,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      }
    });

    return invoice;
  }

  /**
   * Mark as delivered
   */
  async markDelivered(id: string) {
    const order = await this.findById(id);

    if (order.status !== 'invoiced') {
      throw new BadRequestException('Can only deliver invoiced orders');
    }

    // Decrease inventory
    for (const item of order.lineItems) {
      const stock = await this.prisma.stock.findFirst({
        where: {
          productId: item.productId,
          status: 'active'
        },
        orderBy: { createdAt: 'asc' }
      });

      if (stock) {
        const newQty = Math.max(0, stock.qty - item.quantity);
        await this.prisma.stock.update({
          where: { id: stock.id },
          data: { qty: newQty }
        });

        // Create stock movement
        await this.prisma.stockMovement.create({
          data: {
            movementType: 'out',
            productId: item.productId,
            quantity: new Decimal(item.quantity),
            referenceType: 'sales_order',
            referenceId: id,
            notes: `Delivered for SO ${order.orderNumber}`
          }
        });
      }
    }

    // Get delivered stage
    let stage = await this.prisma.salesOrderStage.findUnique({
      where: { name: 'Delivered' }
    });

    if (!stage) {
      stage = await this.prisma.salesOrderStage.create({
        data: { name: 'Delivered', sequence: 4 }
      });
    }

    return this.prisma.salesOrder.update({
      where: { id },
      data: {
        status: 'delivered',
        stageId: stage.id,
        deliveryStatus: 'delivered'
      },
      include: {
        customer: true,
        lineItems: { include: { product: true } },
        stage: true
      }
    });
  }

  /**
   * Cancel sales order
   */
  async cancel(id: string) {
    const order = await this.findById(id);

    if (['delivered', 'cancelled'].includes(order.status)) {
      throw new BadRequestException(`Cannot cancel ${order.status} order`);
    }

    return this.prisma.salesOrder.update({
      where: { id },
      data: { status: 'cancelled' },
      include: {
        customer: true,
        lineItems: { include: { product: true } },
        stage: true
      }
    });
  }

  /**
   * Get sales orders by customer
   */
  async getByCustomer(customerId: string) {
    return this.findAll({ customerId });
  }

  /**
   * Get sales orders by stage
   */
  async getByStage(stageName: string) {
    const stage = await this.prisma.salesOrderStage.findUnique({
      where: { name: stageName }
    });

    if (!stage) {
      throw new NotFoundException(`Stage ${stageName} not found`);
    }

    return this.prisma.salesOrder.findMany({
      where: { stageId: stage.id },
      include: {
        customer: true,
        lineItems: { include: { product: true } },
        stage: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  /**
   * Get overdue orders
   */
  async getOverdueOrders() {
    return this.prisma.salesOrder.findMany({
      where: {
        status: { notIn: ['delivered', 'cancelled'] },
        deliveryDate: { lt: new Date() }
      },
      include: {
        customer: true,
        lineItems: { include: { product: true } }
      },
      orderBy: { deliveryDate: 'asc' }
    });
  }
}
