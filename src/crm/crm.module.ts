import { Module } from '@nestjs/common';
import { CRMController } from './crm.controller';
import { CRMService } from './crm.service';
import { OpportunityController } from './opportunities/opportunity.controller';
import { OpportunityService } from './opportunities/opportunity.service';
import { ActivityController } from './activities/activity.controller';
import { ActivityService } from './activities/activity.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [CRMController, OpportunityController, ActivityController],
  providers: [CRMService, OpportunityService, ActivityService],
  exports: [CRMService, OpportunityService, ActivityService],
})
export class CRMModule {}

