import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

// STAGE 1 - runs first, before guards. Logs method, path, status and time.
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('Middleware');

  use(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();
    // never log Authorization headers, tokens or request bodies
    res.on('finish', () => {
      this.logger.log(`${req.method} ${req.path} -> ${res.statusCode} (${Date.now() - start}ms)`);
    });
    next();
  }
}
