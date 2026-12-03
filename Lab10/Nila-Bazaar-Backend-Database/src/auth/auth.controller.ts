import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { Public } from '../common/public.decorator';
import { AuthenticatedRequest } from '../common/http-request';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // POST /auth/signup   (open)
  @Public()
  @Post('signup')
  signup(@Body() body: SignupDto) {
    return this.auth.signup(body);
  }

  // POST /auth/login   (open)
  @Public()
  @Post('login')
  login(@Body() body: LoginDto) {
    return this.auth.login(body);
  }

  // POST /auth/refresh   (open, needs refreshToken)
  @Public()
  @Post('refresh')
  refresh(@Body() body: RefreshDto) {
    return this.auth.refresh(body.refreshToken);
  }

  // GET /auth/me   (any logged-in user)
  @Get('me')
  me(@Req() req: AuthenticatedRequest) {
    return req.currentUser;
  }

  // POST /auth/logout   (any logged-in user)
  @Post('logout')
  logout(@Req() req: AuthenticatedRequest) {
    return this.auth.logout(req.sessionId);
  }
}
