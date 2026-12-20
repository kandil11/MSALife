import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Tournament, TournamentSchema } from './schema';
import { TournamentService } from './tournaments.service';
import { TournamentController } from './tournaments.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [MongooseModule.forFeature([{ name: Tournament.name, schema: TournamentSchema }]), JwtModule.register({})],
  controllers: [TournamentController],
  providers: [TournamentService, JwtAuthGuard, RolesGuard],
})
export class TournamentModule {}
