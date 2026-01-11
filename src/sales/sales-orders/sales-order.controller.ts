// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  BadRequestException,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { SalesOrderService } from './sales-order.service';

@ApiTags('Sales - Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/sales/orders')
export class SalesOrderController {
  constructor(private readonly salesOrderService: SalesOrderService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new sales order' })
  @ApiResponse({ status: 201, description: 'Sales order created successfully' })
  async create(@Body() createOrderDto: any) {
    try {
      const order = await this.salesOrderService.create(createOrderDto);
      return {
        statusCode: 201,
        message: 'Sales order created successfully',
        data: order,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get all sales orders' })
  @ApiResponse({ status: 200, description: 'List of sales orders' })
  async findAll(@Query() filters: any) {
    try {
      const result = await this.salesOrderService.findAll(filters);
      return {
        statusCode: 200,
        message: 'Sales orders retrieved successfully',
        data: result.data,
        meta: {
          total: result.total,
          page: result.page,
        },
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get sales orders analytics' })
  @ApiResponse({ status: 200, description: 'Sales analytics' })
  async getAnalytics(@Query() filters: any) {
    try {
      const analytics = await this.salesOrderService.getAnalytics(filters);
      return {
        statusCode: 200,
        message: 'Analytics retrieved successfully',
        data: analytics,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get sales order details' })
  @ApiResponse({ status: 200, description: 'Sales order details' })
  @ApiResponse({ status: 404, description: 'Sales order not found' })
  async findById(@Param('id') id: string) {
    try {
      const order = await this.salesOrderService.findById(id);
      return {
        statusCode: 200,
        message: 'Sales order retrieved successfully',
        data: order,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a sales order' })
  @ApiResponse({ status: 200, description: 'Sales order updated' })
  async update(
    @Param('id') id: string,
    @Body() updateOrderDto: any,
  ) {
    try {
      const order = await this.salesOrderService.update(id, updateOrderDto);
      return {
        statusCode: 200,
        message: 'Sales order updated successfully',
        data: order,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/confirm')
  @ApiOperation({ summary: 'Confirm a sales order' })
  @ApiResponse({ status: 200, description: 'Sales order confirmed' })
  async confirm(@Param('id') id: string) {
    try {
      const order = await this.salesOrderService.confirm(id);
      return {
        statusCode: 200,
        message: 'Sales order confirmed successfully',
        data: order,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/to-invoice')
  @ApiOperation({ summary: 'Convert sales order to invoice' })
  @ApiResponse({ status: 200, description: 'Invoice created from sales order' })
  async toInvoice(@Param('id') id: string) {
    try {
      const invoice = await this.salesOrderService.toInvoice(id);
      return {
        statusCode: 200,
        message: 'Invoice created successfully',
        data: invoice,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Duplicate a sales order' })
  @ApiResponse({ status: 201, description: 'Sales order duplicated' })
  async duplicate(@Param('id') id: string) {
    try {
      const order = await this.salesOrderService.duplicate(id);
      return {
        statusCode: 201,
        message: 'Sales order duplicated successfully',
        data: order,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a sales order' })
  @ApiResponse({ status: 200, description: 'Sales order cancelled' })
  async cancel(@Param('id') id: string) {
    try {
      const order = await this.salesOrderService.cancel(id);
      return {
        statusCode: 200,
        message: 'Sales order cancelled successfully',
        data: order,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a sales order' })
  @ApiResponse({ status: 204, description: 'Sales order deleted' })
  async delete(@Param('id') id: string) {
    try {
      await this.salesOrderService.delete(id);
      return {
        statusCode: 204,
        message: 'Sales order deleted successfully',
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }
}
