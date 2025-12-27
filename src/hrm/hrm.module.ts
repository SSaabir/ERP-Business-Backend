import { Module } from '@nestjs/common';
import { HRMController } from './hrm.controller';
import { HRMService } from './hrm.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [HRMController],
  providers: [HRMService],
  exports: [HRMService],
})
export class HRMModule {}

