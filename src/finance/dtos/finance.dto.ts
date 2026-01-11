import { IsString, IsNumber, IsOptional, IsEmail, IsEnum, IsArray, ValidateNested, IsBoolean, IsDateString, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// ============ General Ledger DTOs ============

export class CreateGLAccountDto {
  @ApiProperty({ example: 'ACC-1001' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'Cash Account' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'asset', enum: ['asset', 'liability', 'equity', 'revenue', 'expense'] })
  @IsEnum(['asset', 'liability', 'equity', 'revenue', 'expense'])
  type: string;

  @ApiPropertyOptional({ example: 'current_asset' })
  @IsString()
  @IsOptional()
  subtype?: string;
}

export class JournalEntryLineDto {
  @ApiProperty({ example: 'Cash' })
  @IsString()
  account: string;

  @ApiProperty({ example: 1000.00 })
  @IsNumber()
  @Min(0)
  debit: number;

  @ApiProperty({ example: 0.00 })
  @IsNumber()
  @Min(0)
  credit: number;
}

export class CreateJournalEntryDto {
  @ApiProperty({ example: 'Payment received from customer' })
  @IsString()
  description: string;

  @ApiProperty({ example: 'invoice' })
  @IsString()
  referenceType: string;

  @ApiProperty({ example: 'INV-12345' })
  @IsString()
  referenceId: string;

  @ApiProperty({ type: [JournalEntryLineDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JournalEntryLineDto)
  entries: JournalEntryLineDto[];
}

// ============ Accounts Payable DTOs ============

export class CreateAccountsPayableDto {
  @ApiProperty({ example: 'supplier-uuid' })
  @IsString()
  supplierId: string;

  @ApiProperty({ example: 5000.00 })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ example: '2025-02-15' })
  @IsDateString()
  dueDate: string;

  @ApiProperty({ example: 'INV-SUPP-001' })
  @IsString()
  invoiceNumber: string;

  @ApiPropertyOptional({ example: 'Office supplies purchase' })
  @IsString()
  @IsOptional()
  description?: string;
}

export class RecordAPPaymentDto {
  @ApiProperty({ example: 'ap-uuid' })
  @IsString()
  apId: string;

  @ApiProperty({ example: 5000.00 })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ example: 'bank_transfer', enum: ['cash', 'bank_transfer', 'cheque', 'card'] })
  @IsEnum(['cash', 'bank_transfer', 'cheque', 'card'])
  paymentMethod: string;

  @ApiPropertyOptional({ example: 'TXN-123456' })
  @IsString()
  @IsOptional()
  paymentRef?: string;
}

// ============ Bank Reconciliation DTOs ============

export class BankTransactionDto {
  @ApiProperty({ example: '2025-01-15' })
  @IsDateString()
  date: string;

  @ApiProperty({ example: 'Customer payment - ABC Corp' })
  @IsString()
  description: string;

  @ApiProperty({ example: 1500.00 })
  @IsNumber()
  amount: number;

  @ApiProperty({ example: 'credit', enum: ['debit', 'credit'] })
  @IsEnum(['debit', 'credit'])
  type: string;
}

export class ImportBankStatementDto {
  @ApiProperty({ example: 'Main Business Account' })
  @IsString()
  account: string;

  @ApiProperty({ example: '2025-01-31' })
  @IsDateString()
  statementDate: string;

  @ApiProperty({ type: [BankTransactionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BankTransactionDto)
  transactions: BankTransactionDto[];
}

export class ReconcileTransactionDto {
  @ApiProperty({ example: 'bank-statement-id' })
  @IsString()
  bankStatementId: string;

  @ApiProperty({ example: 'gl-entry-id' })
  @IsString()
  glEntryId: string;
}
