// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOpportunityDto, UpdateOpportunityDto, CreateActivityDto, UpdateActivityDto } from '../sales/dtos/sales.dto';
import { Prisma } from '@prisma/client';
const { Decimal } = Prisma;

@Injectable()
export class OpportunityService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all opportunities with filtering
   */
  async findAll(filters?: {
    stage?: string;
    customerId?: string;
    assignedTo?: string;
    skip?: number;
    take?: number;
  }) {
    const where: any = {};

    if (filters?.stage) {
      where.stage = filters.stage;
    }

    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }

    if (filters?.assignedTo) {
      where.assignedTo = filters.assignedTo;
    }

    const [opportunities, total] = await Promise.all([
      this.prisma.opportunity.findMany({
        where,
        skip: filters?.skip || 0,
        take: filters?.take || 50,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          activities: {
            take: 5,
            orderBy: { createdAt: 'desc' }
          }
        }
      }),
      this.prisma.opportunity.count({ where })
    ]);

    return { opportunities, total };
  }

  /**
   * Get opportunity by ID
   */
  async findById(id: string) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id },
      include: {
        customer: true,
        activities: {
          orderBy: { createdAt: 'desc' }
        },
        salesOrders: true
      }
    });

    if (!opportunity) {
      throw new NotFoundException('Opportunity not found');
    }

    return opportunity;
  }

  /**
   * Create new opportunity
   */
  async create(dto: CreateOpportunityDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId }
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return this.prisma.opportunity.create({
      data: {
        customerId: dto.customerId,
        title: dto.title,
        description: dto.description,
        expectedValue: new Decimal(dto.expectedValue),
        stage: dto.stage,
        probability: dto.probability || 0,
        expectedCloseDate: dto.expectedCloseDate ? new Date(dto.expectedCloseDate) : undefined,
        assignedTo: dto.assignedTo,
        status: 'open'
      },
      include: {
        customer: true
      }
    });
  }

  /**
   * Update opportunity
   */
  async update(id: string, dto: UpdateOpportunityDto) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id }
    });

    if (!opportunity) {
      throw new NotFoundException('Opportunity not found');
    }

    const updateData: any = { ...dto };

    if (dto.expectedValue !== undefined) {
      updateData.expectedValue = new Decimal(dto.expectedValue);
    }

    if (dto.expectedCloseDate) {
      updateData.expectedCloseDate = new Date(dto.expectedCloseDate);
    }

    // Auto-update status based on stage
    if (dto.stage) {
      if (dto.stage === 'closed-won') {
        updateData.status = 'won';
      } else if (dto.stage === 'closed-lost') {
        updateData.status = 'lost';
      }
    }

    return this.prisma.opportunity.update({
      where: { id },
      data: updateData,
      include: {
        customer: true,
        activities: true
      }
    });
  }

  /**
   * Delete opportunity
   */
  async delete(id: string) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            salesOrders: true
          }
        }
      }
    });

    if (!opportunity) {
      throw new NotFoundException('Opportunity not found');
    }

    if (opportunity._count.salesOrders > 0) {
      throw new BadRequestException('Cannot delete opportunity with associated sales orders');
    }

    return this.prisma.opportunity.delete({
      where: { id }
    });
  }

  /**
   * Move opportunity to next stage
   */
  async moveToNextStage(id: string) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id }
    });

    if (!opportunity) {
      throw new NotFoundException('Opportunity not found');
    }

    const stageFlow = ['lead', 'qualified', 'proposal', 'negotiation', 'closed-won'];
    const currentIndex = stageFlow.indexOf(opportunity.stage);

    if (currentIndex === -1 || currentIndex === stageFlow.length - 1) {
      throw new BadRequestException('Cannot move to next stage');
    }

    const nextStage = stageFlow[currentIndex + 1];

    return this.prisma.opportunity.update({
      where: { id },
      data: {
        stage: nextStage,
        status: nextStage === 'closed-won' ? 'won' : 'open'
      }
    });
  }

  /**
   * Get opportunities by stage
   */
  async getByStage(stage: string) {
    return this.prisma.opportunity.findMany({
      where: { stage },
      include: {
        customer: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { expectedCloseDate: 'asc' }
    });
  }

  /**
   * Get pipeline summary
   */
  async getPipelineSummary() {
    const opportunities = await this.prisma.opportunity.findMany({
      where: {
        status: 'open'
      }
    });

    const summary = {
      lead: { count: 0, value: new Decimal(0) },
      qualified: { count: 0, value: new Decimal(0) },
      proposal: { count: 0, value: new Decimal(0) },
      negotiation: { count: 0, value: new Decimal(0) },
      total: { count: opportunities.length, value: new Decimal(0) }
    };

    opportunities.forEach(opp => {
      if (summary[opp.stage]) {
        summary[opp.stage].count++;
        summary[opp.stage].value = summary[opp.stage].value.plus(opp.expectedValue);
      }
      summary.total.value = summary.total.value.plus(opp.expectedValue);
    });

    return summary;
  }

  /**
   * Get opportunities closing this month
   */
  async getClosingThisMonth() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    return this.prisma.opportunity.findMany({
      where: {
        expectedCloseDate: {
          gte: startOfMonth,
          lte: endOfMonth
        },
        status: 'open'
      },
      include: {
        customer: true
      },
      orderBy: { expectedCloseDate: 'asc' }
    });
  }
}

