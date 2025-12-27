import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MarketingService } from './marketing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('marketing')
@Controller('marketing')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MarketingController {
  constructor(private readonly marketingService: MarketingService) {}

  @Get('campaigns')
  @ApiOperation({ summary: 'Get all marketing campaigns' })
  getCampaigns() {
    return this.marketingService.getCampaigns();
  }

  @Get('templates')
  @ApiOperation({ summary: 'Get all email templates' })
  getTemplates() {
    return this.marketingService.getTemplates();
  }
}

