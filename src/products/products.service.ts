import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async create(createProductDto: CreateProductDto) {
    return this.prisma.product.create({
      data: createProductDto,
      include: {
        brand: true,
      },
    });
  }

  async findAll() {
    return this.prisma.product.findMany({
      include: {
        brand: true,
        stock: {
          where: {
            status: 'active',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      include: {
        brand: true,
        stock: true,
      },
    });
  }

  async update(id: string, updateProductDto: UpdateProductDto) {
    return this.prisma.product.update({
      where: { id },
      data: updateProductDto,
    });
  }

  async remove(id: string) {
    return this.prisma.product.update({
      where: { id },
      data: { status: 'inactive' },
    });
  }

  // ==================== BARCODE METHODS ====================

  async listBarcodes() {
    return this.prisma.barcode.findMany({
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async lookupBarcode(barcode: string) {
    const barcodeRecord = await this.prisma.barcode.findFirst({
      where: { barcode },
      include: {
        product: {
          include: {
            stock: {
              where: { status: 'active' },
            },
          },
        },
        variant: true,
      },
    });

    if (!barcodeRecord) {
      throw new NotFoundException('Barcode not found');
    }

    const totalStock = barcodeRecord.product.stock.reduce(
      (sum, s) => sum + (s.qty || 0),
      0,
    );

    return {
      productId: barcodeRecord.product.id,
      productName: barcodeRecord.product.name,
      sku: barcodeRecord.product.sku,
      price: barcodeRecord.product.price ? Number(barcodeRecord.product.price) : 0,
      variant: barcodeRecord.variant
        ? {
            id: barcodeRecord.variant.id,
            name: barcodeRecord.variant.name,
            priceExtra: barcodeRecord.variant.priceExtra
              ? Number(barcodeRecord.variant.priceExtra)
              : undefined,
          }
        : null,
      availableStock: totalStock,
    };
  }

  async createBarcode(dto: { barcode: string; productId: string; type: string }) {
    return this.prisma.barcode.create({
      data: dto,
    });
  }

  async generateBarcodeForProduct(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    const sku = product.sku || productId.substring(0, 8);
    const barcode = `200${sku}1`.padEnd(13, '0').substring(0, 13);

    return this.prisma.barcode.create({
      data: {
        barcode,
        productId,
        type: 'ean13',
      },
    });
  }
}

