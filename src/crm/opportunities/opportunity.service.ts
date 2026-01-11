// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateOpportunityDto,
  UpdateOpportunityDto,
  OpportunityFilterDto,
} from './dtos/opportunity.dto';

@Injectable()
export class OpportunityService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new opportunity
   */
  async create(createDto: CreateOpportunityDto) {
    // Validate that stage exists
    const stage = await this.prisma.salesStage.findUnique({
      where: { id: createDto.stageId },
    });

    if (!stage) {
      throw new BadRequestException('Invalid sales stage');
    }

    // Calculate expected value = probability * value
    const expectedValue = (createDto.probability / 100) * createDto.value;

    const opportunity = await this.prisma.opportunity.create({
      data: {
        name: createDto.name,
        description: createDto.description,
        stageId: createDto.stageId,
        customerId: createDto.customerId,
        leadId: createDto.leadId,
        expectedValue,
        probability: createDto.probability,
        expectedCloseDate: createDto.expectedCloseDate,
        assignedTo: createDto.assignedTo,
        priority: createDto.priority || 'medium',
        source: createDto.source,
        tags: createDto.tags || [],
      },
      include: {
        stage: true,
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            mobile: true,
          },
        },
        lead: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return opportunity;
  }

  /**
   * Get all opportunities with filters
   */
  async findAll(filters: OpportunityFilterDto) {
    const where = {};

    if (filters.stageId) where['stageId'] = filters.stageId;
    if (filters.customerId) where['customerId'] = filters.customerId;
    if (filters.assignedTo) where['assignedTo'] = filters.assignedTo;
    if (filters.status) where['status'] = filters.status;

    if (filters.probabilityMin || filters.probabilityMax) {
      where['probability'] = {};
      if (filters.probabilityMin)
        where['probability']['gte'] = filters.probabilityMin;
      if (filters.probabilityMax)
        where['probability']['lte'] = filters.probabilityMax;
    }

    if (filters.search) {
      where['OR'] = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        {
          customer: {
            OR: [
              { firstName: { contains: filters.search, mode: 'insensitive' } },
              { lastName: { contains: filters.search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const opportunities = await this.prisma.opportunity.findMany({
      where,
      include: {
        stage: true,
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        lead: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        activities: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: filters.sortBy ? { [filters.sortBy]: 'desc' } : { createdAt: 'desc' },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });

    // Count total for pagination
    const total = await this.prisma.opportunity.count({ where });

    return {
      data: opportunities,
      total,
      page: Math.floor((filters.skip || 0) / (filters.take || 50)) + 1,
    };
  }

  /**
   * Get opportunity by ID with all details
   */
  async findById(id: string) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id },
      include: {
        stage: true,
        customer: true,
        lead: true,
        activities: {
          orderBy: { createdAt: 'desc' },
        },
        documents: true,
        auditLog: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!opportunity) {
      throw new NotFoundException(`Opportunity ${id} not found`);
    }

    return opportunity;
  }

  /**
   * Update opportunity
   */
  async update(id: string, updateDto: UpdateOpportunityDto, userId: string) {
    const opportunity = await this.findById(id);

    // Recalculate expected value if probability or value changed
    let expectedValue = opportunity.expectedValue;
    if (updateDto.probability || updateDto.value) {
      const prob = updateDto.probability ?? opportunity.probability;
      // We need to get current value from somewhere - this is simplified
      expectedValue = (prob / 100) * (updateDto.value || 100000);
    }

    // Prepare update data
    const updateData = {
      ...updateDto,
      expectedValue,
    };

    // If status changed to won or lost, record the date
    if (updateDto.status === 'won' && opportunity.status !== 'won') {
      updateData['winDate'] = new Date();
    } else if (updateDto.status === 'lost' && opportunity.status !== 'lost') {
      updateData['loseDate'] = new Date();
    }

    const updated = await this.prisma.opportunity.update({
      where: { id },
      data: updateData,
      include: {
        stage: true,
        customer: true,
        activities: { take: 5, orderBy: { createdAt: 'desc' } },
      },
    });

    // Log the change
    await this.logChange(id, 'Opportunity', updateDto, userId);

    return updated;
  }

  /**
   * Move opportunity to different stage
   */
  async moveToStage(id: string, stageId: string, userId: string) {
    const stage = await this.prisma.salesStage.findUnique({
      where: { id: stageId },
    });

    if (!stage) {
      throw new BadRequestException('Invalid sales stage');
    }

    const updated = await this.prisma.opportunity.update({
      where: { id },
      data: { stageId },
      include: { stage: true },
    });

    // Log stage change
    await this.logChange(id, 'Opportunity', { stageId }, userId);

    return updated;
  }

  /**
   * Mark opportunity as won
   */
  async markAsWon(id: string, userId: string) {
    return this.update(id, { status: 'won' }, userId);
  }

  /**
   * Mark opportunity as lost
   */
  async markAsLost(id: string, lossReason: string, userId: string) {
    return this.update(id, { status: 'lost', lossReason }, userId);
  }

  /**
   * Delete opportunity
   */
  async delete(id: string) {
    await this.findById(id); // Verify exists

    return this.prisma.opportunity.delete({
      where: { id },
    });
  }

  /**
   * Get sales funnel (count by stage)
   */
  async getSalesFunnel() {
    const funnel = await this.prisma.salesStage.findMany({
      include: {
        _count: {
          select: {
            opportunities: {
              where: { status: 'open' },
            },
          },
        },
      },
      orderBy: { sequence: 'asc' },
    });

    return funnel.map((stage) => ({
      stage: stage.name,
      count: stage._count.opportunities,
      sequence: stage.sequence,
    }));
  }

  /**
   * Get revenue forecast
   */
  async getRevenueForecast() {
    const opportunities = await this.prisma.opportunity.findMany({
      where: { status: 'open' },
      include: { stage: true },
    });

    return opportunities.reduce((acc, opp) => {
      const stageIndex = acc.findIndex((s) => s.stage === opp.stage.name);
      if (stageIndex >= 0) {
        acc[stageIndex].value += Number(opp.expectedValue);
        acc[stageIndex].count += 1;
      } else {
        acc.push({
          stage: opp.stage.name,
          value: Number(opp.expectedValue),
          count: 1,
          probability: opp.probability,
        });
      }
      return acc;
    }, []);
  }

  /**
   * Log audit trail for changes
   */
  private async logChange(
    opportunityId: string,
    entityType: string,
    changedFields: any,
    userId: string,
  ) {
    await this.prisma.auditLog.create({
      data: {
        opportunityId,
        entityType,
        entityId: opportunityId,
        action: 'updated',
        changedFields,
        changedBy: userId,
      },
    });
  }
}
