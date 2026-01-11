// @ts-nocheck
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
const { Decimal } = Prisma;

@Injectable()
export class ReportingService {
  constructor(private prisma: PrismaService) {}

  /**
   * Dashboard KPIs - overall business metrics
   */
  async getDashboardKPIs() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    // Total sales (this month)
    const salesOrders = await this.prisma.salesOrder.aggregate({
      where: {
        createdAt: { gte: startOfMonth },
        status: { in: ['confirmed', 'delivered'] }
      },
      _sum: { totalAmount: true },
      _count: true
    });

    // Total revenue (invoices paid this month)
    const invoices = await this.prisma.invoice.aggregate({
      where: {
        createdAt: { gte: startOfMonth },
        status: 'paid'
      },
      _sum: { totalAmount: true },
      _count: true
    });

    // Inventory value
    const inventory = await this.prisma.stock.findMany({
      where: { status: 'active' },
      include: { product: true }
    });

    const inventoryValue = inventory.reduce((sum, stock) => {
      const value = new Decimal(stock.qty).times(
        stock.product.costPrice || 0
      );
      return sum.plus(value);
    }, new Decimal(0));

    // Pending orders
    const pendingOrders = await this.prisma.salesOrder.count({
      where: {
        status: { in: ['pending', 'confirmed'] }
      }
    });

    // Cash position (from GL)
    const cashAccounts = await this.prisma.generalLedger.findMany({
      where: {
        account: { in: ['Cash', 'Bank', 'Petty Cash'] }
      }
    });

    const cashPosition = cashAccounts.reduce((sum, entry) => {
      return sum.plus(entry.debit).minus(entry.credit);
    }, new Decimal(0));

    // Active customers
    const activeCustomers = await this.prisma.customer.count({
      where: { status: 'active' }
    });

    // Employee count
    const employeeCount = await this.prisma.employeeRecord.count({
      where: { status: 'active' }
    });

