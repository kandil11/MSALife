import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MenuItemModule } from './menus/menus.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'food_menus_db',
    }),
    MenuItemModule,
  ],
})
export class AppModule {}
