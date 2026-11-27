import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedRequest } from '../http-request';
import { ROLES_KEY } from '../roles.decorator';
import { Role } from '../roles';

// STAGE 2b - guard: AUTHORIZATION. Is this user's role allowed on this route?
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    // no @Roles() on the route -> any logged-in user is fine
    if (!allowed || allowed.length === 0) return true;

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.currentUser || !allowed.includes(req.currentUser.role)) {
      throw new ForbiddenException('Your role cannot access this resource');
    }
    return true;
  }
}
