import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PriceListService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new price list
   */
  async create(data: {
    name: string;
    applicability?: string;
    customerIds?: string[];
    segmentIds?: string[];
    startDate?: Date;
    endDate?: Date;
    currency?: string;
    items?: Array<{
      productId: string;
      variantId?: string;
      minQuantity: number;
      price: number;
      discount?: number;
    }>;
  }) {
    // Check if name already exists
    const existing = await this.prisma.priceList.findUnique({
      where: { name: data.name },
    });
    if (existing) {
      throw new ConflictException(`Price list '${data.name}' already exists`);
    }

    const priceList = await this.prisma.priceList.create({
      data: {
        name: data.name,
        applicability: data.applicability || 'global',
        customerIds: data.customerIds || [],
        segmentIds: data.segmentIds || [],
        startDate: data.startDate,
        endDate: data.endDate,
        currency: data.currency || 'USD',
        items: data.items ? {
          createMany: {
            data: data.items,
          },
        } : undefined,
      },
      include: {
        items: { include: { product: true, variant: true } },
      },
    });

    return priceList;
  }

  /**
   * Get all price lists with filtering
   */
  async findAll(filters: {
    active?: boolean;
    applicability?: string;
    search?: string;
    skip?: number;
    take?: number;
  } = {}) {
    const where: any = {};

    if (filters.active !== undefined) where.active = filters.active;
    if (filters.applicability) where.applicability = filters.applicability;
    if (filters.search) {
      where.name = { contains: filters.search, mode: 'insensitive' };
    }

    const priceLists = await this.prisma.priceList.findMany({
      where,
      include: {
        items: { include: { product: true, variant: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });

    const total = await this.prisma.priceList.count({ where });

    return { data: priceLists, total, page: Math.floor((filters.skip || 0) / (filters.take || 50)) + 1 };
  }

  /**
   * Get price list by ID
   */
  async findById(id: string) {
    const priceList = await this.prisma.priceList.findUnique({
      where: { id },
      include: {
        items: { include: { product: true, variant: true } },
      },
    });

    if (!priceList) {
      throw new NotFoundException(`Price list ${id} not found`);
    }

    return priceList;
  }

  /**
   * Update price list
   */
  async update(id: string, data: any) {
    await this.findById(id); // Verify exists

    const updated = await this.prisma.priceList.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        items: { include: { product: true } },
      },
    });

    return updated;
  }

  /**
   * Add item to price list
   */
  async addItem(priceListId: string, data: {
    productId: string;
    variantId?: string;
    minQuantity: number;
    price: number;
    discount?: number;
  }) {
    const priceList = await this.findById(priceListId);

    // Verify product exists
    const product = await this.prisma.product.findUnique({
      where: { id: data.productId },
    });
    if (!product) {
      throw new NotFoundException(`Product ${data.productId} not found`);
    }

    const item = await this.prisma.priceListItem.create({
      data: {
        priceListId,
        productId: data.productId,
        variantId: data.variantId,
        minQuantity: data.minQuantity,
        price: data.price,
        discount: data.discount || 0,
      },
      include: { product: true, variant: true },
    });

    return item;
  }

  /**
   * Remove item from price list
   */
  async removeItem(itemId: string) {
    return await this.prisma.priceListItem.delete({
      where: { id: itemId },
    });
  }

  /**
   * Get price for a product/customer/quantity combination
   */
  async getPrice(data: {
    productId: string;
    variantId?: string;
    customerId?: string;
    segmentId?: string;
    quantity: number;
  }) {
    // Find applicable price lists
    const applicablePriceLists = await this.prisma.priceList.findMany({
      where: {
        active: true,
        OR: [
          { applicability: 'global' },
          {
            AND: [
              { applicability: 'customer' },
              { customerIds: { has: data.customerId } },
            ],
          },
          {
            AND: [
              { applicability: 'segment' },
              { segmentIds: { has: data.segmentId } },
            ],
          },
        ],
      },
    });

    // Get all applicable price items
    const priceItems = await this.prisma.priceListItem.findMany({
      where: {
        priceListId: { in: applicablePriceLists.map((pl) => pl.id) },
        productId: data.productId,
        variantId: data.variantId || null,
        minQuantity: { lte: data.quantity },
      },
      orderBy: { minQuantity: 'desc' },
      take: 1,
    });

    if (priceItems.length === 0) {
      // Fall back to product base price
      const product = await this.prisma.product.findUnique({
        where: { id: data.productId },
      });
      return {
        price: Number(product?.price) || 0,
        discount: 0,
        source: 'base_price',
      };
    }

    const item = priceItems[0];
    return {
      price: Number(item.price),
      discount: Number(item.discount),
      source: 'price_list',
    };
  }

  /**
   * Activate price list
   */
  async activate(id: string) {
    return await this.update(id, { active: true });
  }

  /**
   * Deactivate price list
   */
  async deactivate(id: string) {
    return await this.update(id, { active: false });
  }

  /**
   * Delete price list
   */
  async delete(id: string) {
    const priceList = await this.findById(id);

    // Delete all items first
    await this.prisma.priceListItem.deleteMany({
      where: { priceListId: id },
    });

    // Delete price list
    return await this.prisma.priceList.delete({
      where: { id },
    });
  }

  /**
   * Get price list analytics
   */
  async getAnalytics() {
    const [totalLists, activeLists, itemCount, byApplicability] = await Promise.all([
      this.prisma.priceList.count(),
      this.prisma.priceList.count({ where: { active: true } }),
      this.prisma.priceListItem.count(),
      this.prisma.priceList.groupBy({
        by: ['applicability'],
        _count: { id: true },
      }),
    ]);

    return {
      totalPriceLists: totalLists,
      activePriceLists: activeLists,
      totalItems: itemCount,
      byApplicability: byApplicability.map((a) => ({
        type: a.applicability,
        count: a._count.id,
      })),
    };
  }
}
