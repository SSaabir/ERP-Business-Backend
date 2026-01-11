// @ts-nocheck
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { HRMService } from './hrm.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('hrm')
@Controller('hrm')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class HRMController {
  constructor(private readonly hrmService: HRMService) {}

  @Get('employees')
  @ApiOperation({ summary: 'Get all employee records' })
  getEmployeeRecords() {
    return this.hrmService.getEmployeeRecords();
  }
}

