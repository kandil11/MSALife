import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { User } from './schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.userModel.findOne({ email: dto.email.toLowerCase() }).lean();
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const created = await this.userModel.create({
      name: dto.name,
      email: dto.email.toLowerCase(),
      passwordHash,
      studentId: dto.studentId,
      role: dto.role || 'Student',
    });

    const user = this.sanitizeUser(created);
    const accessToken = this.signToken(user);
    return { user, accessToken };
  }

  async login(dto: LoginDto) {
    const found = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (!found) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, found.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const user = this.sanitizeUser(found);
    const accessToken = this.signToken(user);
    return { user, accessToken };
  }

  async getProfile(userId: string) {
    const found = await this.userModel.findById(userId);
    if (!found) {
      throw new UnauthorizedException('User not found');
    }
    return this.sanitizeUser(found);
  }

  private signToken(user: { id: string; email: string; name: string; role: string; studentId: string }) {
    return this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        studentId: user.studentId,
      },
      {
        secret: process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      },
    );
  }

  private sanitizeUser(user: User) {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      studentId: user.studentId,
      role: user.role,
    };
  }
}
