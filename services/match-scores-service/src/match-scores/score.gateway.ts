import { SubscribeMessage, WebSocketGateway, WebSocketServer, ConnectedSocket, MessageBody } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { MatchScore } from './schema';

@WebSocketGateway({ cors: { origin: process.env.CORS_ORIGIN?.split(',') || true } })
export class ScoreGateway {
  @WebSocketServer() server: Server;
  constructor(@InjectModel(MatchScore.name) private readonly matches: Model<MatchScore>) {}

  @SubscribeMessage('score:subscribe')
  async subscribe(@ConnectedSocket() client: Socket, @MessageBody() matchId: unknown) {
    if (matchId !== 'all' && (typeof matchId !== 'string' || !Types.ObjectId.isValid(matchId))) {
      return { ok: false };
    }
    if (matchId !== 'all') {
      const id = String(matchId).toLowerCase();
      if (!await this.matches.exists({ _id: id, archived: false })) return { ok: false };
      matchId = id;
    }
    for (const room of client.rooms) {
      if (room === 'scoreboard' || room.startsWith('match:')) await client.leave(room);
    }
    await client.join(matchId === 'all' ? 'scoreboard' : 'match:' + matchId);
    return { ok: true };
  }

  publish(match: { _id: unknown }) {
    this.server?.to('scoreboard').to('match:' + match._id).emit('score:updated', match);
  }
}
