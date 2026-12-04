import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from './data-source.js';

/**
 * PostgreSQL connection via TypeORM. The connection string comes only from
 * the DATABASE_URL environment variable (see .env.example). Schema changes are
 * applied with migrations, never with `synchronize`.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({ ...dataSourceOptions(), autoLoadEntities: true }),
    }),
  ],
})
export class DatabaseModule {}
