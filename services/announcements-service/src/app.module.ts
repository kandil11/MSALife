import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AnnouncementsModule } from './announcements/announcements.module';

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
          dbName: 'community_announcements_db',
        };
      },
    }),
    AnnouncementsModule,
  ],
})
export class AppModule {}
