import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ChannelsModule } from './channels/channels.module';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      useFactory: () => {
        const uri = process.env.MONGO_URI;

        if (!uri) {
          throw new Error('MONGO_URI is not configured');
        }

        return {
          uri,
          dbName: 'community_channels_db',
        };
      },
    }),
    ChannelsModule,
  ],
})
export class AppModule {}