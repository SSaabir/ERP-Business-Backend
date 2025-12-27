import { Module } from '@nestjs/common';
import { PSAController } from './psa.controller';
import { PSAService } from './psa.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [PSAController],
  providers: [PSAService],
  exports: [PSAService],
})
export class PSAModule {}

