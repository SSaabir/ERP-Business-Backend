// @ts-nocheck
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BOMService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return await this.prisma.bOM.create({
      data: {
        ...data,
        lines: { createMany: { data: data.lines || [] } },
      },
      include: { product: true, lines: { include: { product: true } } },
    });
  }

  async findAll(filters: any = {}) {
    const where: any = {};
    if (filters.productId) where.productId = filters.productId;
    if (filters.active !== undefined) where.active = filters.active;

    const boms = await this.prisma.bOM.findMany({
      where,
      include: { product: true, lines: { include: { product: true } } },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });
    return boms;
  }

  async findById(id: string) {
    const bom = await this.prisma.bOM.findUnique({
      where: { id },
      include: { product: true, lines: { include: { product: true } } },
    });
    if (!bom) throw new NotFoundException(`BOM ${id} not found`);
    return bom;
  }

  async createRevision(bomId: string, data: any) {
    const revision = await this.prisma.bOMRevision.create({
      data: { bomId, ...data },
    });
    return revision;
  }
}

@Injectable()
export class RoutingService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return await this.prisma.routing.create({
      data: {
        ...data,
        lines: { createMany: { data: data.lines || [] } },
      },
      include: { product: true, lines: { include: { workCenter: true } } },
    });
  }

  async findAll(filters: any = {}) {
    const where: any = {};
    if (filters.productId) where.productId = filters.productId;

    const routings = await this.prisma.routing.findMany({
      where,
      include: { product: true, lines: { include: { workCenter: true } } },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });
    return routings;
  }
}

@Injectable()
export class WorkOrderService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const orderNumber = `WO-${Date.now()}`;

    return await this.prisma.mfgWorkOrder.create({
      data: {
        ...data,
        orderNumber,
        operations: { createMany: { data: data.operations || [] } },
      },
      include: { bom: true, operations: { include: { workCenter: true } } },
    });
  }

  async findAll(filters: any = {}) {
    const where: any = {};
    if (filters.state) where.state = filters.state;

    const workOrders = await this.prisma.mfgWorkOrder.findMany({
      where,
      include: { bom: true, operations: { include: { workCenter: true } } },
      skip: filters.skip || 0,
      take: filters.take || 50,
      orderBy: { createdAt: 'desc' },
    });
    return workOrders;
  }

  async startOperation(operationId: string) {
    return await this.prisma.mfgWorkOrderOp.update({
      where: { id: operationId },
      data: { status: 'in_progress', actualStart: new Date() },
    });
  }

  async completeOperation(operationId: string) {
    return await this.prisma.mfgWorkOrderOp.update({
      where: { id: operationId },
      data: { status: 'done', actualEnd: new Date() },
    });
  }

  async completeWorkOrder(workOrderId: string) {
    return await this.prisma.mfgWorkOrder.update({
      where: { id: workOrderId },
      data: { state: 'finished', actualEnd: new Date() },
    });
  }
}

@Injectable()
export class QualityControlService {
  constructor(private prisma: PrismaService) {}

  async createTemplate(data: any) {
    return await this.prisma.qualityCheckTemplate.create({
      data: {
        ...data,
        points: { createMany: { data: data.points || [] } },
      },
      include: { points: true },
    });
  }

  async createCheck(workOrderId: string, templateId: string) {
    return await this.prisma.qualityCheck.create({
      data: {
        workOrderId,
        templateId,
        lineResults: {
          createMany: {
            data: (await this.prisma.qualityCheckPoint.findMany({ where: { templateId } }))
              .map((point) => ({ checkPointId: point.id, result: 'pending' })),
          },
        },
      },
      include: { lineResults: { include: { checkPoint: true } } },
    });
  }

  async recordResult(resultId: string, data: any) {
    return await this.prisma.inspectionLineResult.update({
      where: { id: resultId },
      data,
    });
  }

  async closeCheck(checkId: string) {
    const check = await this.prisma.qualityCheck.findUnique({
      where: { id: checkId },
      include: { lineResults: true },
    });

    const allPass = check.lineResults.every((r) => r.result === 'pass');
    const status = allPass ? 'passed' : 'failed';

    return await this.prisma.qualityCheck.update({
      where: { id: checkId },
      data: { status },
    });
  }
}

// Keep original manufacturing service for backward compatibility
@Injectable()
export class ManufacturingService {
  constructor(private prisma: PrismaService) {}

  // BOM methods
  async createBOM(data: any) {
    return await this.prisma.bOM.create({
      data: {
        ...data,
        lines: { createMany: { data: data.lines || [] } },
      },
      include: { product: true, lines: { include: { product: true } } },
    });
  }

  async findAllBOMs(filters: any = {}) {
    const where: any = {};
    if (filters.productId) where.productId = filters.productId;
    if (filters.active !== undefined) where.active = filters.active;

    return await this.prisma.bOM.findMany({
      where,
      include: { product: true, lines: { include: { product: true } } },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });
  }

