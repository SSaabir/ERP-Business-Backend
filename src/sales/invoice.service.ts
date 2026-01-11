// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInvoiceDto, UpdateInvoiceDto, RecordPaymentDto } from './dtos/sales.dto';
import { Prisma } from '@prisma/client';
const { Decimal } = Prisma;

@Injectable()
export class InvoiceService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all invoices with filtering
   */
  async findAll(filters?: {
    status?: string;
    customerId?: string;
    startDate?: string;
    endDate?: string;
    skip?: number;
    take?: number;
  }) {
    const where: any = {};

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }

    if (filters?.startDate || filters?.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.createdAt.lte = new Date(filters.endDate);
      }
    }

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        skip: filters?.skip || 0,
        take: filters?.take || 50,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true
                }
              }
            }
          }
        }
      }),
      this.prisma.invoice.count({ where })
    ]);

    return { invoices, total };
  }

  /**
   * Get invoice by ID
   */
  async findById(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
        items: {
          include: {
            product: true
          }
        },
        salesOrder: true
      }
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }

  /**
   * Create new invoice
   */
  async create(dto: CreateInvoiceDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId }
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Calculate totals
    let subtotal = new Decimal(0);

    for (const item of dto.items) {
      const itemTotal = new Decimal(item.quantity)
        .times(new Decimal(item.price))
        .minus(new Decimal(item.discount || 0));
      subtotal = subtotal.plus(itemTotal);
    }

    const discount = new Decimal(dto.discount || 0);
    const tax = new Decimal(dto.tax || 0);
    const totalAmount = subtotal.minus(discount).plus(tax);

    // Generate invoice number
    const invoiceNumber = `INV-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Create invoice with items
    const invoice = await this.prisma.invoice.create({
      data: {
        invoiceId: invoiceNumber,
        customerId: dto.customerId,
        employeeId: 'system', // Should be from auth context
        totalAmount,
        tax,
        discount,
        status: 'pending',
        dueDate: dto.dueDate ? new Date(dto.dueDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        notes: dto.notes,
        paymentMethod: dto.paymentMethod || 'pending',
        salesOrderId: dto.salesOrderId,
        items: {
          create: dto.items.map(item => ({
            productId: item.productId,
            description: item.description,
            quantity: item.quantity,
            price: new Decimal(item.price),
            discount: new Decimal(item.discount || 0),
            tax: new Decimal(item.tax || 0),
            total: new Decimal(item.quantity)
              .times(new Decimal(item.price))
              .minus(new Decimal(item.discount || 0))
              .plus(new Decimal(item.tax || 0))
          }))
        }
      },
      include: {
        customer: true,
        items: {
          include: { product: true }
        }
      }
    });

    // Create accounts receivable entry
    await this.prisma.accountsReceivable.create({
      data: {
        invoiceId: invoice.id,
        customerId: dto.customerId,
        amount: totalAmount,
        dueDate: invoice.dueDate,
        status: 'unpaid'
      }
    });

    return invoice;
  }

  /**
   * Update invoice
   */
  async update(id: string, dto: UpdateInvoiceDto) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id }
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    // Can only edit pending or draft invoices
    if (!['pending', 'draft'].includes(invoice.status)) {
      throw new BadRequestException('Cannot edit paid or cancelled invoices');
    }

    return this.prisma.invoice.update({
      where: { id },
      data: dto
    });
  }

  /**
   * Record payment
   */
  async recordPayment(dto: RecordPaymentDto) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: dto.invoiceId },
      include: {
        accountsReceivable: true
      }
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    if (invoice.status === 'paid') {
      throw new BadRequestException('Invoice already paid');
    }

    const paymentAmount = new Decimal(dto.amount);

    if (paymentAmount.greaterThan(invoice.totalAmount)) {
      throw new BadRequestException('Payment amount exceeds invoice total');
    }

    // Update invoice status
    const isPaid = paymentAmount.equals(invoice.totalAmount);

    await this.prisma.$transaction(async (tx) => {
      // Update invoice
      await tx.invoice.update({
        where: { id: dto.invoiceId },
        data: {
          status: isPaid ? 'paid' : 'partial',
          paymentMethod: dto.paymentMethod,
          paidAt: isPaid ? new Date() : undefined
        }
      });

      // Update AR
      if (invoice.accountsReceivable.length > 0) {
        await tx.accountsReceivable.update({
          where: { id: invoice.accountsReceivable[0].id },
          data: {
            status: isPaid ? 'paid' : 'partial',
            paidAmount: paymentAmount,
            paidDate: new Date()
          }
        });
      }

      // Create payment record
      await tx.payment.create({
        data: {
          invoiceId: dto.invoiceId,
          amount: paymentAmount,
          paymentMethod: dto.paymentMethod,
          reference: dto.reference,
          paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : new Date(),
          status: 'completed'
        }
      });

      // Create GL entry (debit cash, credit AR)
      await tx.generalLedger.create({
        data: {
          account: 'Cash',
          debit: paymentAmount,
          credit: new Decimal(0),
          description: `Payment received for invoice ${invoice.invoiceId}`,
          referenceType: 'invoice',
          referenceId: dto.invoiceId
        }
      });

      await tx.generalLedger.create({
        data: {
          account: 'Accounts Receivable',
          debit: new Decimal(0),
          credit: paymentAmount,
          description: `Payment received for invoice ${invoice.invoiceId}`,
          referenceType: 'invoice',
          referenceId: dto.invoiceId
        }
      });
    });

    return this.findById(dto.invoiceId);
  }

  /**
   * Cancel invoice
   */
  async cancel(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id }
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    if (invoice.status === 'paid') {
      throw new BadRequestException('Cannot cancel paid invoice');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.invoice.update({
        where: { id },
        data: { status: 'cancelled' }
      });

      // Update AR
      await tx.accountsReceivable.updateMany({
        where: { invoiceId: id },
        data: { status: 'cancelled' }
      });
    });

    return this.findById(id);
  }

  /**
   * Get overdue invoices
   */
  async getOverdueInvoices() {
    return this.prisma.invoice.findMany({
      where: {
        status: {
          in: ['pending', 'partial']
        },
        dueDate: {
          lt: new Date()
        }
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { dueDate: 'asc' }
    });
  }

  /**
   * Get customer aging report
   */
  async getAgingReport(customerId?: string) {
    const where: any = {
      status: {
        in: ['pending', 'partial']
      }
    };

    if (customerId) {
      where.customerId = customerId;
    }

    const invoices = await this.prisma.invoice.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    const now = new Date();
    const aging = {
      current: new Decimal(0),
      days30: new Decimal(0),
      days60: new Decimal(0),
      days90: new Decimal(0),
      over90: new Decimal(0)
    };

    invoices.forEach(invoice => {
      const daysOverdue = Math.floor(
        (now.getTime() - new Date(invoice.dueDate).getTime()) / (1000 * 60 * 60 * 24)
      );

      if (daysOverdue < 0) {
        aging.current = aging.current.plus(invoice.totalAmount);
      } else if (daysOverdue <= 30) {
        aging.days30 = aging.days30.plus(invoice.totalAmount);
      } else if (daysOverdue <= 60) {
        aging.days60 = aging.days60.plus(invoice.totalAmount);
      } else if (daysOverdue <= 90) {
        aging.days90 = aging.days90.plus(invoice.totalAmount);
      } else {
        aging.over90 = aging.over90.plus(invoice.totalAmount);
      }
    });

    return {
      aging,
      invoices: invoices.length,
      totalOutstanding: invoices.reduce(
        (sum, inv) => sum.plus(inv.totalAmount),
        new Decimal(0)
      )
    };
  }

  /**
   * Generate invoice PDF (placeholder for PDF generation)
   */
  async generatePDF(id: string) {
    const invoice = await this.findById(id);

    // TODO: Implement PDF generation using a library like pdfkit or puppeteer
    // For now, return invoice data that can be used to generate PDF on frontend
    return {
      message: 'PDF generation endpoint - implement with pdfkit or puppeteer',
      invoice
    };
  }

  /**
   * Send invoice email (placeholder)
   */
  async sendEmail(id: string, emailAddress?: string) {
    const invoice = await this.findById(id);

    const recipientEmail = emailAddress || invoice.customer.email;

    if (!recipientEmail) {
      throw new BadRequestException('No email address provided');
    }

    // TODO: Implement email sending using nodemailer or similar
    return {
      message: 'Email sending endpoint - implement with nodemailer',
      recipient: recipientEmail,
      invoiceId: invoice.invoiceId
    };
  }
}
