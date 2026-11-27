import { Controller, Get } from '@nestjs/common';
import { Public } from './common/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get()
  home() {
    return { message: 'Welcome to the Nila Bazaar API' };
  }
}
