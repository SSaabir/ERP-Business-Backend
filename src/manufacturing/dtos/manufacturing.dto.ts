import { IsString, IsNumber, IsOptional, IsEnum, IsArray, ValidateNested, IsDateString, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// ============ Bill of Materials (BOM) DTOs ============

export class BOMItemDto {
  @ApiProperty({ example: 'component-product-uuid' })
  @IsString()
  componentId: string;

  @ApiProperty({ example: 5 })
  @IsNumber()
  @Min(0)
  quantity: number;

  @ApiProperty({ example: 'kg' })
  @IsString()
  unit: string;

  @ApiPropertyOptional({ example: 2.5 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  wastagePercent?: number;
}

export class CreateBOMDto {
  @ApiProperty({ example: 'finished-product-uuid' })
  @IsString()
  productId: string;

  @ApiProperty({ type: [BOMItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BOMItemDto)
  items: BOMItemDto[];

  @ApiPropertyOptional({ example: '1.0' })
  @IsString()
  @IsOptional()
  version?: string;

  @ApiPropertyOptional({ example: 'Standard production BOM' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateBOMDto {
  @ApiPropertyOptional({ type: [BOMItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BOMItemDto)
  @IsOptional()
  items?: BOMItemDto[];

  @ApiPropertyOptional({ example: '1.1' })
  @IsString()
  @IsOptional()
  version?: string;

  @ApiPropertyOptional({ example: 'active', enum: ['active', 'archived', 'draft'] })
  @IsEnum(['active', 'archived', 'draft'])
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ example: 'Updated wastage percentages' })
  @IsString()
  @IsOptional()
  notes?: string;
}

// ============ Production Order DTOs ============

export class CreateProductionOrderDto {
  @ApiProperty({ example: 'product-uuid' })
  @IsString()
  productId: string;

  @ApiProperty({ example: 'bom-uuid' })
  @IsString()
  bomId: string;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(1)
  quantityToProduce: number;

  @ApiProperty({ example: '2025-02-01T08:00:00Z' })
  @IsDateString()
  scheduledStart: string;

  @ApiProperty({ example: '2025-02-05T17:00:00Z' })
  @IsDateString()
  scheduledEnd: string;

  @ApiPropertyOptional({ example: 'high', enum: ['low', 'normal', 'high', 'urgent'] })
  @IsEnum(['low', 'normal', 'high', 'urgent'])
  @IsOptional()
  priority?: string;

  @ApiPropertyOptional({ example: 'Rush order for customer XYZ' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateProductionOrderDto {
  @ApiPropertyOptional({ example: 'in_progress', enum: ['planned', 'in_progress', 'completed', 'cancelled'] })
  @IsEnum(['planned', 'in_progress', 'completed', 'cancelled'])
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ example: 95 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  quantityProduced?: number;

  @ApiPropertyOptional({ example: '2025-02-01T09:30:00Z' })
  @IsDateString()
  @IsOptional()
  actualStart?: string;

  @ApiPropertyOptional({ example: '2025-02-04T16:45:00Z' })
  @IsDateString()
  @IsOptional()
  actualEnd?: string;

  @ApiPropertyOptional({ example: 'Completed ahead of schedule' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class CompleteProductionOrderDto {
  @ApiProperty({ example: 98 })
  @IsNumber()
  @Min(1)
  quantityProduced: number;
}

export class CancelProductionOrderDto {
  @ApiPropertyOptional({ example: 'Material shortage' })
  @IsString()
  @IsOptional()
  reason?: string;
}
