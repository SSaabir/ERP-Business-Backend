import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FinanceService {
  constructor(private prisma: PrismaService) {}

  async getGeneralLedger() {
    return this.prisma.generalLedger.findMany({
      include: {
        transactions: {
          orderBy: {
            transactionDate: 'desc',
          },
          take: 10,
        },
      },
    });
  }

  async getAccountsPayable() {
    return this.prisma.accountsPayable.findMany({
      include: {
        supplier: true,
        payments: true,
      },
      orderBy: {
        dueDate: 'asc',
      },
    });
  }

  async getAccountsReceivable() {
    return this.prisma.accountsReceivable.findMany({
      include: {
        customer: true,
      },
      orderBy: {
        dueDate: 'asc',
      },
    });
  }

  async createLedgerTransaction(data: any) {
    return this.prisma.ledgerTransaction.create({
      data,
    });
  }
}

