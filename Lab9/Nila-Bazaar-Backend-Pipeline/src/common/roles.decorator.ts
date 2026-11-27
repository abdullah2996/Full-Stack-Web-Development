import { SetMetadata } from '@nestjs/common';
import { Role } from './roles';

export const ROLES_KEY = 'allowedRoles';
// Usage: @Roles(Role.ADMIN, Role.SELLER)
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
