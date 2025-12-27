import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CRMService } from './crm.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('crm')
@Controller('crm')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CRMController {
  constructor(private readonly crmService: CRMService) {}

  @Get('leads')
  @ApiOperation({ summary: 'Get all leads' })
  getLeads() {
    return this.crmService.getLeads();
  }

  @Get('leads/:id')
  @ApiOperation({ summary: 'Get lead by ID' })
  getLead(@Param('id') id: string) {
    return this.crmService.getLead(id);
  }
}

