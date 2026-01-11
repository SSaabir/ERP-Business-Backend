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

@ApiTags('Manufacturing - Quality Control')
@Controller('api/manufacturing/quality-control')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class QualityControlController {
  constructor(private manufacturingService: ManufacturingService) {}

  @Post('templates')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'QC template created' })
  async createTemplate(@Body() data: any) {
    return await this.manufacturingService.createQCTemplate(data);
  }

  @Get('templates')
  @ApiResponse({ status: 200, description: 'QC templates' })
  async findAllTemplates(
    @Query('productId') productId?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      productId,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.manufacturingService.findAllQCTemplates(filters);
  }

  @Post('checks')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'QC check created' })
  async createCheck(@Body() data: any) {
    return await this.manufacturingService.createQCCheck(data);
  }

  @Get('checks/:id')
  @ApiResponse({ status: 200, description: 'QC check details' })
  async getCheckDetails(@Param('id') id: string) {
    return await this.manufacturingService.getQCCheckById(id);
  }

  @Post('checks/:id/record-result')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Result recorded' })
  async recordResult(
    @Param('id') id: string,
    @Body() data: any,
  ) {
    return await this.manufacturingService.recordQCResult(id, data);
  }

  @Post('checks/:id/close')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'QC check closed' })
  async closeCheck(@Param('id') id: string) {
    return await this.manufacturingService.closeQCCheck(id);
  }
}
