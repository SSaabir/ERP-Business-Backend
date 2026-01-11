// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateActivityDto,
  UpdateActivityDto,
  ActivityFilterDto,
} from './dtos/activity.dto';

@Injectable()
export class ActivityService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new activity
   */
  async create(createDto: CreateActivityDto, userId: string) {
    // Validate that at least one parent entity is specified
    if (!createDto.opportunityId && !createDto.customerId && !createDto.leadId) {
      throw new BadRequestException(
        'Activity must be linked to an Opportunity, Customer, or Lead',
      );
    }

    const activity = await this.prisma.activity.create({
      data: {
        opportunityId: createDto.opportunityId,
        customerId: createDto.customerId,
        leadId: createDto.leadId,
        type: createDto.type,
        subject: createDto.subject,
        description: createDto.description,
        scheduledDate: createDto.scheduledDate ? new Date(createDto.scheduledDate) : null,
        dueDate: createDto.dueDate ? new Date(createDto.dueDate) : null,
        duration: createDto.duration,
        assignedTo: createDto.assignedTo,
        createdBy: userId,
        status: 'planned',
        location: createDto.location,
        participants: createDto.participants || [],
        notes: createDto.notes,
        attachments: createDto.attachments || [],
      },
      include: {
        opportunity: { select: { id: true, name: true } },
        customer: { select: { id: true, firstName: true, lastName: true } },
        lead: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return activity;
  }

  /**
   * Get activities with filtering
   */
  async findAll(filters: ActivityFilterDto) {
    const where = {};

    if (filters.opportunityId) where['opportunityId'] = filters.opportunityId;
    if (filters.customerId) where['customerId'] = filters.customerId;
    if (filters.leadId) where['leadId'] = filters.leadId;
    if (filters.type) where['type'] = filters.type;
    if (filters.assignedTo) where['assignedTo'] = filters.assignedTo;
    if (filters.status) where['status'] = filters.status;

    // Date range filtering
    if (filters.dateFrom || filters.dateTo) {
      where['createdAt'] = {};
      if (filters.dateFrom) where['createdAt']['gte'] = new Date(filters.dateFrom);
      if (filters.dateTo) where['createdAt']['lte'] = new Date(filters.dateTo);
    }

    const activities = await this.prisma.activity.findMany({
      where,
      include: {
        opportunity: { select: { id: true, name: true } },
        customer: { select: { id: true, firstName: true, lastName: true } },
        lead: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: filters.sortBy ? { [filters.sortBy]: 'desc' } : { createdAt: 'desc' },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });

    const total = await this.prisma.activity.count({ where });

    return {
      data: activities,
      total,
      page: Math.floor((filters.skip || 0) / (filters.take || 50)) + 1,
    };
  }

  /**
   * Get activity by ID
   */
  async findById(id: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
      include: {
        opportunity: true,
        customer: true,
        lead: true,
      },
    });

    if (!activity) {
      throw new NotFoundException(`Activity ${id} not found`);
    }

    return activity;
  }

  /**
   * Update activity
   */
  async update(id: string, updateDto: UpdateActivityDto) {
    await this.findById(id); // Verify exists

    const activity = await this.prisma.activity.update({
      where: { id },
      data: {
        ...updateDto,
        scheduledDate: updateDto.scheduledDate ? new Date(updateDto.scheduledDate) : undefined,
        completionDate: updateDto.completionDate
          ? new Date(updateDto.completionDate)
          : undefined,
        dueDate: updateDto.dueDate ? new Date(updateDto.dueDate) : undefined,
      },
      include: {
        opportunity: { select: { id: true, name: true } },
        customer: { select: { id: true, firstName: true, lastName: true } },
        lead: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return activity;
  }

  /**
   * Complete an activity
   */
  async complete(id: string) {
    await this.findById(id);

    return this.prisma.activity.update({
      where: { id },
      data: {
        status: 'completed',
        completionDate: new Date(),
      },
      include: {
        opportunity: { select: { id: true, name: true } },
        customer: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Cancel an activity
   */
  async cancel(id: string) {
    await this.findById(id);

    return this.prisma.activity.update({
      where: { id },
      data: { status: 'cancelled' },
    });
  }

  /**
   * Delete activity
   */
  async delete(id: string) {
    await this.findById(id);

    return this.prisma.activity.delete({
      where: { id },
    });
  }

  /**
   * Get upcoming activities for a user
   */
  async getUpcomingActivities(userId: string, days: number = 7) {
    const fromDate = new Date();
    const toDate = new Date();
    toDate.setDate(toDate.getDate() + days);

    return this.prisma.activity.findMany({
      where: {
        assignedTo: userId,
        status: { in: ['planned', 'in_progress'] },
        dueDate: {
          gte: fromDate,
          lte: toDate,
        },
      },
      include: {
        opportunity: { select: { id: true, name: true } },
        customer: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  /**
   * Count activities with filters
   */
  async countAll(filters: any) {
    const where: any = {};

    if (filters.opportunityId) where.opportunityId = filters.opportunityId;
    if (filters.customerId) where.customerId = filters.customerId;
    if (filters.leadId) where.leadId = filters.leadId;
    if (filters.type) where.type = filters.type;
    if (filters.assignedTo) where.assignedTo = filters.assignedTo;
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      where.OR = [
        { subject: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.dateFrom || filters.dateTo) {
      where.createdAt = {};
      if (filters.dateFrom) where.createdAt.gte = new Date(filters.dateFrom);
      if (filters.dateTo) where.createdAt.lte = new Date(filters.dateTo);
    }

    return await this.prisma.activity.count({ where });
  }

  /**
   * Get activity summary for dashboard
   */
  async getActivitySummary(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [today_count, overdue_count, completed_today] = await Promise.all([
      this.prisma.activity.count({
        where: {
          assignedTo: userId,
          status: { in: ['planned', 'in_progress'] },
          dueDate: { gte: today, lt: tomorrow },
        },
      }),
      this.prisma.activity.count({
        where: {
          assignedTo: userId,
          status: { in: ['planned', 'in_progress'] },
          dueDate: { lt: today },
        },
      }),
      this.prisma.activity.count({
        where: {
          assignedTo: userId,
          status: 'completed',
          completionDate: { gte: today, lt: tomorrow },
        },
      }),
    ]);

    return {
      todayActivities: today_count,
      overdueActivities: overdue_count,
      completedToday: completed_today,
    };
  }
}
