import { IsString, IsNumber, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class POSTransactionItemDto {
  @ApiProperty()
  @IsString()
  productId: string;

  @ApiProperty()
  @IsNumber()
  quantity: number;

  @ApiProperty()
  @IsNumber()
  price: number;
}

export class CreatePOSTransactionDto {
  @ApiProperty()
  @IsString()
  sessionId: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  invoiceId?: string;

  @ApiProperty()
  @IsString()
  type: string;

  @ApiProperty()
  @IsNumber()
  amount: number;

  @ApiProperty()
  @IsString()
  paymentMethod: string;

  @ApiProperty({ type: [POSTransactionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => POSTransactionItemDto)
  items: POSTransactionItemDto[];
}

