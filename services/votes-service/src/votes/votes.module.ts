import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Vote, VoteSchema } from './schemas/vote.schema';
import { PollSnapshot, PollSnapshotSchema } from './schemas/poll-snapshot.schema';
import { VotesService } from './votes.service';
import { VotesController } from './votes.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Vote.name, schema: VoteSchema },
      { name: PollSnapshot.name, schema: PollSnapshotSchema },
    ]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [VotesController],
  providers: [VotesService, JwtAuthGuard, RolesGuard],
})
export class VotesModule {}
