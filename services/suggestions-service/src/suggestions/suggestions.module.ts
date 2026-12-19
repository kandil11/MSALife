import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Suggestion, SuggestionSchema } from './schemas/suggestion.schema';
import { SuggestionsService } from './suggestions.service';
import { SuggestionsController } from './suggestions.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Suggestion.name, schema: SuggestionSchema }]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [SuggestionsController],
  providers: [SuggestionsService, JwtAuthGuard, RolesGuard],
})
export class SuggestionsModule {}
