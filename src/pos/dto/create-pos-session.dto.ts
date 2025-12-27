import { IsString, IsNumber, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePOSSessionDto {
  @ApiProperty()
  @IsString()
  sessionNumber: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty()
  @IsNumber()
  openingBalance: number;
}

