// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ManufacturingService } from './manufacturing.service';

@ApiTags('Manufacturing - BOM (Bills of Material)')
@Controller('api/manufacturing/bom')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BOMController {
  constructor(private manufacturingService: ManufacturingService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'BOM created' })
  async create(@Body() data: any) {
    return await this.manufacturingService.createBOM(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'BOMs list' })
  async findAll(
    @Query('productId') productId?: string,
    @Query('status') status?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      productId,
      status,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.manufacturingService.findAllBOMs(filters);
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'BOM details' })
  async findById(@Param('id') id: string) {
    return await this.manufacturingService.getBOMById(id);
  }

  @Post(':id/create-revision')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Revision created' })
  async createRevision(@Param('id') id: string) {
    return await this.manufacturingService.createBOMRevision(id);
  }
}
