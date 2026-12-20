import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MatchScore } from './schema';
import { CreateDto, UpdateDto, FilterDto } from './dto';
import { getRemote } from '../common/remote';
import { ScoreGateway } from './score.gateway';

@Injectable()
export class MatchScoreService {
  constructor(@InjectModel(MatchScore.name) private readonly model: Model<MatchScore>, private readonly gateway: ScoreGateway) {}
  list(filter: FilterDto) {
    return this.model.find({ ...filter, archived: false }).sort({createdAt:-1}).lean().exec();
  }
  async get(id: string) {
    const record = await this.model.findOne({ _id:id, archived:false }).lean().exec();
    if (!record) throw new NotFoundException('Record not found');
    return record;
  }
  private async change(id: string, changes: object, ownership: object = {}) {
    const record = await this.model.findOneAndUpdate({ _id:id, archived:false, ...ownership }, { $set:changes }, {new:true,runValidators:true}).lean().exec();
    if (!record) throw new NotFoundException('Record not found or unavailable');
    return record;
  }
  async create(dto: CreateDto, user: any) {
    const tournamentId = dto.tournamentId.toLowerCase();
    const homeTeamId = dto.homeTeamId.toLowerCase(), awayTeamId = dto.awayTeamId.toLowerCase();
    if (homeTeamId === awayTeamId) throw new BadRequestException('Choose two different teams');
    const [t, home, away] = await Promise.all([
      getRemote<{name:string;sport:string;status:string}>('tournaments/' + tournamentId),
      getRemote<{name:string;tournamentId:string}>('teams/' + homeTeamId),
      getRemote<{name:string;tournamentId:string}>('teams/' + awayTeamId)
    ]);
    if (t.status === 'finished' || home.tournamentId !== tournamentId || away.tournamentId !== tournamentId)
      throw new BadRequestException('Both teams must belong to an unfinished tournament');
    const created = await this.model.create({ tournamentId, homeTeamId, awayTeamId, tournamentName: t.name, sport: t.sport,
      homeTeamName: home.name, awayTeamName: away.name, kickoff: dto.kickoff, updatedByUserId: user.sub });
    this.gateway.publish(created.toObject());
    return created;
  }
  async update(id: string, dto: UpdateDto, user: any) {
    if (![dto.homeScore, dto.awayScore].every(score => Number.isInteger(score) && score >= 0 && score <= 999)) {
      throw new BadRequestException('Scores must be integers from 0 to 999');
    }
    const current = await this.get(id);
    if (current.revision !== dto.revision) throw new ConflictException('Score changed; reload current match');
    if (current.status === 'final' || (current.status === 'scheduled' && dto.status === 'final') || (current.status === 'live' && dto.status === 'scheduled'))
      throw new ConflictException('Invalid match status transition');
    if (dto.status === 'scheduled' && (dto.homeScore !== 0 || dto.awayScore !== 0))
      throw new BadRequestException('Scheduled matches must have zero scores');
    if (dto.status === 'final' && current.sport !== 'Football' && dto.homeScore === dto.awayScore)
      throw new BadRequestException('A winner is required for this sport');
    const result = await this.model.findOneAndUpdate({ _id:id, archived:false, revision:dto.revision },
      { $set: { homeScore:dto.homeScore, awayScore:dto.awayScore, status:dto.status, period:dto.period, updatedByUserId:user.sub }, $inc:{revision:1} },
      { new:true, runValidators:true }).lean().exec();
    if (!result) throw new ConflictException('Score changed; reload current match');
    this.gateway.publish(result);
    return result;
  }
  async archive(id: string, user: any) {
    const result = await this.model.findOneAndUpdate({ _id:id, archived:false, status:'scheduled' }, { $set:{archived:true}, $inc:{revision:1} }, {new:true}).lean().exec();
    if (!result) throw new ConflictException('Only scheduled matches can be archived');
    this.gateway.publish(result);
    return result;
  }
}
