import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';

export function dataSourceOptions(): DataSourceOptions {
  return {
    type: 'postgres',
    url: process.env.DATABASE_URL,
    synchronize: false,
    entities: [import.meta.dirname + '/../**/*.entity.js'],
    migrations: [import.meta.dirname + '/migrations/*.js'],
  };
}

/** Used by the TypeORM CLI: `npm run migration:run` (after `npm run build`). */
export default new DataSource(dataSourceOptions());
