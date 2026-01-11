import { IsString, IsOptional, IsNumber, IsDateString, IsArray, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum ActivityType {
  CALL = 'call',
  EMAIL = 'email',
  MEETING = 'meeting',
  TASK = 'task',
  NOTE = 'note',
}

export enum ActivityStatus {
  PLANNED = 'planned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export class CreateActivityDto {
  @ApiProperty({ enum: ActivityType, example: 'call' })
  @IsEnum(ActivityType)
  type: string;

  @ApiProperty({ example: 'Follow up on enterprise deal' })
  @IsString()
  subject: string;

  @ApiProperty({ example: 'Discuss pricing and timeline', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'opportunity-uuid', required: false })
  @IsOptional()
  @IsString()
  opportunityId?: string;

  @ApiProperty({ example: 'customer-uuid', required: false })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ example: 'lead-uuid', required: false })
  @IsOptional()
  @IsString()
  leadId?: string;

  @ApiProperty({ example: '2025-01-15T14:00:00Z', required: false })
  @IsOptional()
  @IsDateString()
  scheduledDate?: string;

  @ApiProperty({ example: '2025-01-15T17:00:00Z', required: false })
  @IsOptional()
  @IsDateString()
  completionDate?: string;

  @ApiProperty({ example: '2025-01-15T17:00:00Z', required: false })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiProperty({ example: 60, description: 'Duration in minutes', required: false })
  @IsOptional()
  @IsNumber()
  duration?: number;

  @ApiProperty({ example: 'user-uuid' })
  @IsString()
  assignedTo: string;

  @ApiProperty({ example: 'Conference Room A', required: false })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ example: ['john@example.com', 'jane@example.com'], required: false })
  @IsOptional()
  @IsArray()
  participants?: string[];

  @ApiProperty({ example: 'Review proposal before meeting', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ example: ['proposal.pdf', 'pricing.xlsx'], required: false })
  @IsOptional()
  @IsArray()
  attachments?: string[];
}

export class UpdateActivityDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: ActivityType, required: false })
  @IsOptional()
  @IsEnum(ActivityType)
  type?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  scheduledDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  completionDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  duration?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  assignedTo?: string;

  @ApiProperty({ enum: ActivityStatus, required: false })
  @IsOptional()
  @IsEnum(ActivityStatus)
  status?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsArray()
  participants?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsArray()
  attachments?: string[];
}

export class ActivityFilterDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  opportunityId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  leadId?: string;

  @ApiProperty({ enum: ActivityType, required: false })
  @IsOptional()
  @IsEnum(ActivityType)
  type?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  assignedTo?: string;

  @ApiProperty({ enum: ActivityStatus, required: false })
  @IsOptional()
  @IsEnum(ActivityStatus)
  status?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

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

export class ActivityResponseDto {
  id: string;
  type: string;
  subject: string;
  description?: string;
  opportunityId?: string;
  customerId?: string;
  leadId?: string;
  scheduledDate?: Date;
  completionDate?: Date;
  dueDate?: Date;
  duration?: number;
  assignedTo: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}
