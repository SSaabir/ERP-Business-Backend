import { Module } from '@nestjs/common';
import { WFMController } from './wfm.controller';
import { WFMService } from './wfm.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [WFMController],
  providers: [WFMService],
  exports: [WFMService],
})
export class WFMModule {}