    return {
      sales: {
        thisMonth: salesOrders._sum.totalAmount || new Decimal(0),
        orderCount: salesOrders._count
      },
      revenue: {
        thisMonth: invoices._sum.totalAmount || new Decimal(0),
        invoiceCount: invoices._count
      },
      inventory: {
        totalValue: inventoryValue,
        itemCount: inventory.length
      },
      orders: {
        pending: pendingOrders
      },
      cash: {
        position: cashPosition
      },
      customers: {
        active: activeCustomers
      },
      employees: {
        total: employeeCount
      }
    };
  }

  /**
   * Sales analytics - revenue trends and breakdowns
   */
  async getSalesAnalytics(startDate: Date, endDate: Date) {
    // Revenue by period
    const invoices = await this.prisma.invoice.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate
        },
        status: 'paid'
      },
      include: {
        items: {
          include: {
            product: true
          }
        },
        customer: true
      }
    });

    const totalRevenue = invoices.reduce(
      (sum, inv) => sum.plus(inv.totalAmount),
      new Decimal(0)
    );

    // Top products by revenue
    const productRevenue = new Map<string, { name: string; revenue: Decimal; quantity: number }>();

    for (const invoice of invoices) {
      for (const item of invoice.items) {
        const key = item.productId;
        if (productRevenue.has(key)) {
          const existing = productRevenue.get(key)!;
          existing.revenue = existing.revenue.plus(item.total);
          existing.quantity += item.quantity;
        } else {
          productRevenue.set(key, {
            name: item.product.name,
            revenue: item.total,
            quantity: item.quantity
          });
        }
      }
    }

    const topProducts = Array.from(productRevenue.entries())
      .map(([id, data]) => ({ productId: id, ...data }))
      .sort((a, b) => b.revenue.comparedTo(a.revenue))
      .slice(0, 10);

    // Revenue by customer segment
    const segmentRevenue = invoices.reduce((acc, inv) => {
      const segment = inv.customer?.segment || 'Unknown';
      if (!acc[segment]) {
        acc[segment] = new Decimal(0);
      }
      acc[segment] = acc[segment].plus(inv.totalAmount);
      return acc;
    }, {} as Record<string, Decimal>);

    return {
      period: {
        startDate,
        endDate
      },
      totalRevenue,
      invoiceCount: invoices.length,
      averageOrderValue: totalRevenue.dividedBy(invoices.length || 1),
      topProducts,
      revenueBySegment: segmentRevenue
    };
  }

  /**
   * Inventory analytics - turnover, stock levels, ABC analysis
   */
  async getInventoryAnalytics() {
    const stocks = await this.prisma.stock.findMany({
      where: { status: 'active' },
      include: {
        product: true
      }
    });

    // Stock movements in last 30 days for turnover calculation
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const movements = await this.prisma.stockMovement.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
        movementType: 'out'
      }
    });

    // Low stock alerts
    const lowStockItems = stocks
      .filter(stock => stock.qty < (stock.product.reorderLevel || 0))
      .map(stock => ({
        productId: stock.productId,
        productName: stock.product.name,
        currentQty: stock.qty,
        reorderLevel: stock.product.reorderLevel || 0,
        deficit: (stock.product.reorderLevel || 0) - stock.qty
      }));

    // ABC Analysis (by value)
    const stockValues = stocks.map(stock => ({
      productId: stock.productId,
      productName: stock.product.name,
      quantity: stock.qty,
      value: new Decimal(stock.qty).times(stock.product.costPrice || 0)
    }));

    const totalValue = stockValues.reduce(
      (sum, item) => sum.plus(item.value),
      new Decimal(0)
    );

    const sortedByValue = [...stockValues].sort((a, b) =>
      b.value.comparedTo(a.value)
    );

    let cumulative = new Decimal(0);
    const abcClassification = sortedByValue.map(item => {
      cumulative = cumulative.plus(item.value);
      const percentage = cumulative.dividedBy(totalValue).times(100);

      let category = 'C';
      if (percentage.lessThanOrEqualTo(80)) {
        category = 'A';
      } else if (percentage.lessThanOrEqualTo(95)) {
        category = 'B';
      }

      return {
        ...item,
        category,
        cumulativePercentage: percentage
      };
    });

    return {
      totalStockValue: totalValue,
      totalItems: stocks.length,
      lowStockAlerts: lowStockItems,
      abcAnalysis: {
        categoryA: abcClassification.filter(i => i.category === 'A').length,
        categoryB: abcClassification.filter(i => i.category === 'B').length,
        categoryC: abcClassification.filter(i => i.category === 'C').length
      },
      topValueItems: abcClassification.slice(0, 10)
    };
  }

  /**
   * Financial summaries - P&L overview, AR/AP aging
   */
  async getFinancialSummary(startDate: Date, endDate: Date) {
    // Revenue
    const revenue = await this.prisma.generalLedger.aggregate({
      where: {
        account: { in: ['Sales Revenue', 'Service Revenue'] },
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      _sum: { credit: true }
    });

    // Expenses
    const expenses = await this.prisma.generalLedger.aggregate({
      where: {
        account: {
          contains: 'Expense'
        },
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      _sum: { debit: true }
    });

    const totalRevenue = revenue._sum.credit || new Decimal(0);
    const totalExpenses = expenses._sum.debit || new Decimal(0);
    const netIncome = totalRevenue.minus(totalExpenses);

    // AR Aging
    const now = new Date();
    const receivables = await this.prisma.accountsReceivable.findMany({
      where: { status: { not: 'paid' } }
    });

    const arAging = {
      current: new Decimal(0),
      days30: new Decimal(0),
      days60: new Decimal(0),
      days90: new Decimal(0),
      days90Plus: new Decimal(0)
    };

    for (const ar of receivables) {
      const daysPastDue = Math.floor(
        (now.getTime() - new Date(ar.dueDate).getTime()) / (1000 * 60 * 60 * 24)
      );

      if (daysPastDue <= 0) {
        arAging.current = arAging.current.plus(ar.amount);
      } else if (daysPastDue <= 30) {
        arAging.days30 = arAging.days30.plus(ar.amount);
      } else if (daysPastDue <= 60) {
        arAging.days60 = arAging.days60.plus(ar.amount);
      } else if (daysPastDue <= 90) {
        arAging.days90 = arAging.days90.plus(ar.amount);
      } else {
        arAging.days90Plus = arAging.days90Plus.plus(ar.amount);
      }
    }

    // AP Aging
    const payables = await this.prisma.accountsPayable.findMany({
      where: { status: { not: 'paid' } }
    });

    const apAging = {
      current: new Decimal(0),
      days30: new Decimal(0),
      days60: new Decimal(0),
      days90: new Decimal(0),
      days90Plus: new Decimal(0)
    };

    for (const ap of payables) {
      const daysPastDue = Math.floor(
        (now.getTime() - new Date(ap.dueDate).getTime()) / (1000 * 60 * 60 * 24)
      );

      if (daysPastDue <= 0) {
        apAging.current = apAging.current.plus(ap.amount);
      } else if (daysPastDue <= 30) {
        apAging.days30 = apAging.days30.plus(ap.amount);
      } else if (daysPastDue <= 60) {
        apAging.days60 = apAging.days60.plus(ap.amount);
      } else if (daysPastDue <= 90) {
        apAging.days90 = apAging.days90.plus(ap.amount);
      } else {
        apAging.days90Plus = apAging.days90Plus.plus(ap.amount);
      }
    }

    return {
      period: { startDate, endDate },
      profitLoss: {
        revenue: totalRevenue,
        expenses: totalExpenses,
        netIncome,
        profitMargin: totalRevenue.greaterThan(0)
          ? netIncome.dividedBy(totalRevenue).times(100)
          : new Decimal(0)
      },
      accountsReceivable: arAging,
      accountsPayable: apAging
    };
  }

  /**
   * HR analytics - headcount, payroll summary, attendance
   */
  async getHRAnalytics(month?: number, year?: number) {
    const targetMonth = month || new Date().getMonth() + 1;
    const targetYear = year || new Date().getFullYear();

    // Headcount by department
    const employees = await this.prisma.employeeRecord.findMany({
      where: { status: 'active' }
    });

    const headcountByDept = employees.reduce((acc, emp) => {
      const dept = emp.department || 'Unassigned';
      acc[dept] = (acc[dept] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Payroll summary for month
    const startDate = new Date(targetYear, targetMonth - 1, 1);
    const endDate = new Date(targetYear, targetMonth, 0);

    const payrolls = await this.prisma.payroll.findMany({
      where: {
        payPeriodStart: { gte: startDate },
        payPeriodEnd: { lte: endDate }
      }
    });

    const totalGrossPay = payrolls.reduce(
      (sum, p) => sum.plus(p.grossPay),
      new Decimal(0)
    );
    const totalNetPay = payrolls.reduce(
      (sum, p) => sum.plus(p.netPay),
      new Decimal(0)
    );

    // Attendance rate
    const attendance = await this.prisma.attendance.findMany({
      where: {
        date: {
          gte: startDate,
          lte: endDate
        }
      }
    });

    const workingDays = endDate.getDate();
    const expectedAttendance = employees.length * workingDays;
    const actualAttendance = attendance.filter(a => a.status === 'present').length;
    const attendanceRate = expectedAttendance > 0
      ? (actualAttendance / expectedAttendance) * 100
      : 0;

    return {
      period: { month: targetMonth, year: targetYear },
      headcount: {
        total: employees.length,
        byDepartment: headcountByDept
      },
      payroll: {
        totalGrossPay,
        totalNetPay,
        processedCount: payrolls.length
      },
      attendance: {
        rate: attendanceRate,
        presentDays: actualAttendance,
        expectedDays: expectedAttendance
      }
    };
  }
}
