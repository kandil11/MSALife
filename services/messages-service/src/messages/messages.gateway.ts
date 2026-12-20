import { WebSocketGateway, SubscribeMessage, ConnectedSocket, MessageBody } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { isMongoId, validateOrReject } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { MessagesService, Actor } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';

@WebSocketGateway({ cors: { origin: ['http://localhost:3010', 'https://msa-life.vercel.app', process.env.FRONTEND_URL].filter(Boolean) } })
export class MessagesGateway {
  constructor(private readonly messages: MessagesService, private readonly jwt: JwtService) {}

  private actor(socket: Socket) {
    const user = this.jwt.verify<Actor & { exp?: number }>(socket.handshake.auth.token);
    if (!user.sub || !user.name || !['Student', 'Vendor/Club Admin', 'Admin'].includes(user.role)) {
      throw new Error('Invalid account');
    }
    return user;
  }

  afterInit(server: Server) {
    server.use((socket, next) => {
      try {
        const { exp } = this.actor(socket);
        if (exp) {
          const timer = setTimeout(() => socket.disconnect(true), exp * 1000 - Date.now());
          socket.once('disconnect', () => clearTimeout(timer));
        }
        next();
      } catch {
        next(new Error('Sign in again'));
      }
    });
    this.messages.publish = (id, event, data) => server.to('channel:' + id).emit(event, data);
  }

  @SubscribeMessage('joinChannel')
  async join(@ConnectedSocket() socket: Socket, @MessageBody() input: unknown) {
    try {
      this.actor(socket);
      const id = (input as { channelId: string }).channelId;
      if (!isMongoId(id)) return { ok: false };
      await this.messages.checkChannel(id);
      await socket.join('channel:' + id);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }

  @SubscribeMessage('sendMessage')
  async send(@ConnectedSocket() socket: Socket, @MessageBody() input: unknown) {
    try {
      const actor = this.actor(socket);
      if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false };
      const dto = plainToInstance(CreateMessageDto, input);
      await validateOrReject(dto, { whitelist: true, forbidNonWhitelisted: true });
      if (!socket.rooms.has('channel:' + dto.channelId)) return { ok: false };
      await this.messages.create(dto, actor);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }
}
