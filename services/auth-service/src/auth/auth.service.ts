import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { User } from './schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';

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

  async googleAuth(dto: GoogleAuthDto) {
    const allowedDomain = (process.env.MSA_ALLOWED_EMAIL_DOMAIN || 'msa.edu.eg').toLowerCase();
    const expectedClientId = process.env.GOOGLE_CLIENT_ID;
    if (!expectedClientId) {
      throw new UnauthorizedException('Google Sign-In is not configured on the server');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let verifyRes: Response;
    try {
      verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(dto.idToken)}`,
        { signal: controller.signal },
      );
    } catch {
      clearTimeout(timer);
      throw new UnauthorizedException('Could not reach Google to verify sign-in token');
    }
    clearTimeout(timer);

    if (!verifyRes.ok) {
      throw new UnauthorizedException('Invalid or expired Google sign-in token');
    }

    const payload: any = await verifyRes.json().catch(() => ({}));
    const email = typeof payload?.email === 'string' ? payload.email.toLowerCase().trim() : '';
    const emailVerified = payload?.email_verified === true || payload?.email_verified === 'true';

    if (!email || !emailVerified) {
      throw new UnauthorizedException('Google account email is not verified');
    }

    if (payload?.aud !== expectedClientId) {
      throw new UnauthorizedException('Google token audience does not match MSA Life');
    }

    if (!email.endsWith(`@${allowedDomain}`)) {
      throw new ForbiddenException(
        `Only official @${allowedDomain} Google accounts can sign up with Google.`,
      );
    }

    let existing = await this.userModel.findOne({ email });
    if (!existing) {
      const displayName =
        typeof payload?.name === 'string' && payload.name.trim().length >= 2
          ? payload.name.trim()
          : email.split('@')[0];
      const randomSecret = crypto.randomBytes(24).toString('hex');
      const passwordHash = await bcrypt.hash(randomSecret, 10);
      const localPart = email.split('@')[0];
      const idDigits = localPart.match(/\d{4,}/)?.[0] || localPart.slice(0, 12).toUpperCase();

      existing = await this.userModel.create({
        name: displayName,
        email,
        passwordHash,
        studentId: idDigits || 'MSA-STUDENT',
        role: 'Student',
      });
    }

    const user = this.sanitizeUser(existing);
    const accessToken = this.signToken(user);
    return { user, accessToken };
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
