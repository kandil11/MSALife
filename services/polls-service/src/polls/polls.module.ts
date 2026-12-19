import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Poll, PollSchema } from './schemas/poll.schema';
import { PollsService } from './polls.service';
import { PollsController } from './polls.controller';
import { EventsIntegrationService } from './events-integration.service';
import { VotesSyncService } from './votes-sync.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Poll.name, schema: PollSchema }]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [PollsController],
  providers: [PollsService, EventsIntegrationService, VotesSyncService, JwtAuthGuard, RolesGuard],
})
export class PollsModule {}
