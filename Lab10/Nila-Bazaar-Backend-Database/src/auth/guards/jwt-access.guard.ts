import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedRequest } from '../../common/http-request';
import { IS_PUBLIC_KEY } from '../../common/public.decorator';
import { AuthService } from '../auth.service';

// STAGE 2a - guard: AUTHENTICATION. Is the token valid? (skipped for @Public routes)
@Injectable()
export class JwtAccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const publicRoute = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (publicRoute) return true;

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const match = /^Bearer\s+(\S+)$/i.exec(req.header('authorization') ?? '');
    if (!match) {
      throw new UnauthorizedException('Provide Authorization: Bearer <accessToken>');
    }

    const { user, sessionId } = await this.auth.validateAccess(match[1]);
    req.currentUser = user;
    req.sessionId = sessionId;
    return true;
  }
}
