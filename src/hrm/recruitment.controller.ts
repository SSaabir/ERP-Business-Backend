// @ts-nocheck
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { HRMService, RecruitmentService } from './hrm.service';

@ApiTags('HRM - Recruitment')
@Controller('api/hrm/recruitment')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RecruitmentController {
  constructor(private recruitmentService: RecruitmentService) {}

  @Post('positions')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Job position created' })
  async createPosition(@Body() data: any) {
    return await this.recruitmentService.createJobPosition(data);
  }

  @Post('applicants')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Applicant added' })
  async createApplicant(@Body() data: any) {
    return await this.recruitmentService.createApplicant(data);
  }

  @Get('applicants')
  @ApiResponse({ status: 200, description: 'Applicants list' })
  async findApplicants(
    @Query('positionId') positionId?: string,
    @Query('status') status?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const filters = {
      positionId,
      status,
      skip: skip ? parseInt(skip) : 0,
      take: take ? parseInt(take) : 50,
    };
    return await this.recruitmentService.getApplicantsByPosition(filters.positionId);
  }

  @Patch('applicants/:id/status')
  @ApiResponse({ status: 200, description: 'Status updated' })
  async updateApplicantStatus(
    @Param('id') id: string,
    @Body() data: any,
  ) {
    return await this.recruitmentService.updateApplicantStatus(id, data.status);
  }

  @Post('applicants/:id/interviews')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: 201, description: 'Interview scheduled' })
  async scheduleInterview(
    @Param('id') id: string,
    @Body() data: any,
  ) {
    return await this.recruitmentService.scheduleInterview(id, data);
  }

  @Post('interviews/:id/feedback')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 200, description: 'Feedback recorded' })
  async recordInterviewFeedback(
    @Param('id') id: string,
    @Body() data: any,
  ) {
    return await this.recruitmentService.recordInterviewFeedback(id, data);
  }
}
