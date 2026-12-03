import 'reflect-metadata';
import 'dotenv/config';
import { join } from 'node:path';
import { DataSource, DataSourceOptions } from 'typeorm';
import { ALL_ENTITIES } from './entities';

// One place for the database settings. Used by:
//  - the app          (database.module.ts)
//  - the migrations   (npm run db:migrate / db:migrate:revert / db:migrate:show)
export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'nila_bazaar',
  entities: ALL_ENTITIES,
  migrations: [join(__dirname, 'migrations', '*.js')],
  synchronize: false, // tables come from migrations (or database/schema.sql), never from the app
};

// the TypeORM command line reads this export
export default new DataSource(dataSourceOptions);