@Injectable()
export class ActivityService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all activities
   */
  async findAll(filters?: {
    customerId?: string;
    opportunityId?: string;
    type?: string;
    status?: string;
    assignedTo?: string;
    skip?: number;
    take?: number;
  }) {
    const where: any = {};

    if (filters?.customerId) where.customerId = filters.customerId;
    if (filters?.opportunityId) where.opportunityId = filters.opportunityId;
    if (filters?.type) where.type = filters.type;
    if (filters?.status) where.status = filters.status;
    if (filters?.assignedTo) where.assignedTo = filters.assignedTo;

    const [activities, total] = await Promise.all([
      this.prisma.activity.findMany({
        where,
        skip: filters?.skip || 0,
        take: filters?.take || 50,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: {
              id: true,
              name: true
            }
          },
          opportunity: {
            select: {
              id: true,
              title: true
            }
          }
        }
      }),
      this.prisma.activity.count({ where })
    ]);

    return { activities, total };
  }

  /**
   * Get activity by ID
   */
  async findById(id: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
      include: {
        customer: true,
        opportunity: true
      }
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    return activity;
  }

  /**
   * Create new activity
   */
  async create(dto: CreateActivityDto) {
    // Validate customer or opportunity exists
    if (dto.customerId) {
      const customer = await this.prisma.customer.findUnique({
        where: { id: dto.customerId }
      });
      if (!customer) {
        throw new NotFoundException('Customer not found');
      }
    }

    if (dto.opportunityId) {
      const opportunity = await this.prisma.opportunity.findUnique({
        where: { id: dto.opportunityId }
      });
      if (!opportunity) {
        throw new NotFoundException('Opportunity not found');
      }
    }

    return this.prisma.activity.create({
      data: {
        customerId: dto.customerId,
        opportunityId: dto.opportunityId,
        type: dto.type,
        subject: dto.subject,
        description: dto.description,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        status: dto.status || 'pending',
        assignedTo: dto.assignedTo
      },
      include: {
        customer: true,
        opportunity: true
      }
    });
  }

  /**
   * Update activity
   */
  async update(id: string, dto: UpdateActivityDto) {
    const activity = await this.prisma.activity.findUnique({
      where: { id }
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    const updateData: any = { ...dto };

    if (dto.completedAt) {
      updateData.completedAt = new Date(dto.completedAt);
    }

    return this.prisma.activity.update({
      where: { id },
      data: updateData,
      include: {
        customer: true,
        opportunity: true
      }
    });
  }

  /**
   * Delete activity
   */
  async delete(id: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id }
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    return this.prisma.activity.delete({
      where: { id }
    });
  }

  /**
   * Mark activity as completed
   */
  async markCompleted(id: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id }
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    return this.prisma.activity.update({
      where: { id },
      data: {
        status: 'completed',
        completedAt: new Date()
      }
    });
  }

  /**
   * Get upcoming activities
   */
  async getUpcoming(assignedTo?: string) {
    const where: any = {
      status: 'pending',
      dueDate: {
        gte: new Date()
      }
    };

    if (assignedTo) {
      where.assignedTo = assignedTo;
    }

    return this.prisma.activity.findMany({
      where,
      orderBy: { dueDate: 'asc' },
      include: {
        customer: true,
        opportunity: true
      }
    });
  }

  /**
   * Get overdue activities
   */
  async getOverdue(assignedTo?: string) {
    const where: any = {
      status: 'pending',
      dueDate: {
        lt: new Date()
      }
    };

    if (assignedTo) {
      where.assignedTo = assignedTo;
    }

    return this.prisma.activity.findMany({
      where,
      orderBy: { dueDate: 'asc' },
      include: {
        customer: true,
        opportunity: true
      }
    });
  }
}
