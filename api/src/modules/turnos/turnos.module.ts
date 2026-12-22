import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Turno } from './entities/turno.entity';
import { TurnosService } from './turnos.service';
import { TurnosController } from './turnos.controller';
import { TurnoAbiertoGuard } from '../../common/guards/turno-abierto.guard';

// @Global: cualquier módulo (mesas, órdenes, tickets) puede usar
// TurnosService y TurnoAbiertoGuard sin importarlo.
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Turno])],
  controllers: [TurnosController],
  providers: [TurnosService, TurnoAbiertoGuard],
  exports: [TurnosService, TurnoAbiertoGuard],
})
export class TurnosModule {}