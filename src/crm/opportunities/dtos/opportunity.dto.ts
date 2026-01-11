import { IsString, IsOptional, IsNumber, IsDateString, IsArray, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOpportunityDto {
  @ApiProperty({ example: 'Enterprise License Deal' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Multi-year enterprise software license', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'stage-uuid-123' })
  @IsString()
  stageId: string;

  @ApiProperty({ example: 'customer-uuid-123', required: false })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ example: 'lead-uuid-456', required: false })
  @IsOptional()
  @IsString()
  leadId?: string;

  @ApiProperty({ example: 100000, description: 'Expected deal value' })
  @IsNumber()
  value: number;

  @ApiProperty({ example: 75, minimum: 0, maximum: 100, description: 'Probability 0-100%' })
  @IsNumber()
  @Min(0)
  @Max(100)
  probability: number;

  @ApiProperty({ example: '2025-03-31' })
  @IsDateString()
  expectedCloseDate: string;

  @ApiProperty({ example: 'user-uuid-789', required: false })
  @IsOptional()
  @IsString()
  assignedTo?: string;

  @ApiProperty({ example: 'high', enum: ['low', 'medium', 'high', 'urgent'], required: false })
  @IsOptional()
  @IsString()
  priority?: string;

  @ApiProperty({ example: 'website', required: false })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiProperty({ example: ['enterprise', 'strategic'], required: false })
  @IsOptional()
  @IsArray()
  tags?: string[];
}

export class UpdateOpportunityDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  stageId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  value?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  probability?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  expectedCloseDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  assignedTo?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  priority?: string;

  @ApiProperty({ enum: ['open', 'won', 'lost'], required: false })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  lossReason?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsArray()
  tags?: string[];
}

export class OpportunityFilterDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  stageId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  assignedTo?: string;

  @ApiProperty({ enum: ['open', 'won', 'lost'], required: false })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  probabilityMin?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  probabilityMax?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiProperty({ default: 0 })
  @IsOptional()
  @IsNumber()
  skip?: number;

  @ApiProperty({ default: 50 })
  @IsOptional()
  @IsNumber()
  take?: number;
}

export class OpportunityResponseDto {
  id: string;
  name: string;
  description?: string;
  stageId: string;
  customerId?: string;
  expectedValue: number;
  probability: number;
  expectedCloseDate: Date;
  assignedTo?: string;
  priority: string;
  status: string;
  source?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}
