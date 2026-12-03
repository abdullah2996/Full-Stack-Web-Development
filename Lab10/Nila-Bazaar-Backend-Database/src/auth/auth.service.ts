import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { Repository } from 'typeorm';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { AccessClaims, RefreshClaims, SafeUser } from '../common/models';
import { Role } from '../common/roles';
import { SessionEntity, UserEntity } from '../database/entities';

@Injectable()
export class AuthService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private static readonly REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

  // users and sessions now live in PostgreSQL (tables: users, sessions)
  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(SessionEntity) private readonly sessions: Repository<SessionEntity>,
  ) {
    this.accessSecret = process.env.JWT_ACCESS_SECRET ?? '';
    this.refreshSecret = process.env.JWT_REFRESH_SECRET ?? '';
    if (
      this.accessSecret.length < 32 ||
      this.refreshSecret.length < 32 ||
      this.accessSecret === this.refreshSecret ||
      this.accessSecret.includes('REPLACE_') ||
      this.refreshSecret.includes('REPLACE_')
    ) {
      throw new Error(
        'Set different JWT_ACCESS_SECRET and JWT_REFRESH_SECRET (32+ chars) in .env. Run: npm run setup:env',
      );
    }
  }

  private safe(user: UserEntity): SafeUser {
    return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role };
  }

  // ---------- signup ----------
  // field checks (length, email format, phone, role) are done by ValidationPipe + SignupDto
  async signup(body: SignupDto) {
    if (body.password !== body.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }
    const exists = await this.users.findOneBy({ email: body.email });
    if (exists) {
      throw new BadRequestException('Email is already registered');
    }
    const user = await this.users.save(
      this.users.create({
        name: body.name,
        email: body.email,
        phone: body.phone,
        passwordHash: await bcrypt.hash(body.password, 10),
        role: body.role ?? Role.CUSTOMER,
      }),
    );
    return { message: 'Account created', user: this.safe(user) };
  }

  // ---------- login ----------
  async login(body: LoginDto) {
    const user = await this.users.findOneBy({ email: body.email });
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const session = await this.createSession(user.id);
    const tokens = await this.issueTokens(user, session.id);
    return { user: this.safe(user), tokens };
  }

  // ---------- refresh (rotates the refresh token) ----------
  async refresh(refreshToken: string) {
    let claims: RefreshClaims;
    try {
      claims = await this.jwt.verifyAsync<RefreshClaims>(refreshToken, { secret: this.refreshSecret });
    } catch {
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }
    if (claims.type !== 'refresh' || typeof claims.sid !== 'string') {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const session = await this.getActiveSession(claims.sid);
    if (!session || session.userId !== claims.sub || !session.refreshTokenHash) {
      throw new UnauthorizedException('Session is expired or revoked');
    }
    const matches = this.sameToken(refreshToken, session.refreshTokenHash);
    if (!matches) {
      // old token used again -> kill the session
      await this.revokeSession(claims.sid);
      throw new UnauthorizedException('Refresh token reuse detected; session revoked');
    }
    // old refresh token can't be used again (a new hash is saved by issueTokens below)
    await this.sessions.update(session.id, { refreshTokenHash: null });
    const user = await this.users.findOneBy({ id: claims.sub });
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }
    return this.issueTokens(user, claims.sid);
  }

  // ---------- used by JwtAccessGuard ----------
  async validateAccess(accessToken: string) {
    let claims: AccessClaims;
    try {
      claims = await this.jwt.verifyAsync<AccessClaims>(accessToken, { secret: this.accessSecret });
    } catch {
      throw new UnauthorizedException('Access token is invalid or expired');
    }
    if (claims.type !== 'access' || typeof claims.sid !== 'string') {
      throw new UnauthorizedException('Invalid access token');
    }
    const session = await this.getActiveSession(claims.sid);
    const user = await this.users.findOneBy({ id: claims.sub });
    if (!session || !user || session.userId !== user.id) {
      throw new UnauthorizedException('Session has expired or was revoked');
    }
    return { user: this.safe(user), sessionId: session.id };
  }

  async logout(sessionId: string) {
    await this.revokeSession(sessionId);
    return { message: 'Logged out. Both tokens can no longer be used.' };
  }

  // ---------- helpers ----------
  // Refresh tokens are hashed with SHA-256 (not bcrypt): bcrypt only reads the first 72 bytes,
  // and every JWT of one session starts with the same 72 bytes, so an old token would still "match".
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private sameToken(token: string, savedHash: string): boolean {
    const a = Buffer.from(this.hashToken(token));
    const b = Buffer.from(savedHash);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  private createSession(userId: number) {
    return this.sessions.save(
      this.sessions.create({ id: randomUUID(), userId, refreshTokenHash: null, expiresAt: 0, revoked: false }),
    );
  }

  private async getActiveSession(sessionId: string) {
    const session = await this.sessions.findOneBy({ id: sessionId });
    return session && !session.revoked && session.expiresAt > Date.now() ? session : undefined;
  }

  private async revokeSession(sessionId: string) {
    await this.sessions.update(sessionId, { revoked: true, refreshTokenHash: null });
  }

  private async issueTokens(user: UserEntity, sessionId: string) {
    const accessPayload: AccessClaims = { sub: user.id, sid: sessionId, role: user.role, type: 'access' };
    const refreshPayload: RefreshClaims = { sub: user.id, sid: sessionId, type: 'refresh', jti: randomUUID() };

    const accessToken = await this.jwt.signAsync(accessPayload, { secret: this.accessSecret, expiresIn: '15m' });
    const refreshToken = await this.jwt.signAsync(refreshPayload, { secret: this.refreshSecret, expiresIn: '7d' });

    await this.sessions.update(sessionId, {
      refreshTokenHash: this.hashToken(refreshToken),
      expiresAt: Date.now() + AuthService.REFRESH_TTL_MS,
    });

    return { accessToken, refreshToken, tokenType: 'Bearer', accessExpiresIn: '15m', refreshExpiresIn: '7d' };
  }
}
