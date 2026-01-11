import { Module } from '@nestjs/common';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { InvoiceController } from './invoice.controller';
import { BankReconciliationController } from './bank-reconciliation.controller';
import { GeneralLedgerController } from './general-ledger.controller';
import { FinancialStatementController } from './financial-statement.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [
    FinanceController,
    InvoiceController,
    BankReconciliationController,
    GeneralLedgerController,
    FinancialStatementController,
  ],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}

