import { INestApplication, ValidationPipe } from '@nestjs/common';

export function configureApp(app: INestApplication): void {
  app.enableCors(); // lets the HTML pages call this API

  // STAGE 4 - global ValidationPipe: checks every DTO (body and query)
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // plain JSON -> DTO class, query strings -> numbers (@Type)
      whitelist: true, // remove fields that are not in the DTO
      forbidNonWhitelisted: true, // ...and reject the request if there are any
    }),
  );
}
