import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { MatchScore, MatchScoreSchema } from './schema';
import { MatchScoreService } from './match-scores.service';
import { MatchScoreController } from './match-scores.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ScoreGateway } from './score.gateway';

@Module({
  imports: [MongooseModule.forFeature([{ name: MatchScore.name, schema: MatchScoreSchema }]), JwtModule.register({})],
  controllers: [MatchScoreController],
  providers: [MatchScoreService, JwtAuthGuard, RolesGuard, ScoreGateway],
})
export class MatchScoreModule {}
