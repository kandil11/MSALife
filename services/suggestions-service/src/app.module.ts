import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SuggestionsModule } from './suggestions/suggestions.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'polls_suggestions_db',
    }),
    SuggestionsModule,
  ],
})
export class AppModule {}
