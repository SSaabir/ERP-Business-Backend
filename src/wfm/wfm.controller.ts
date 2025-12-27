import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { WFMService } from './wfm.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('wfm')
@Controller('wfm')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WFMController {
  constructor(private readonly wfmService: WFMService) {}

  @Get('attendance')
  @ApiOperation({ summary: 'Get attendance records' })
  getAttendance() {
    return this.wfmService.getAttendance();
  }

  @Get('payroll')
  @ApiOperation({ summary: 'Get payroll records' })
  getPayroll() {
    return this.wfmService.getPayroll();
  }
}

