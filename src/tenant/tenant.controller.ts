import { Controller, Get, Put, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateTenantDto } from './dto/update-tenant.dto';

@ApiTags('tenant')
@Controller('tenant')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TenantController {
  constructor(private prisma: PrismaService) {}

  @Get('settings')
  @ApiOperation({ summary: 'Get tenant settings' })
  async getSettings(@Request() req) {
    const tenantId = req.user.tenantId;
    return this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update tenant settings' })
  @ApiBody({ type: UpdateTenantDto })
  async updateSettings(@Request() req, @Body() data: UpdateTenantDto) {
    const tenantId = req.user.tenantId;
    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        ...data,
      },
    });
  }
}
