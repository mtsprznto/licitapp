import { DataSource } from 'typeorm';
import { Licitacion } from '../modules/licitaciones/entities/licitacion.entity';
import { User } from '../modules/users/entities/user.entity';

// Este archivo es usado por el CLI de TypeORM para correr migrations.
// Para usarlo: DATABASE_URL=... npx typeorm migration:run -d dist/database/data-source.js
// En runtime, la conexión la maneja TypeOrmModule.forRootAsync en app.module.ts

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env['DATABASE_URL'],
  ssl:
    process.env['DB_SSL'] === 'true' ? { rejectUnauthorized: false } : false,
  entities: [Licitacion, User],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
});
