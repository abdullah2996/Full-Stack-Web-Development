import { Request } from 'express';
import { SafeUser } from './models';

// Express request + the logged-in user that JwtAccessGuard attaches
export interface AuthenticatedRequest extends Request {
  currentUser?: SafeUser;
  sessionId?: string;
}
