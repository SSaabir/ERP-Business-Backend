// @ts-nocheck
import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CustomerService } from './customer.service';
import { InvoiceService } from './invoice.service';
import { SalesOrderService } from './sales-order.service';
import { CreateCustomerDto, UpdateCustomerDto, CreateInvoiceDto, UpdateInvoiceDto, RecordPaymentDto, CreateSalesOrderDto, UpdateSalesOrderDto } from './dtos/sales.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('sales')
@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SalesController {
  constructor(
    private readonly customerService: CustomerService,
    private readonly invoiceService: InvoiceService,
    private readonly salesOrderService: SalesOrderService
  ) {}

  // ==================== CUSTOMERS ====================

  @Get('customers')
  @ApiOperation({ summary: 'Get all customers' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  findAllCustomers(
    @Query('segment') segment?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string
  ) {
    return this.customerService.findAll({
      segment,
      status,
      search,
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined
    });
  }

  @Get('customers/:id')
  @ApiOperation({ summary: 'Get customer by ID' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  findCustomerById(@Param('id') id: string) {
    return this.customerService.findById(id);
  }

  @Post('customers')
  @ApiOperation({ summary: 'Create new customer' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  createCustomer(@Body() dto: CreateCustomerDto) {
    return this.customerService.create(dto);
  }

  @Put('customers/:id')
  @ApiOperation({ summary: 'Update customer' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  updateCustomer(@Param('id') id: string, @Body() dto: UpdateCustomerDto) {
    return this.customerService.update(id, dto);
  }

  @Delete('customers/:id')
  @ApiOperation({ summary: 'Delete customer' })
  @Roles('admin', 'sales_manager')
  deleteCustomer(@Param('id') id: string) {
    return this.customerService.delete(id);
  }

  @Get('customers/:id/statistics')
  @ApiOperation({ summary: 'Get customer statistics' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  getCustomerStatistics(@Param('id') id: string) {
    return this.customerService.getStatistics(id);
  }

  @Post('customers/:id/loyalty-points/add')
  @ApiOperation({ summary: 'Add loyalty points' })
  @Roles('admin', 'sales_manager')
  addLoyaltyPoints(@Param('id') id: string, @Body('points') points: number) {
    return this.customerService.addLoyaltyPoints(id, points);
  }

  @Post('customers/:id/loyalty-points/redeem')
  @ApiOperation({ summary: 'Redeem loyalty points' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  redeemLoyaltyPoints(@Param('id') id: string, @Body('points') points: number) {
    return this.customerService.redeemLoyaltyPoints(id, points);
  }

  @Get('customers/segment/:segment')
  @ApiOperation({ summary: 'Get customers by segment' })
  @Roles('admin', 'sales_manager')
  getCustomersBySegment(@Param('segment') segment: string) {
    return this.customerService.getBySegment(segment);
  }

  @Get('customers/top/:limit')
  @ApiOperation({ summary: 'Get top customers by revenue' })
  @Roles('admin', 'sales_manager')
  getTopCustomers(@Param('limit') limit: string) {
    return this.customerService.getTopCustomers(parseInt(limit));
  }

  @Get('customers/search/:query')
  @ApiOperation({ summary: 'Search customers' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  searchCustomers(@Param('query') query: string) {
    return this.customerService.search(query);
  }

  // ==================== INVOICES ====================

  @Get('invoices')
  @ApiOperation({ summary: 'Get all invoices' })
  @Roles('admin', 'sales_manager', 'accountant', 'sales_rep')
  findAllInvoices(
    @Query('status') status?: string,
    @Query('customerId') customerId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string
  ) {
    return this.invoiceService.findAll({
      status,
      customerId,
      startDate,
      endDate,
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined
    });
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get invoice by ID' })
  @Roles('admin', 'sales_manager', 'accountant', 'sales_rep')
  findInvoiceById(@Param('id') id: string) {
    return this.invoiceService.findById(id);
  }

  @Post('invoices')
  @ApiOperation({ summary: 'Create new invoice' })
  @Roles('admin', 'sales_manager', 'accountant')
  createInvoice(@Body() dto: CreateInvoiceDto) {
    return this.invoiceService.create(dto);
  }

  @Put('invoices/:id')
  @ApiOperation({ summary: 'Update invoice' })
  @Roles('admin', 'sales_manager', 'accountant')
  updateInvoice(@Param('id') id: string, @Body() dto: UpdateInvoiceDto) {
    return this.invoiceService.update(id, dto);
  }

  @Post('invoices/payment')
  @ApiOperation({ summary: 'Record invoice payment' })
  @Roles('admin', 'sales_manager', 'accountant')
  recordPayment(@Body() dto: RecordPaymentDto) {
    return this.invoiceService.recordPayment(dto);
  }

  @Put('invoices/:id/cancel')
  @ApiOperation({ summary: 'Cancel invoice' })
  @Roles('admin', 'sales_manager')
  cancelInvoice(@Param('id') id: string) {
    return this.invoiceService.cancel(id);
  }

  @Get('invoices/overdue/all')
  @ApiOperation({ summary: 'Get overdue invoices' })
  @Roles('admin', 'sales_manager', 'accountant')
  getOverdueInvoices() {
    return this.invoiceService.getOverdueInvoices();
  }

  @Get('invoices/aging/:customerId')
  @ApiOperation({ summary: 'Get aging report for customer' })
  @Roles('admin', 'sales_manager', 'accountant')
  getAgingReport(@Param('customerId') customerId?: string) {
    return this.invoiceService.getAgingReport(customerId);
  }

  @Get('invoices/:id/pdf')
  @ApiOperation({ summary: 'Generate invoice PDF' })
  @Roles('admin', 'sales_manager', 'accountant', 'sales_rep')
  generateInvoicePDF(@Param('id') id: string) {
    return this.invoiceService.generatePDF(id);
  }

  @Post('invoices/:id/send-email')
  @ApiOperation({ summary: 'Send invoice email' })
  @Roles('admin', 'sales_manager', 'accountant')
  sendInvoiceEmail(@Param('id') id: string, @Body('email') email?: string) {
    return this.invoiceService.sendEmail(id, email);
  }

  // ==================== SALES ORDERS ====================

  @Get('orders')
  @ApiOperation({ summary: 'Get all sales orders' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  findAllOrders(
    @Query('status') status?: string,
    @Query('customerId') customerId?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string
  ) {
    return this.salesOrderService.findAll({
      status,
      customerId,
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined
    });
  }

  @Get('orders/:id')
  @ApiOperation({ summary: 'Get sales order by ID' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  findOrderById(@Param('id') id: string) {
    return this.salesOrderService.findById(id);
  }

  @Post('orders')
  @ApiOperation({ summary: 'Create new sales order' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  createOrder(@Body() dto: CreateSalesOrderDto) {
    return this.salesOrderService.create(dto);
  }

  @Put('orders/:id')
  @ApiOperation({ summary: 'Update sales order' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  updateOrder(@Param('id') id: string, @Body() dto: UpdateSalesOrderDto) {
    return this.salesOrderService.update(id, dto);
  }

  @Post('orders/:id/convert-to-quote')
  @ApiOperation({ summary: 'Convert order to quote' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  convertToQuote(@Param('id') id: string) {
    return this.salesOrderService.convertToQuote(id);
  }

  @Post('orders/:id/confirm')
  @ApiOperation({ summary: 'Confirm sales order' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  confirmOrder(@Param('id') id: string) {
    return this.salesOrderService.confirmOrder(id);
  }

  @Post('orders/:id/create-invoice')
  @ApiOperation({ summary: 'Create invoice from order' })
  @Roles('admin', 'sales_manager', 'accountant')
  createInvoiceFromOrder(@Param('id') id: string) {
    return this.salesOrderService.createInvoice(id);
  }

  @Post('orders/:id/mark-delivered')
  @ApiOperation({ summary: 'Mark order as delivered' })
  @Roles('admin', 'sales_manager', 'warehouse_manager')
  markOrderDelivered(@Param('id') id: string) {
    return this.salesOrderService.markDelivered(id);
  }

  @Delete('orders/:id')
  @ApiOperation({ summary: 'Cancel sales order' })
  @Roles('admin', 'sales_manager')
  cancelOrder(@Param('id') id: string) {
    return this.salesOrderService.cancel(id);
  }

  @Get('orders/customer/:customerId')
  @ApiOperation({ summary: 'Get orders by customer' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  getOrdersByCustomer(@Param('customerId') customerId: string) {
    return this.salesOrderService.getByCustomer(customerId);
  }

  @Get('orders/stage/:stage')
  @ApiOperation({ summary: 'Get orders by stage' })
  @Roles('admin', 'sales_manager')
  getOrdersByStage(@Param('stage') stage: string) {
    return this.salesOrderService.getByStage(stage);
  }

  @Get('orders/overdue/all')
  @ApiOperation({ summary: 'Get overdue orders' })
  @Roles('admin', 'sales_manager')
  getOverdueOrders() {
    return this.salesOrderService.getOverdueOrders();
  }
}
