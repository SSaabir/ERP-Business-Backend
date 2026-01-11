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
import { ActivityService } from './activity.service';
import { CreateActivityDto, UpdateActivityDto, ActivityFilterDto, ActivityResponseDto } from './dtos/activity.dto';

@ApiTags('CRM - Activities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/crm/activities')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new activity' })
  @ApiResponse({ status: 201, description: 'Activity created successfully', type: ActivityResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async create(@Body() createActivityDto: CreateActivityDto) {
    try {
      const activity = await this.activityService.create(createActivityDto, 'current-user-id');
      return {
        statusCode: 201,
        message: 'Activity created successfully',
        data: activity,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get all activities with filtering' })
  @ApiResponse({ status: 200, description: 'List of activities', type: [ActivityResponseDto] })
  async findAll(@Query() filterDto: ActivityFilterDto) {
    try {
      const [activities, total] = await Promise.all([
        this.activityService.findAll(filterDto),
        this.activityService.countAll(filterDto),
      ]);

      return {
        statusCode: 200,
        message: 'Activities retrieved successfully',
        data: activities,
        meta: {
          total,
          skip: skip || 0,
          take: take || 10,
          pages: Math.ceil(total / (take || 10)),
        },
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Get('user/:userId/upcoming')
  @ApiOperation({ summary: 'Get upcoming activities for a user' })
  @ApiResponse({ status: 200, description: 'List of upcoming activities' })
  async getUpcomingActivities(
    @Param('userId') userId: string,
    @Query('days') days: number = 7,
  ) {
    try {
      const activities = await this.activityService.getUpcomingActivities(userId, days);
      return {
        statusCode: 200,
        message: 'Upcoming activities retrieved',
        data: activities,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Get('user/:userId/summary')
  @ApiOperation({ summary: 'Get activity summary for a user dashboard' })
  @ApiResponse({ status: 200, description: 'Activity summary with metrics' })
  async getActivitySummary(@Param('userId') userId: string) {
    try {
      const summary = await this.activityService.getActivitySummary(userId);
      return {
        statusCode: 200,
        message: 'Activity summary retrieved',
        data: summary,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get activity details' })
  @ApiResponse({ status: 200, description: 'Activity details', type: ActivityResponseDto })
  @ApiResponse({ status: 404, description: 'Activity not found' })
  async findById(@Param('id') id: string) {
    try {
      const activity = await this.activityService.findById(id);
      return {
        statusCode: 200,
        message: 'Activity retrieved successfully',
        data: activity,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an activity' })
  @ApiResponse({ status: 200, description: 'Activity updated successfully' })
  @ApiResponse({ status: 404, description: 'Activity not found' })
  async update(
    @Param('id') id: string,
    @Body() updateActivityDto: UpdateActivityDto,
  ) {
    try {
      const activity = await this.activityService.update(id, updateActivityDto);
      return {
        statusCode: 200,
        message: 'Activity updated successfully',
        data: activity,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Mark activity as completed' })
  @ApiResponse({ status: 200, description: 'Activity marked as completed' })
  async complete(@Param('id') id: string) {
    try {
      const activity = await this.activityService.complete(id);
      return {
        statusCode: 200,
        message: 'Activity marked as completed',
        data: activity,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel an activity' })
  @ApiResponse({ status: 200, description: 'Activity cancelled' })
  async cancel(@Param('id') id: string) {
    try {
      const activity = await this.activityService.cancel(id);
      return {
        statusCode: 200,
        message: 'Activity cancelled successfully',
        data: activity,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an activity' })
  @ApiResponse({ status: 204, description: 'Activity deleted successfully' })
  @ApiResponse({ status: 404, description: 'Activity not found' })
  async delete(@Param('id') id: string) {
    try {
      await this.activityService.delete(id);
      return {
        statusCode: 204,
        message: 'Activity deleted successfully',
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }
}
