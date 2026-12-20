import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MessagesModule } from './messages/messages.module';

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
          dbName: 'community_messages_db',
        };
      },
    }),
    MessagesModule,
  ],
})
export class AppModule {}
