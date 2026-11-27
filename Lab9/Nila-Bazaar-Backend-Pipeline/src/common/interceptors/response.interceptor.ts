import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request } from 'express';

// STAGE 6 (after) - interceptor. Puts every successful result into one standard shape.
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    // only successful results are wrapped; errors go to the exception filter
    return next.handle().pipe(
      map((data: unknown) => ({
        success: true,
        path: req.path,
        data,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
