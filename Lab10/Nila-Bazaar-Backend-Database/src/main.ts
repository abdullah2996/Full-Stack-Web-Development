import 'reflect-metadata';
import 'dotenv/config'; // loads .env (JWT secrets, demo passwords)
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app); // CORS + global ValidationPipe
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`Nila Bazaar API running on http://localhost:${port}`);
}
bootstrap();
