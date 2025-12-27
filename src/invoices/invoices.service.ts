import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';

@Injectable()
export class InvoicesService {
  constructor(private prisma: PrismaService) {}

  async create(createInvoiceDto: CreateInvoiceDto) {
    return this.prisma.invoice.create({
      data: {
        ...createInvoiceDto,
        items: {
          create: createInvoiceDto.items,
        },
      },
      include: {
        customer: true,
        employee: true,
        items: {
          include: {
            product: {
              include: {
                brand: true,
              },
            },
            stock: true,
          },
        },
      },
    });
  }

  async findAll() {
    return this.prisma.invoice.findMany({
      include: {
        customer: true,
        employee: true,
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    return this.prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
        employee: true,
        items: {
          include: {
            product: {
              include: {
                brand: true,
              },
            },
            stock: true,
          },
        },
      },
    });
  }
}

