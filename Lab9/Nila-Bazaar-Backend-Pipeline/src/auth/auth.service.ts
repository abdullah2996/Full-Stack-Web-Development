import {
  BadRequestException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { AccessClaims, RefreshClaims, RefreshSession, SafeUser, User } from '../common/models';
import { Role } from '../common/roles';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private static readonly REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

  // in-memory storage (resets when the server restarts)
  private users: User[] = [];
  private sessions = new Map<string, RefreshSession>();
  private nextUserId = 1;

  constructor(private readonly jwt: JwtService) {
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

  // demo accounts. Seller must stay id 2 (products are seeded with sellerId 2)
  async onModuleInit() {
    await this.addUser('Admin', 'admin@nilabazaar.pk', '0300-0000001', process.env.DEMO_ADMIN_PASSWORD ?? 'Admin@12345', Role.ADMIN);
    await this.addUser('Nila Crafts (Seller)', 'seller@nilabazaar.pk', '0300-0000002', process.env.DEMO_SELLER_PASSWORD ?? 'Seller@12345', Role.SELLER);
    await this.addUser('Demo Customer', 'customer@nilabazaar.pk', '0300-0000003', process.env.DEMO_CUSTOMER_PASSWORD ?? 'Customer@12345', Role.CUSTOMER);
  }

  private async addUser(name: string, email: string, phone: string, password: string, role: Role) {
    const user: User = {
      id: this.nextUserId++,
      name,
      email: email.trim().toLowerCase(),
      phone,
      passwordHash: await bcrypt.hash(password, 10),
      role,
    };
    this.users.push(user);
    return user;
  }

  private safe(user: User): SafeUser {
    const { passwordHash, ...rest } = user;
    return rest;
  }

  // ---------- signup ----------
  // field checks (length, email format, phone, role) are done by ValidationPipe + SignupDto
  async signup(body: SignupDto) {
    if (body.password !== body.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }
    if (this.users.find((u) => u.email === body.email)) {
      throw new BadRequestException('Email is already registered');
    }
    const user = await this.addUser(body.name, body.email, body.phone, body.password, body.role ?? Role.CUSTOMER);
    return { message: 'Account created', user: this.safe(user) };
  }

  // ---------- login ----------
  async login(body: LoginDto) {
    const user = this.users.find((u) => u.email === body.email);
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const session = this.createSession(user.id);
    const tokens = await this.issueTokens(user.id, session.id);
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
    const session = this.getActiveSession(claims.sid);
    if (!session || session.userId !== claims.sub || !session.refreshTokenHash) {
      throw new UnauthorizedException('Session is expired or revoked');
    }
    const matches = await bcrypt.compare(refreshToken, session.refreshTokenHash);
    if (!matches) {
      // old token used again -> kill the session
      this.revokeSession(claims.sid);
      throw new UnauthorizedException('Refresh token reuse detected; session revoked');
    }
    session.refreshTokenHash = null; // old refresh token can't be used again
    return this.issueTokens(claims.sub, claims.sid);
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
    const session = this.getActiveSession(claims.sid);
    const user = this.users.find((u) => u.id === claims.sub);
    if (!session || !user || session.userId !== user.id) {
      throw new UnauthorizedException('Session has expired or was revoked');
    }
    return { user: this.safe(user), sessionId: session.id };
  }

  logout(sessionId: string) {
    this.revokeSession(sessionId);
    return { message: 'Logged out. Both tokens can no longer be used.' };
  }

  // ---------- helpers ----------
  private createSession(userId: number): RefreshSession {
    const session: RefreshSession = { id: randomUUID(), userId, refreshTokenHash: null, expiresAt: 0, revoked: false };
    this.sessions.set(session.id, session);
    return session;
  }

  private getActiveSession(sessionId: string) {
    const session = this.sessions.get(sessionId);
    return session && !session.revoked && session.expiresAt > Date.now() ? session : undefined;
  }

  private revokeSession(sessionId: string) {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.revoked = true;
      session.refreshTokenHash = null;
    }
  }

  private async issueTokens(userId: number, sessionId: string) {
    const user = this.users.find((u) => u.id === userId);
    const accessPayload: AccessClaims = { sub: user.id, sid: sessionId, role: user.role, type: 'access' };
    const refreshPayload: RefreshClaims = { sub: user.id, sid: sessionId, type: 'refresh', jti: randomUUID() };

    const accessToken = await this.jwt.signAsync(accessPayload, { secret: this.accessSecret, expiresIn: '15m' });
    const refreshToken = await this.jwt.signAsync(refreshPayload, { secret: this.refreshSecret, expiresIn: '7d' });

    const session = this.sessions.get(sessionId);
    session.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    session.expiresAt = Date.now() + AuthService.REFRESH_TTL_MS;

    return { accessToken, refreshToken, tokenType: 'Bearer', accessExpiresIn: '15m', refreshExpiresIn: '7d' };
  }
}
