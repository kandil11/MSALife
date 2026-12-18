import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserRole = 'Student' | 'Vendor/Club Admin' | 'Admin';

@Schema({ timestamps: true })
export class User extends Document {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ required: true, trim: true })
  studentId: string;

  @Prop({
    type: String,
    enum: ['Student', 'Vendor/Club Admin', 'Admin'],
    default: 'Student',
  })
  role: UserRole;
}

export const UserSchema = SchemaFactory.createForClass(User);
