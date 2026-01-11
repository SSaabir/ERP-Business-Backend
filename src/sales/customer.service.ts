// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto, UpdateCustomerDto } from './dtos/sales.dto';
import { Prisma } from '@prisma/client';
const { Decimal } = Prisma;

@Injectable()
export class CustomerService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all customers with optional filtering
   */
  async findAll(filters?: {
    segment?: string;
    status?: string;
    search?: string;
    skip?: number;
    take?: number;
  }) {
    const where: any = {};

    if (filters?.segment) {
      where.segment = filters.segment;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search, mode: 'insensitive' } }
      ];
    }

    const [customers, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        skip: filters?.skip || 0,
        take: filters?.take || 50,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              salesOrders: true,
              invoices: true
            }
          }
        }
      }),
      this.prisma.customer.count({ where })
    ]);

    return { customers, total };
  }

  /**
   * Get customer by ID
   */
  async findById(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        salesOrders: {
          take: 10,
          orderBy: { createdAt: 'desc' }
        },
        invoices: {
          take: 10,
          orderBy: { createdAt: 'desc' }
        },
        opportunities: {
          take: 5,
          orderBy: { createdAt: 'desc' }
        },
        activities: {
          take: 10,
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  /**
   * Create new customer
   */
  async create(dto: CreateCustomerDto) {
    // Check for duplicate email
    if (dto.email) {
      const existing = await this.prisma.customer.findFirst({
        where: { email: dto.email }
      });

      if (existing) {
        throw new BadRequestException('Customer with this email already exists');
      }
    }

    return this.prisma.customer.create({
      data: {
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        postalCode: dto.postalCode,
        taxId: dto.taxId,
        segment: dto.segment || 'standard',
        creditLimit: dto.creditLimit ? new Decimal(dto.creditLimit) : new Decimal(0),
        loyaltyPoints: dto.loyaltyPoints || 0,
        status: 'active'
      }
    });
  }

  /**
   * Update customer
   */
  async update(id: string, dto: UpdateCustomerDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { id }
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Check email uniqueness if changed
    if (dto.email && dto.email !== customer.email) {
      const existing = await this.prisma.customer.findFirst({
        where: { email: dto.email }
      });

      if (existing) {
        throw new BadRequestException('Email already in use');
      }
    }

    const updateData: any = { ...dto };
    if (dto.creditLimit !== undefined) {
      updateData.creditLimit = new Decimal(dto.creditLimit);
    }

    return this.prisma.customer.update({
      where: { id },
      data: updateData
    });
  }

  /**
   * Delete customer (soft delete)
   */
  async delete(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            salesOrders: true,
            invoices: true
          }
        }
      }
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Check for dependent records
    if (customer._count.salesOrders > 0 || customer._count.invoices > 0) {
      // Soft delete
      return this.prisma.customer.update({
        where: { id },
        data: { status: 'inactive' }
      });
    }

    // Hard delete if no dependencies
    return this.prisma.customer.delete({
      where: { id }
    });
  }

  /**
   * Get customer statistics
   */
  async getStatistics(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id }
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    const [orders, invoices, totalRevenue] = await Promise.all([
      this.prisma.salesOrder.count({
        where: { customerId: id }
      }),
      this.prisma.invoice.count({
        where: { customerId: id }
      }),
      this.prisma.invoice.aggregate({
        where: {
          customerId: id,
          status: 'paid'
        },
        _sum: {
          totalAmount: true
        }
      })
    ]);

    const lastOrder = await this.prisma.salesOrder.findFirst({
      where: { customerId: id },
      orderBy: { createdAt: 'desc' }
    });

    return {
      totalOrders: orders,
      totalInvoices: invoices,
      totalRevenue: totalRevenue._sum.totalAmount || new Decimal(0),
      lastOrderDate: lastOrder?.createdAt,
      loyaltyPoints: customer.loyaltyPoints,
      creditLimit: customer.creditLimit,
      status: customer.status
    };
  }

  /**
   * Add loyalty points
   */
  async addLoyaltyPoints(id: string, points: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id }
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return this.prisma.customer.update({
      where: { id },
      data: {
        loyaltyPoints: (customer.loyaltyPoints || 0) + points
      }
    });
  }

  /**
   * Redeem loyalty points
   */
  async redeemLoyaltyPoints(id: string, points: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id }
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    if ((customer.loyaltyPoints || 0) < points) {
      throw new BadRequestException('Insufficient loyalty points');
    }

    return this.prisma.customer.update({
      where: { id },
      data: {
        loyaltyPoints: (customer.loyaltyPoints || 0) - points
      }
    });
  }

  /**
   * Get customers by segment
   */
  async getBySegment(segment: string) {
    return this.prisma.customer.findMany({
      where: { segment },
      orderBy: { createdAt: 'desc' }
    });
  }

  /**
   * Get top customers by revenue
   */
  async getTopCustomers(limit: number = 10) {
    const customers = await this.prisma.$queryRaw<any[]>`
      SELECT 
        c.id,
        c.name,
        c.email,
        COUNT(DISTINCT i.id) as invoice_count,
        COALESCE(SUM(i.total_amount), 0) as total_revenue
      FROM customers c
      LEFT JOIN invoices i ON c.id = i.customer_id AND i.status = 'paid'
      GROUP BY c.id
      ORDER BY total_revenue DESC
      LIMIT ${limit}
    `;

    return customers;
  }

  /**
   * Search customers
   */
  async search(query: string) {
    return this.prisma.customer.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query, mode: 'insensitive' } },
          { customerId: { contains: query, mode: 'insensitive' } }
        ]
      },
      take: 20,
      orderBy: { name: 'asc' }
    });
  }
}
