// @ts-nocheck
import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { OpportunityService } from './opportunity.service';
import {
  CreateOpportunityDto,
  UpdateOpportunityDto,
  OpportunityFilterDto,
  OpportunityResponseDto,
} from './dtos/opportunity.dto';

@ApiTags('CRM - Opportunities')
@Controller('crm/opportunities')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OpportunityController {
  constructor(private readonly opportunityService: OpportunityService) {}

  /**
   * Create a new opportunity
   */
  @Post()
  @ApiOperation({ summary: 'Create a new opportunity' })
  @ApiResponse({
    status: 201,
    description: 'Opportunity created successfully',
    type: OpportunityResponseDto,
  })
  async create(@Body() createDto: CreateOpportunityDto) {
    return this.opportunityService.create(createDto);
  }

  /**
   * Get all opportunities with filtering
   */
  @Get()
  @ApiOperation({ summary: 'Get all opportunities with filtering and pagination' })
  @ApiResponse({
    status: 200,
    description: 'List of opportunities',
    schema: {
      properties: {
        data: { type: 'array', items: { $ref: '#/components/schemas/OpportunityResponseDto' } },
        total: { type: 'number' },
        page: { type: 'number' },
      },
    },
  })
  async findAll(@Query() filters: OpportunityFilterDto) {
    return this.opportunityService.findAll(filters);
  }

  /**
   * Get opportunity by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get opportunity details by ID' })
  @ApiResponse({
    status: 200,
    description: 'Opportunity details',
    type: OpportunityResponseDto,
  })
  async findById(@Param('id') id: string) {
    return this.opportunityService.findById(id);
  }

  /**
   * Update opportunity
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Update opportunity details' })
  @ApiResponse({
    status: 200,
    description: 'Opportunity updated successfully',
    type: OpportunityResponseDto,
  })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateOpportunityDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.opportunityService.update(id, updateDto, userId || 'system-user');
  }

  /**
   * Move opportunity to different stage
   */
  @Post(':id/move-stage/:stageId')
  @ApiOperation({ summary: 'Move opportunity to a different sales stage' })
  @ApiResponse({
    status: 200,
    description: 'Opportunity moved to new stage',
  })
  async moveToStage(
    @Param('id') id: string,
    @Param('stageId') stageId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.opportunityService.moveToStage(id, stageId, userId || 'system-user');
  }

  /**
   * Mark opportunity as won
   */
  @Post(':id/mark-won')
  @ApiOperation({ summary: 'Mark opportunity as won' })
  @ApiResponse({ status: 200, description: 'Opportunity marked as won' })
  async markAsWon(@Param('id') id: string) {
    const userId = 'system-user'; // Placeholder
    return this.opportunityService.markAsWon(id, userId);
  }

  /**
   * Mark opportunity as lost
   */
  @Post(':id/mark-lost')
  @ApiOperation({ summary: 'Mark opportunity as lost with reason' })
  @ApiResponse({ status: 200, description: 'Opportunity marked as lost' })
  async markAsLost(
    @Param('id') id: string,
    @Body('lossReason') lossReason: string,
  ) {
    const userId = 'system-user'; // Placeholder
    return this.opportunityService.markAsLost(id, lossReason, userId);
  }

  /**
   * Delete opportunity
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete an opportunity' })
  @ApiResponse({ status: 200, description: 'Opportunity deleted successfully' })
  async delete(@Param('id') id: string) {
    return this.opportunityService.delete(id);
  }

  /**
   * Get sales funnel report
   */
  @Get('analytics/funnel')
  @ApiOperation({ summary: 'Get sales funnel by stage' })
  @ApiResponse({
    status: 200,
    description: 'Sales funnel data',
    schema: {
      type: 'array',
      items: {
        properties: {
          stage: { type: 'string' },
          count: { type: 'number' },
          sequence: { type: 'number' },
        },
      },
    },
  })
  async getSalesFunnel() {
    return this.opportunityService.getSalesFunnel();
  }

  /**
   * Get revenue forecast
   */
  @Get('analytics/forecast')
  @ApiOperation({ summary: 'Get revenue forecast based on open opportunities' })
  @ApiResponse({
    status: 200,
    description: 'Revenue forecast by stage',
    schema: {
      type: 'array',
      items: {
        properties: {
          stage: { type: 'string' },
          value: { type: 'number' },
          count: { type: 'number' },
          probability: { type: 'number' },
        },
      },
    },
  })
  async getRevenueForecast() {
    return this.opportunityService.getRevenueForecast();
  }
}
