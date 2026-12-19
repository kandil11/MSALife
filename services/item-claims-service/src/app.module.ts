import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ItemClaimsModule } from './item-claims/item-claims.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'item_claims_db',
    }),
    ItemClaimsModule,
  ],
})
export class AppModule {}
