import { IsString, IsOptional, IsArray, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateTenantDto {
  @ApiProperty({ example: 'SuperERP Corp', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 'https://example.com/logo.png', required: false })
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiProperty({ example: '123 Enterprise Blvd', required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ example: '+1-555-0199', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'https://supererp.com', required: false })
  @IsOptional()
  @IsUrl()
  website?: string;

  @ApiProperty({ example: 'TAX-123456', required: false })
  @IsOptional()
  @IsString()
  taxId?: string;

  @ApiProperty({ example: ['pos', 'sales'], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  enabledModules?: string[];
}
