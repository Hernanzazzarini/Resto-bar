import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { envValidationSchema } from './config/env.validation';
import { dataSourceOptions } from './database/data-source';
import { AppController } from './app.controller';
import { UsuariosModule } from './modules/usuarios/usuarios.module';
import { AuthModule } from './modules/auth/auth.module';
import { TurnosModule } from './modules/turnos/turnos.module';
import { CartaModule } from './modules/carta/carta.module';
import { MesasModule } from './modules/mesas/mesas.module';
import { PublicoModule } from './modules/publico/publico.module';
import { OrdenesModule } from './modules/ordenes/ordenes.module';
import { TiempoRealModule } from './modules/tiempo-real/tiempo-real.module';
import { CocinaModule } from './modules/cocina/cocina.module';
import { AuditoriaModule } from './modules/auditoria/auditoria.module';
import { CajaModule } from './modules/caja/caja.module';
import { ReservasModule } from './modules/reservas/reservas.module';
import { ParaLlevarModule } from './modules/para-llevar/para-llevar.module';
import { ScheduleModule } from '@nestjs/schedule';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';

@Module({
  imports: [
    // 1) Lee el .env y lo valida. isGlobal: disponible en toda la app.
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),

    // 2) Conexión a PostgreSQL con la misma configuración que las migraciones.
    TypeOrmModule.forRoot({
      ...dataSourceOptions,
      autoLoadEntities: true,
    }),
    // Tareas automáticas (ej: marcar mesas reservadas cada minuto)
    ScheduleModule.forRoot(),

    // 3) Módulos del sistema
    TiempoRealModule,
    UsuariosModule,
    AuthModule,
    TurnosModule,
    CartaModule,
    MesasModule,
    PublicoModule,
    OrdenesModule,
    CocinaModule,
    AuditoriaModule,
    CajaModule,
    ReservasModule,
    ParaLlevarModule,
  ],
  controllers: [AppController],
  providers: [
    // Guards globales: se aplican a TODAS las rutas, en este orden.
    // 1° ¿tiene token válido?  2° ¿su rol tiene permiso?
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
