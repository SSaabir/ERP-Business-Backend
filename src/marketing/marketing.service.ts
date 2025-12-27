import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MarketingService {
  constructor(private prisma: PrismaService) {}

  async getCampaigns() {
    return this.prisma.marketingCampaign.findMany({
      include: {
        emails: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getTemplates() {
    return this.prisma.emailTemplate.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}

