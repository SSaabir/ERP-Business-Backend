import { Controller, Get, Post, Body, Param, Patch, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { POSService } from './pos.service';
import { CreatePOSSessionDto } from './dto/create-pos-session.dto';
import { CreatePOSTransactionDto } from './dto/create-pos-transaction.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ModuleAccessGuard } from '../auth/guards/module-access.guard';
import { RequiredModule } from '../auth/decorators/required-module.decorator';

@ApiTags('pos')
@Controller('pos')
@UseGuards(JwtAuthGuard, ModuleAccessGuard)
@RequiredModule('pos')
@ApiBearerAuth()
export class POSController {
  constructor(private readonly posService: POSService) {}

  @Post('sessions')
  @ApiOperation({ summary: 'Create a new POS session' })
  createSession(@Body() createSessionDto: CreatePOSSessionDto, @Request() req) {
    createSessionDto.userId = req.user.id;
    return this.posService.createSession(createSessionDto);
  }

  @Get('sessions')
  @ApiOperation({ summary: 'Get all active POS sessions' })
  getActiveSessions() {
    return this.posService.getActiveSessions();
  }

  @Get('sessions/:id')
  @ApiOperation({ summary: 'Get POS session by ID' })
  getSession(@Param('id') id: string) {
    return this.posService.getSession(id);
  }

  @Patch('sessions/:id/close')
  @ApiOperation({ summary: 'Close a POS session' })
  closeSession(@Param('id') id: string, @Body('closingBalance') closingBalance: number) {
    return this.posService.closeSession(id, closingBalance);
  }

  @Post('transactions')
  @ApiOperation({ summary: 'Create a POS transaction' })
  createTransaction(@Body() createTransactionDto: CreatePOSTransactionDto) {
    return this.posService.createTransaction(createTransactionDto);
  }

  @Get('sessions/:id/transactions')
  @ApiOperation({ summary: 'Get all transactions for a session' })
  getSessionTransactions(@Param('id') id: string) {
    return this.posService.getSessionTransactions(id);
  }
}

