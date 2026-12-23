import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';

// Carga las variables del archivo .env
config();

// Configuración única de la base de datos.
// La usan dos lugares: la API (app.module.ts) y la terminal (comandos de migraciones).
export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,

  // Busca todas las entidades (*.entity.ts) dentro de src
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  // Carpeta donde se guardan las migraciones
  migrations: [__dirname + '/migrations/*{.ts,.js}'],

  // NUNCA true: los cambios de tablas se hacen solo con migraciones
  synchronize: false,
  logging:
    process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
};

// Este objeto es el que usa el CLI de TypeORM para generar y correr migraciones
export default new DataSource(dataSourceOptions);
