// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class SalesOrderService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new sales order from quotation or scratch
   */
  async create(data: {
    opportunityId?: string;
    customerId: string;
    lineItems: Array<{
      productId: string;
      variantId?: string;
      quantity: number;
      unitPrice: number;
      discount?: number;
      taxRate?: number;
    }>;
    notes?: string;
  }) {
    // Verify customer exists
    const customer = await this.prisma.customer.findUnique({
      where: { id: data.customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Customer ${data.customerId} not found`);
    }

    // Generate order number
    const lastOrder = await this.prisma.salesOrder.findFirst({
      orderBy: { createdAt: 'desc' },
    });
    const nextNumber = lastOrder ? parseInt(lastOrder.orderNumber.split('-')[1]) + 1 : 1;
    const orderNumber = `SO-${String(nextNumber).padStart(6, '0')}`;

    // Calculate line totals and overall total
    let subtotal = 0;
    let totalTax = 0;

    const processedLines = await Promise.all(
      data.lineItems.map(async (item) => {
        const product = await this.prisma.product.findUnique({
          where: { id: item.productId },
        });
        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found`);
        }

        const lineSubtotal = Number(item.quantity) * Number(item.unitPrice);
        const discount = item.discount || 0;
        const taxRate = item.taxRate || 0;
        const taxAmount = (lineSubtotal - discount) * (taxRate / 100);
        const lineTotal = lineSubtotal - discount + taxAmount;

        subtotal += lineSubtotal;
        totalTax += taxAmount;

        return {
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount,
          taxRate,
          taxAmount,
          lineTotal,
        };
      }),
    );

    const totalAmount = subtotal + totalTax - data.lineItems.reduce((sum, item) => sum + (item.discount || 0), 0);

    // Create sales order
    const salesOrder = await this.prisma.salesOrder.create({
      data: {
        orderNumber,
        customerId: data.customerId,
        opportunityId: data.opportunityId,
        subtotal,
        discount: data.lineItems.reduce((sum, item) => sum + (item.discount || 0), 0),
        taxAmount: totalTax,
        totalAmount,
        stageId: (await this.getDefaultStage()).id,
        status: 'draft',
        notes: data.notes,
        lineItems: {
          createMany: {
            data: processedLines.map((line) => ({
              ...line,
              description: line.productId,
            })),
          },
        },
      },
      include: {
        customer: true,
        lineItems: { include: { product: true } },
      },
    });

    return salesOrder;
  }

  /**
   * Get all sales orders with filtering
   */
  async findAll(filters: {
    customerId?: string;
    status?: string;
    search?: string;
    skip?: number;
    take?: number;
  } = {}) {
    const where: any = {};

    if (filters.customerId) where.customerId = filters.customerId;
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      where.OR = [
        { orderNumber: { contains: filters.search, mode: 'insensitive' } },
        { customer: { firstName: { contains: filters.search, mode: 'insensitive' } } },
      ];
    }

    const orders = await this.prisma.salesOrder.findMany({
      where,
      include: {
        customer: true,
        stage: true,
        lineItems: { include: { product: true, variant: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });

    const total = await this.prisma.salesOrder.count({ where });

    return { data: orders, total, page: Math.floor((filters.skip || 0) / (filters.take || 50)) + 1 };
  }

  /**
   * Get sales order by ID
   */
  async findById(id: string) {
    const order = await this.prisma.salesOrder.findUnique({
      where: { id },
      include: {
        customer: true,
        stage: true,
        opportunity: true,
        lineItems: {
          include: { product: true, variant: true },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Sales Order ${id} not found`);
    }

    return order;
  }

  /**
   * Update sales order
   */
  async update(id: string, data: any) {
    await this.findById(id); // Verify exists

    const updatedOrder = await this.prisma.salesOrder.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        customer: true,
        lineItems: { include: { product: true } },
      },
    });

    return updatedOrder;
  }

  /**
   * Move order to next stage
   */
  async moveToStage(id: string, stageId: string) {
    const order = await this.findById(id);
    const stage = await this.prisma.salesOrderStage.findUnique({
      where: { id: stageId },
    });

    if (!stage) {
      throw new NotFoundException(`Stage ${stageId} not found`);
    }

    return await this.update(id, { stageId });
  }

  /**
   * Confirm sales order (change to confirmed)
   */
  async confirm(id: string) {
    const order = await this.findById(id);

    if (order.status !== 'draft' && order.status !== 'quotation') {
      throw new ConflictException('Only draft or quotation orders can be confirmed');
    }

    return await this.update(id, { status: 'order' });
  }

  /**
   * Convert to invoice
   */
  async toInvoice(id: string) {
    const order = await this.findById(id);

    if (order.status !== 'order' && order.status !== 'quotation') {
      throw new ConflictException('Cannot create invoice from this order status');
    }

    // Create invoice from order
    const invoice = await this.prisma.invoice.create({
      data: {
        invoiceNumber: `INV-${Date.now()}`,
        customerId: order.customerId,
        amount: order.totalAmount,
        status: 'draft',
        items: {
          createMany: {
            data: order.lineItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              total: item.lineTotal,
            })),
          },
        },
      },
    });

    // Update order status
    await this.update(id, { status: 'invoiced', invoiceId: invoice.id });

    return invoice;
  }

  /**
   * Duplicate sales order
   */
  async duplicate(id: string) {
    const original = await this.findById(id);

    const nextNumber = `SO-${Date.now()}`;

    const duplicated = await this.prisma.salesOrder.create({
      data: {
        orderNumber: nextNumber,
        customerId: original.customerId,
        opportunityId: original.opportunityId,
        subtotal: original.subtotal,
        discount: original.discount,
        taxAmount: original.taxAmount,
        totalAmount: original.totalAmount,
        stageId: original.stageId,
        status: 'draft',
        notes: original.notes,
        lineItems: {
          createMany: {
            data: original.lineItems.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              discount: item.discount,
              taxRate: item.taxRate,
              taxAmount: item.taxAmount,
              lineTotal: item.lineTotal,
            })),
          },
        },
      },
      include: {
        customer: true,
        lineItems: { include: { product: true } },
      },
    });

    return duplicated;
  }

  /**
   * Cancel sales order
   */
  async cancel(id: string) {
    const order = await this.findById(id);

    if (order.status === 'cancelled' || order.status === 'invoiced') {
      throw new ConflictException('Cannot cancel this order');
    }

    return await this.update(id, { status: 'cancelled' });
  }

  /**
   * Delete sales order
   */
  async delete(id: string) {
    const order = await this.findById(id);

    if (order.status !== 'draft') {
      throw new ConflictException('Only draft orders can be deleted');
    }

    // Delete line items first
    await this.prisma.salesOrderLine.deleteMany({
      where: { salesOrderId: id },
    });

    // Delete order
    return await this.prisma.salesOrder.delete({
      where: { id },
    });
  }

  /**
   * Get default sales order stage
   */
  private async getDefaultStage() {
    let stage = await this.prisma.salesOrderStage.findFirst({
      where: { name: 'Draft' },
    });

    if (!stage) {
      stage = await this.prisma.salesOrderStage.create({
        data: {
          name: 'Draft',
          sequence: 1,
        },
      });
    }

    return stage;
  }

  /**
   * Get sales order analytics
   */
  async getAnalytics(filters: { dateFrom?: string; dateTo?: string } = {}) {
    const where: any = {};

    if (filters.dateFrom || filters.dateTo) {
      where.orderDate = {};
      if (filters.dateFrom) where.orderDate.gte = new Date(filters.dateFrom);
      if (filters.dateTo) where.orderDate.lte = new Date(filters.dateTo);
    }

    const [totalOrders, totalRevenue, byStatus] = await Promise.all([
      this.prisma.salesOrder.count({ where }),
      this.prisma.salesOrder.aggregate({
        where,
        _sum: { totalAmount: true },
      }),
      this.prisma.salesOrder.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      totalOrders,
      totalRevenue: totalRevenue._sum.totalAmount || 0,
      byStatus: byStatus.map((s) => ({
        status: s.status,
        count: s._count.id,
        total: s._sum.totalAmount || 0,
      })),
    };
  }
}
