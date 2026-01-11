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
import { PriceListService } from './price-list.service';

@ApiTags('Sales - Price Lists')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/sales/price-lists')
export class PriceListController {
  constructor(private readonly priceListService: PriceListService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new price list' })
  @ApiResponse({ status: 201, description: 'Price list created successfully' })
  async create(@Body() createDto: any) {
    try {
      const priceList = await this.priceListService.create(createDto);
      return {
        statusCode: 201,
        message: 'Price list created successfully',
        data: priceList,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get all price lists' })
  @ApiResponse({ status: 200, description: 'List of price lists' })
  async findAll(@Query() filters: any) {
    try {
      const result = await this.priceListService.findAll(filters);
      return {
        statusCode: 200,
        message: 'Price lists retrieved successfully',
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
  @ApiOperation({ summary: 'Get price list analytics' })
  @ApiResponse({ status: 200, description: 'Price list analytics' })
  async getAnalytics() {
    try {
      const analytics = await this.priceListService.getAnalytics();
      return {
        statusCode: 200,
        message: 'Analytics retrieved successfully',
        data: analytics,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post('get-price')
  @ApiOperation({ summary: 'Get price for product/customer/quantity' })
  @ApiResponse({ status: 200, description: 'Price information' })
  async getPrice(@Body() data: any) {
    try {
      const price = await this.priceListService.getPrice(data);
      return {
        statusCode: 200,
        message: 'Price retrieved successfully',
        data: price,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get price list details' })
  @ApiResponse({ status: 200, description: 'Price list details' })
  @ApiResponse({ status: 404, description: 'Price list not found' })
  async findById(@Param('id') id: string) {
    try {
      const priceList = await this.priceListService.findById(id);
      return {
        statusCode: 200,
        message: 'Price list retrieved successfully',
        data: priceList,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a price list' })
  @ApiResponse({ status: 200, description: 'Price list updated' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: any,
  ) {
    try {
      const priceList = await this.priceListService.update(id, updateDto);
      return {
        statusCode: 200,
        message: 'Price list updated successfully',
        data: priceList,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/items')
  @ApiOperation({ summary: 'Add item to price list' })
  @ApiResponse({ status: 201, description: 'Item added to price list' })
  async addItem(
    @Param('id') id: string,
    @Body() itemData: any,
  ) {
    try {
      const item = await this.priceListService.addItem(id, itemData);
      return {
        statusCode: 201,
        message: 'Item added successfully',
        data: item,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Delete('items/:itemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove item from price list' })
  @ApiResponse({ status: 204, description: 'Item removed from price list' })
  async removeItem(@Param('itemId') itemId: string) {
    try {
      await this.priceListService.removeItem(itemId);
      return {
        statusCode: 204,
        message: 'Item removed successfully',
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/activate')
  @ApiOperation({ summary: 'Activate a price list' })
  @ApiResponse({ status: 200, description: 'Price list activated' })
  async activate(@Param('id') id: string) {
    try {
      const priceList = await this.priceListService.activate(id);
      return {
        statusCode: 200,
        message: 'Price list activated successfully',
        data: priceList,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/deactivate')
  @ApiOperation({ summary: 'Deactivate a price list' })
  @ApiResponse({ status: 200, description: 'Price list deactivated' })
  async deactivate(@Param('id') id: string) {
    try {
      const priceList = await this.priceListService.deactivate(id);
      return {
        statusCode: 200,
        message: 'Price list deactivated successfully',
        data: priceList,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a price list' })
  @ApiResponse({ status: 204, description: 'Price list deleted' })
  async delete(@Param('id') id: string) {
    try {
      await this.priceListService.delete(id);
      return {
        statusCode: 204,
        message: 'Price list deleted successfully',
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }
}
