import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

// STAGE 3 (before AND after) - interceptor. Logs which controller method runs and how long it took.
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Interceptor');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const handler = `${context.getClass().name}.${context.getHandler().name}`;
    const start = Date.now();
    this.logger.log(`before  ${handler}`);
    return next.handle().pipe(
      tap(() => this.logger.log(`after   ${handler} (${Date.now() - start}ms)`)),
    );
  }
}