  async getBOMById(id: string) {
    const bom = await this.prisma.bOM.findUnique({
      where: { id },
      include: { product: true, lines: { include: { product: true } } },
    });
    if (!bom) throw new NotFoundException(`BOM ${id} not found`);
    return bom;
  }

  async createBOMRevision(bomId: string) {
    const bom = await this.getBOMById(bomId);
    return await this.prisma.bOMRevision.create({
      data: { bomId, version: String(Date.now()), effectiveDate: new Date() },
    });
  }

  // Routing methods
  async createRouting(data: any) {
    return await this.prisma.routing.create({
      data: {
        ...data,
        lines: { createMany: { data: data.lines || [] } },
      },
      include: { product: true, lines: { include: { workCenter: true } } },
    });
  }

  async findAllRoutings(filters: any = {}) {
    const where: any = {};
    if (filters.productId) where.productId = filters.productId;

    return await this.prisma.routing.findMany({
      where,
      include: { product: true, lines: { include: { workCenter: true } } },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });
  }

  async getRoutingById(id: string) {
    const routing = await this.prisma.routing.findUnique({
      where: { id },
      include: { product: true, lines: { include: { workCenter: true } } },
    });
    if (!routing) throw new NotFoundException(`Routing ${id} not found`);
    return routing;
  }

  // Work Order methods
  async createWorkOrder(data: any) {
    const orderNumber = `WO-${Date.now()}`;

    return await this.prisma.mfgWorkOrder.create({
      data: {
        ...data,
        orderNumber,
        operations: { createMany: { data: data.operations || [] } },
      },
      include: { bom: true, operations: { include: { workCenter: true } } },
    });
  }

  async findAllWorkOrders(filters: any = {}) {
    const where: any = {};
    if (filters.state) where.state = filters.state;

    return await this.prisma.mfgWorkOrder.findMany({
      where,
      include: { bom: true, operations: { include: { workCenter: true } } },
      skip: filters.skip || 0,
      take: filters.take || 50,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getWorkOrderById(id: string) {
    const workOrder = await this.prisma.mfgWorkOrder.findUnique({
      where: { id },
      include: { bom: true, operations: { include: { workCenter: true } } },
    });
    if (!workOrder) throw new NotFoundException(`Work Order ${id} not found`);
    return workOrder;
  }

  async startWorkOrderOperation(opId: string) {
    return await this.prisma.mfgWorkOrderOp.update({
      where: { id: opId },
      data: { status: 'in_progress', actualStart: new Date() },
    });
  }

  async completeWorkOrderOperation(opId: string, data: any) {
    return await this.prisma.mfgWorkOrderOp.update({
      where: { id: opId },
      data: { status: 'done', actualEnd: new Date(), ...data },
    });
  }

  async completeWorkOrder(id: string) {
    return await this.prisma.mfgWorkOrder.update({
      where: { id },
      data: { state: 'finished', actualEnd: new Date() },
    });
  }

  // Quality Control methods
  async createQCTemplate(data: any) {
    return await this.prisma.qualityCheckTemplate.create({
      data: {
        ...data,
        lines: { createMany: { data: data.lines || [] } },
      },
      include: { lines: true },
    });
  }

  async findAllQCTemplates(filters: any = {}) {
    return await this.prisma.qualityCheckTemplate.findMany({
      include: { lines: true },
      skip: filters.skip || 0,
      take: filters.take || 50,
    });
  }

  async createQCCheck(data: any) {
    return await this.prisma.qualityCheck.create({
      data,
      include: { template: { include: { lines: true } }, workOrder: true },
    });
  }

  async getQCCheckById(id: string) {
    const check = await this.prisma.qualityCheck.findUnique({
      where: { id },
      include: { template: { include: { lines: true } }, lineResults: true, workOrder: true },
    });
    if (!check) throw new NotFoundException(`Quality Check ${id} not found`);
    return check;
  }

  async recordQCResult(checkId: string, data: any) {
    return await this.prisma.inspectionLineResult.create({
      data: {
        qualityCheckId: checkId,
        ...data,
      },
    });
  }

  async closeQCCheck(checkId: string) {
    const check = await this.getQCCheckById(checkId);
    if (!check) throw new NotFoundException(`Quality Check ${checkId} not found`);
    
    const allPass = check.lineResults.every((r) => r.result === 'pass');
    return await this.prisma.qualityCheck.update({
      where: { id: checkId },
      data: { status: 'complete', result: allPass ? 'pass' : 'fail' },
    });
  }

  // Original methods
  async getProductionOrders() {
    return this.prisma.productionOrder.findMany({
      include: {
        product: true,
        workOrders: true,
      },
      orderBy: {
        startDate: 'desc',
      },
    });
  }

  async getBOMs() {
    return this.prisma.billOfMaterials.findMany({
      include: {
        product: true,
        components: {
          include: {
            component: true,
          },
        },
      },
    });
  }
}


