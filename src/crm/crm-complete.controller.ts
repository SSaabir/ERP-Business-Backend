import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { OpportunityService, ActivityService } from './opportunity.service';
import { CreateOpportunityDto, UpdateOpportunityDto, CreateActivityDto, UpdateActivityDto } from '../sales/dtos/sales.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('crm')
@Controller('crm')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CRMController {
  constructor(
    private readonly opportunityService: OpportunityService,
    private readonly activityService: ActivityService
  ) {}

  // ==================== OPPORTUNITIES ====================

  @Get('opportunities')
  @ApiOperation({ summary: 'Get all opportunities' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  findAllOpportunities(
    @Query('stage') stage?: string,
    @Query('customerId') customerId?: string,
    @Query('assignedTo') assignedTo?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string
  ) {
    return this.opportunityService.findAll({
      stage,
      customerId,
      assignedTo,
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined
    });
  }

  @Get('opportunities/:id')
  @ApiOperation({ summary: 'Get opportunity by ID' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  findOpportunityById(@Param('id') id: string) {
    return this.opportunityService.findById(id);
  }

  @Post('opportunities')
  @ApiOperation({ summary: 'Create new opportunity' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  createOpportunity(@Body() dto: CreateOpportunityDto) {
    return this.opportunityService.create(dto);
  }

  @Put('opportunities/:id')
  @ApiOperation({ summary: 'Update opportunity' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  updateOpportunity(@Param('id') id: string, @Body() dto: UpdateOpportunityDto) {
    return this.opportunityService.update(id, dto);
  }

  @Delete('opportunities/:id')
  @ApiOperation({ summary: 'Delete opportunity' })
  @Roles('admin', 'sales_manager')
  deleteOpportunity(@Param('id') id: string) {
    return this.opportunityService.delete(id);
  }

  @Post('opportunities/:id/next-stage')
  @ApiOperation({ summary: 'Move opportunity to next stage' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  moveToNextStage(@Param('id') id: string) {
    return this.opportunityService.moveToNextStage(id);
  }

  @Get('opportunities/stage/:stage')
  @ApiOperation({ summary: 'Get opportunities by stage' })
  @Roles('admin', 'sales_manager')
  getOpportunitiesByStage(@Param('stage') stage: string) {
    return this.opportunityService.getByStage(stage);
  }

  @Get('pipeline/summary')
  @ApiOperation({ summary: 'Get pipeline summary' })
  @Roles('admin', 'sales_manager')
  getPipelineSummary() {
    return this.opportunityService.getPipelineSummary();
  }

  @Get('opportunities/closing/this-month')
  @ApiOperation({ summary: 'Get opportunities closing this month' })
  @Roles('admin', 'sales_manager')
  getOpportunitiesClosingThisMonth() {
    return this.opportunityService.getClosingThisMonth();
  }

  // ==================== ACTIVITIES ====================

  @Get('activities')
  @ApiOperation({ summary: 'Get all activities' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  findAllActivities(
    @Query('customerId') customerId?: string,
    @Query('opportunityId') opportunityId?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('assignedTo') assignedTo?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string
  ) {
    return this.activityService.findAll({
      customerId,
      opportunityId,
      type,
      status,
      assignedTo,
      skip: skip ? parseInt(skip) : undefined,
      take: take ? parseInt(take) : undefined
    });
  }

  @Get('activities/:id')
  @ApiOperation({ summary: 'Get activity by ID' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  findActivityById(@Param('id') id: string) {
    return this.activityService.findById(id);
  }

  @Post('activities')
  @ApiOperation({ summary: 'Create new activity' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  createActivity(@Body() dto: CreateActivityDto) {
    return this.activityService.create(dto);
  }

  @Put('activities/:id')
  @ApiOperation({ summary: 'Update activity' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  updateActivity(@Param('id') id: string, @Body() dto: UpdateActivityDto) {
    return this.activityService.update(id, dto);
  }

  @Delete('activities/:id')
  @ApiOperation({ summary: 'Delete activity' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  deleteActivity(@Param('id') id: string) {
    return this.activityService.delete(id);
  }

  @Post('activities/:id/complete')
  @ApiOperation({ summary: 'Mark activity as completed' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  markActivityCompleted(@Param('id') id: string) {
    return this.activityService.markCompleted(id);
  }

  @Get('activities/upcoming/assigned')
  @ApiOperation({ summary: 'Get upcoming activities' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  getUpcomingActivities(@Query('assignedTo') assignedTo?: string) {
    return this.activityService.getUpcoming(assignedTo);
  }

  @Get('activities/overdue/assigned')
  @ApiOperation({ summary: 'Get overdue activities' })
  @Roles('admin', 'sales_manager', 'sales_rep')
  getOverdueActivities(@Query('assignedTo') assignedTo?: string) {
    return this.activityService.getOverdue(assignedTo);
  }
}
