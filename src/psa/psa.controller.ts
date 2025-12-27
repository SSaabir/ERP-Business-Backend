import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PSAService } from './psa.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('psa')
@Controller('psa')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PSAController {
  constructor(private readonly psaService: PSAService) {}

  @Get('projects')
  @ApiOperation({ summary: 'Get all projects' })
  getProjects() {
    return this.psaService.getProjects();
  }
}

