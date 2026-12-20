import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Team, TeamSchema } from './schema';
import { TeamService } from './teams.service';
import { TeamController } from './teams.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [MongooseModule.forFeature([{ name: Team.name, schema: TeamSchema }]), JwtModule.register({})],
  controllers: [TeamController],
  providers: [TeamService, JwtAuthGuard, RolesGuard],
})
export class TeamModule {}
