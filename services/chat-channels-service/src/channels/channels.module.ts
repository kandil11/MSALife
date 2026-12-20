import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';

import { Channel, ChannelSchema } from './schemas/channel.schema';
import { ChannelsService } from './channels.service';
import { ChannelsController } from './channels.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Channel.name, schema: ChannelSchema },
    ]),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
    }),
  ],
  controllers: [ChannelsController],
  providers: [
    ChannelsService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class ChannelsModule {}