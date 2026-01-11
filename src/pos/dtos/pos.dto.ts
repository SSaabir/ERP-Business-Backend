import { IsString, IsNumber, IsOptional, IsEnum, IsArray, ValidateNested, IsBoolean, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// ============ POS Session DTOs ============

export class OpenPOSSessionDto {
  @ApiProperty({ example: 'user-uuid' })
  @IsString()
  userId: string;

  @ApiProperty({ example: 500.00 })
  @IsNumber()
  @Min(0)
  openingBalance: number;
}

export class ClosePOSSessionDto {
  @ApiProperty({ example: 1250.50 })
  @IsNumber()
  @Min(0)
  actualBalance: number;
}

// ============ POS Transaction DTOs ============

export class POSTransactionItemDto {
  @ApiProperty({ example: 'product-uuid' })
  @IsString()
  productId: string;

  @ApiPropertyOptional({ example: 'variant-uuid' })
  @IsString()
  @IsOptional()
  variantId?: string;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 25.00 })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiPropertyOptional({ example: 5.00 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  discount?: number;
}

export class CreatePOSTransactionDto {
  @ApiProperty({ example: 'session-uuid' })
  @IsString()
  sessionId: string;

  @ApiProperty({ example: 'window-1' })
  @IsString()
  windowId: string;

  @ApiProperty({ type: [POSTransactionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => POSTransactionItemDto)
  items: POSTransactionItemDto[];
}

export class UpdateCartDto {
  @ApiProperty({ type: [POSTransactionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => POSTransactionItemDto)
  items: POSTransactionItemDto[];
}

export class ApplyDiscountDto {
  @ApiProperty({ example: 10.00 })
  @IsNumber()
  @Min(0)
  amount: number;
}

export class CompletePOSTransactionDto {
  @ApiProperty({ example: 'cash', enum: ['cash', 'card', 'mobile_payment', 'store_credit'] })
  @IsEnum(['cash', 'card', 'mobile_payment', 'store_credit'])
  paymentMethod: string;

  @ApiProperty({ example: 100.00 })
  @IsNumber()
  @Min(0)
  amountPaid: number;

  @ApiPropertyOptional({ example: 'TXN-123456' })
  @IsString()
  @IsOptional()
  paymentRef?: string;

  @ApiPropertyOptional({ example: 'customer-uuid' })
  @IsString()
  @IsOptional()
  customerId?: string;
}
