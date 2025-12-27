import { IsString, IsEmail, IsOptional, IsBoolean, IsDecimal } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateCustomerDto {
  @ApiProperty({ example: '+1234567890' })
  @IsString()
  mobile: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: 'john@example.com', required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ example: 'male', required: false })
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiProperty({ example: 'New York', required: false })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  ebill?: boolean;

  @ApiProperty({ example: '0.00', required: false })
  @IsOptional()
  points?: number;

  @ApiProperty({ example: 'uuid', required: false })
  @IsOptional()
  @IsString()
  employeeId?: string;
}

