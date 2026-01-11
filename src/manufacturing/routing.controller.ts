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

@ApiTags('Manufacturing - Routings')
@Controller('api/manufacturing/routings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RoutingController {
  constructor(private manufacturingService: ManufacturingService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Routing created' })
  async create(@Body() data: any) {
    return await this.manufacturingService.createRouting(data);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Routings list' })
  async findAll(
    @Query('productId') productId?: string,
    @Query('workCenterId') workCenterId?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      productId,
      workCenterId,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.manufacturingService.findAllRoutings(filters);
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Routing details' })
  async findById(@Param('id') id: string) {
    return await this.manufacturingService.getRoutingById(id);
  }
}
