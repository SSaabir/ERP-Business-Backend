import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePOSSessionDto } from './dto/create-pos-session.dto';
import { CreatePOSTransactionDto } from './dto/create-pos-transaction.dto';

@Injectable()
export class POSService {
  constructor(private prisma: PrismaService) {}

  async createSession(createSessionDto: CreatePOSSessionDto) {
    return this.prisma.pOSSession.create({
      data: {
        sessionNumber: createSessionDto.sessionNumber,
        openingBalance: createSessionDto.openingBalance,
        userId: createSessionDto.userId!,
        startTime: new Date(),
      },
    });
  }

  async getActiveSessions() {
    return this.prisma.pOSSession.findMany({
      where: { status: 'open' },
      include: {
        transactions: true,
      },
      orderBy: {
        startTime: 'desc',
      },
    });
  }

  async getSession(id: string) {
    return this.prisma.pOSSession.findUnique({
      where: { id },
      include: {
        transactions: {
          include: {
            session: true,
          },
        },
      },
    });
  }

  async closeSession(id: string, closingBalance: number) {
    return this.prisma.pOSSession.update({
      where: { id },
      data: {
        status: 'closed',
        endTime: new Date(),
        closingBalance,
      },
    });
  }

  async createTransaction(createTransactionDto: CreatePOSTransactionDto) {
    const { items, ...transactionData } = createTransactionDto;
    return this.prisma.pOSTransaction.create({
      data: {
        ...transactionData,
        items: {
          create: items,
        },
      },
      include: {
        session: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });
  }

  async getSessionTransactions(sessionId: string) {
    return this.prisma.pOSTransaction.findMany({
      where: { sessionId },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}

