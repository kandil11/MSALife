import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Team } from './schema';
import { CreateDto, UpdateDto, FilterDto } from './dto';
import { getRemote } from '../common/remote';

@Injectable()
export class TeamService {
  constructor(@InjectModel(Team.name) private readonly model: Model<Team>) {}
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
    const tournament = await getRemote<{name:string;status:string}>('tournaments/' + dto.tournamentId);
    if (tournament.status !== 'registration') throw new BadRequestException('Registration is closed');
    return this.model.create({ ...dto, tournamentId: dto.tournamentId.toLowerCase(), tournamentName: tournament.name, captainId: user.sub });
  }
  async standings(filter: FilterDto) {
    const [teams, matches] = await Promise.all([
      this.list(filter),
      getRemote<{homeTeamId:string;awayTeamId:string;homeScore:number;awayScore:number}[]>(
        'match-scores?status=final' + (filter.tournamentId ? '&tournamentId=' + filter.tournamentId : ''),
      ),
    ]);
    return teams.map(team => {
      let wins = 0, losses = 0, draws = 0;
      for (const match of matches) {
        const home = match.homeTeamId === String(team._id);
        if (!home && match.awayTeamId !== String(team._id)) continue;
        const difference = home ? match.homeScore - match.awayScore : match.awayScore - match.homeScore;
        if (difference > 0) wins++;
        else if (difference < 0) losses++;
        else draws++;
      }
      return { ...team, wins, losses, draws };
    }).sort((a,b) => b.wins - a.wins || b.draws - a.draws || a.losses - b.losses);
  }
  private ownership(user: any) { return user.role === 'Student' ? { captainId: user.sub } : {}; }
  update(id: string, dto: UpdateDto, user: any) { return this.change(id, dto, this.ownership(user)); }
  archive(id: string, user: any) { return this.change(id, { archived: true }, this.ownership(user)); }
}
