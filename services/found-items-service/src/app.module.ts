import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FoundItemsModule } from './found-items/found-items.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'found_items_db',
    }),
    FoundItemsModule,
  ],
})
export class AppModule {}
