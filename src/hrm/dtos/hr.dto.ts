import { IsString, IsNumber, IsOptional, IsDateString, IsArray, ValidateNested, Min, IsEmail, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

// Employee DTOs
export class CreateEmployeeDto {
  @ApiProperty()
  @IsString()
  firstName: string;

  @ApiProperty()
  @IsString()
  lastName: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty()
  @IsString()
  department: string;

  @ApiProperty()
  @IsString()
  position: string;

  @ApiProperty()
  @IsDateString()
  hireDate: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  salary: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  employmentType?: string; // full-time, part-time, contract

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  managerId?: string;
}

export class UpdateEmployeeDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  position?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  salary?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  managerId?: string;
}

// Payroll DTOs
export class PayrollLineDto {
  @ApiProperty()
  @IsString()
  description: string;

  @ApiProperty()
  @IsNumber()
  amount: number;

  @ApiProperty()
  @IsString()
  type: string; // earning, deduction, tax, benefit
}

export class CreatePayrollDto {
  @ApiProperty()
  @IsString()
  employeeId: string;

  @ApiProperty()
  @IsDateString()
  periodStart: string;

  @ApiProperty()
  @IsDateString()
  periodEnd: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  basicSalary: number;

  @ApiProperty({ type: [PayrollLineDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PayrollLineDto)
  lines?: PayrollLineDto[];
}

// Attendance DTOs
export class CreateAttendanceDto {
  @ApiProperty()
  @IsString()
  employeeId: string;

  @ApiProperty()
  @IsDateString()
  date: string;

  @ApiProperty()
  @IsString()
  checkIn: string; // HH:MM

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  checkOut?: string; // HH:MM

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateAttendanceDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  checkOut?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  status?: string; // present, absent, late, half-day

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  hoursWorked?: number;
}

// Leave Request DTOs
export class CreateLeaveRequestDto {
  @ApiProperty()
  @IsString()
  employeeId: string;

  @ApiProperty()
  @IsString()
  leaveType: string; // sick, vacation, personal, maternity, paternity

  @ApiProperty()
  @IsDateString()
  startDate: string;

  @ApiProperty()
  @IsDateString()
  endDate: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  days?: number;
}

export class ApproveLeaveDto {
  @ApiProperty()
  @IsString()
  leaveRequestId: string;

  @ApiProperty()
  @IsString()
  @IsEnum(['approved', 'rejected'])
  status: 'approved' | 'rejected';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  comments?: string;
}

// Recruitment DTOs
export class CreateJobApplicationDto {
  @ApiProperty()
  @IsString()
  positionId: string;

  @ApiProperty()
  @IsString()
  firstName: string;

  @ApiProperty()
  @IsString()
  lastName: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  phone: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  resumeUrl?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  coverLetter?: string;
}

export class ScheduleInterviewDto {
  @ApiProperty()
  @IsString()
  applicantId: string;

  @ApiProperty()
  @IsDateString()
  scheduledDate: string;

  @ApiProperty()
  @IsString()
  interviewType: string; // phone, video, in-person

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  interviewerIds?: string; // Comma-separated IDs

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  location?: string;
}
