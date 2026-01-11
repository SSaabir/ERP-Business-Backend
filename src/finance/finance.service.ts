// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InvoiceService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const lastInvoice = await this.prisma.invoice.findFirst({
      orderBy: { createdAt: 'desc' },
    });
    const nextNumber = lastInvoice ? parseInt(lastInvoice.invoiceNumber.split('-')[1]) + 1 : 1;
    const invoiceNumber = `INV-${String(nextNumber).padStart(6, '0')}`;

    return await this.prisma.invoice.create({
      data: {
        invoiceNumber,
        ...data,
        items: {
          createMany: { data: data.items || [] },
        },
      },
      include: { items: { include: { product: true } }, customer: true },
    });
  }

  async findAll(filters: any = {}) {
    const where: any = {};
    if (filters.customerId) where.customerId = filters.customerId;
    if (filters.status) where.status = filters.status;

    const invoices = await this.prisma.invoice.findMany({
      where,
      include: { customer: true, items: { include: { product: true } } },
      skip: filters.skip || 0,
      take: filters.take || 50,
      orderBy: { createdAt: 'desc' },
    });
    const total = await this.prisma.invoice.count({ where });
    return { data: invoices, total };
  }

  async findById(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: { customer: true, items: { include: { product: true } }, payments: true },
    });
    if (!invoice) throw new NotFoundException(`Invoice ${id} not found`);
    return invoice;
  }

  async update(id: string, data: any) {
    return await this.prisma.invoice.update({
      where: { id },
      data,
      include: { customer: true, items: true },
    });
  }

  async recordPayment(invoiceId: string, data: any) {
    const payment = await this.prisma.invoicePayment.create({
      data: { invoiceId, ...data },
    });

    // Update invoice payment status
    const invoice = await this.findById(invoiceId);
    const totalPaid = invoice.payments.reduce((sum, p) => sum + Number(p.amount), 0) + Number(data.amount);

    let status = 'unpaid';
    if (totalPaid >= Number(invoice.amount)) status = 'paid';
    else if (totalPaid > 0) status = 'partially_paid';

    await this.update(invoiceId, { paymentStatus: status });
    return payment;
  }

  async delete(id: string) {
    await this.prisma.invoiceItem.deleteMany({ where: { invoiceId: id } });
    return await this.prisma.invoice.delete({ where: { id } });
  }
}

@Injectable()
export class BankReconciliationService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return await this.prisma.bankReconciliation.create({
      data,
      include: { bankAccount: true, statements: true },
    });
  }

  async findAll(filters: any = {}) {
    const where: any = {};
    if (filters.bankAccountId) where.bankAccountId = filters.bankAccountId;
    if (filters.status) where.status = filters.status;

    const reconciliations = await this.prisma.bankReconciliation.findMany({
      where,
      include: { bankAccount: true },
      skip: filters.skip || 0,
      take: filters.take || 50,
      orderBy: { createdAt: 'desc' },
    });
    const total = await this.prisma.bankReconciliation.count({ where });
    return { data: reconciliations, total };
  }

  async findById(id: string) {
    const rec = await this.prisma.bankReconciliation.findUnique({
      where: { id },
      include: { bankAccount: true, statements: { include: { lines: true } }, lines: true },
    });
    if (!rec) throw new NotFoundException(`Reconciliation ${id} not found`);
    return rec;
  }

  async update(id: string, data: any) {
    return await this.prisma.bankReconciliation.update({
      where: { id },
      data,
    });
  }

  async matchLine(reconciliationId: string, lineId: string) {
    return await this.prisma.bankReconciliationLine.create({
      data: { reconciliationId, statementLineId: lineId, amount: 0 },
    });
  }

  async complete(id: string) {
    return await this.update(id, { status: 'completed' });
  }
}

@Injectable()
export class GeneralLedgerService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return await this.prisma.generalLedger.create({
      data: { ...data, transactionDate: new Date() },
    });
  }

  async findAll(filters: any = {}) {
    const where: any = {};
    if (filters.accountCode) where.accountCode = filters.accountCode;
    if (filters.accountType) where.accountType = filters.accountType;

    const entries = await this.prisma.generalLedger.findMany({
      where,
      skip: filters.skip || 0,
      take: filters.take || 100,
      orderBy: { transactionDate: 'desc' },
    });
    return entries;
  }

  async getTrialBalance() {
    const entries = await this.prisma.generalLedger.findMany();
    const accounts: any = {};

    entries.forEach((entry) => {
      if (!accounts[entry.accountCode]) {
        accounts[entry.accountCode] = { debit: 0, credit: 0, name: entry.accountName };
      }
      accounts[entry.accountCode].debit += Number(entry.debit);
      accounts[entry.accountCode].credit += Number(entry.credit);
    });

    return Object.entries(accounts).map(([code, data]: any) => ({
      accountCode: code,
      ...data,
      balance: data.debit - data.credit,
    }));
  }
}

@Injectable()
export class FinancialStatementService {
  constructor(private prisma: PrismaService) {}

  async generateIncomeStatement(period: string) {
    const entries = await this.prisma.generalLedger.findMany({
      where: { transactionDate: { gte: this.getPeriodStart(period), lte: this.getPeriodEnd(period) } },
    });

    const income = entries.filter((e) => e.accountType === 'income').reduce((sum, e) => sum + Number(e.credit), 0);
    const expense = entries.filter((e) => e.accountType === 'expense').reduce((sum, e) => sum + Number(e.debit), 0);

    return {
      period,
      revenue: income,
      expenses: expense,
      netIncome: income - expense,
    };
  }

  async generateBalanceSheet(period: string) {
    const entries = await this.prisma.generalLedger.findMany();

    const assets = entries.filter((e) => e.accountType === 'asset').reduce((sum, e) => sum + Number(e.balance), 0);
    const liabilities = entries.filter((e) => e.accountType === 'liability').reduce((sum, e) => sum + Number(e.balance), 0);
    const equity = entries.filter((e) => e.accountType === 'equity').reduce((sum, e) => sum + Number(e.balance), 0);

    return {
      period,
      assets,
      liabilities,
      equity,
      total: assets,
    };
  }

  private getPeriodStart(period: string): Date {
    const [year, quarter] = period.split('-Q');
    const startMonth = (parseInt(quarter) - 1) * 3;
    return new Date(parseInt(year), startMonth, 1);
  }

  private getPeriodEnd(period: string): Date {
    const [year, quarter] = period.split('-Q');
    const endMonth = parseInt(quarter) * 3;
    return new Date(parseInt(year), endMonth, 0, 23, 59, 59);
  }
}

// Backward compatibility - keep original FinanceService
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


