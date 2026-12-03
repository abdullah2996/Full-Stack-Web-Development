import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from './data-source';
import { ALL_ENTITIES } from './entities';

// Connects NestJS to PostgreSQL. The settings come from .env (loaded in main.ts).
// Tables: npm run db:migrate   Demo data: npm run db:seed
@Module({
  imports: [
    TypeOrmModule.forRoot(dataSourceOptions),
    TypeOrmModule.forFeature(ALL_ENTITIES),
  ],
})
export class DatabaseModule {}
