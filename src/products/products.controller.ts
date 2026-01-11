import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('products')
@Controller('products')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new product' })
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all products' })
  findAll() {
    return this.productsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get product by ID' })
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update product' })
  update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productsService.update(id, updateProductDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete product' })
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }

  // ==================== BARCODE ENDPOINTS ====================

  @Get('barcodes')
  @ApiOperation({ summary: 'List all barcodes' })
  getAllBarcodes() {
    return this.productsService.listBarcodes();
  }

  @Get('barcodes/lookup/:barcode')
  @ApiOperation({ summary: 'Lookup product by barcode' })
  lookupBarcode(@Param('barcode') barcode: string) {
    return this.productsService.lookupBarcode(barcode);
  }

  @Post('barcodes')
  @ApiOperation({ summary: 'Create barcode for product' })
  createBarcode(@Body() dto: { barcode: string; productId: string; type: string }) {
    return this.productsService.createBarcode(dto);
  }

  @Post('barcodes/generate/:productId')
  @ApiOperation({ summary: 'Generate barcode for product' })
  generateBarcode(@Param('productId') productId: string) {
    return this.productsService.generateBarcodeForProduct(productId);
  }
}

