import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reserva } from './entities/reserva.entity';
import { Mesa } from '../mesas/entities/mesa.entity';
import { ReservasService } from './reservas.service';
import { ReservasController } from './reservas.controller';
import { OrdenesModule } from '../ordenes/ordenes.module';

@Module({
  imports: [TypeOrmModule.forFeature([Reserva, Mesa]), OrdenesModule],
  controllers: [ReservasController],
  providers: [ReservasService],
})
export class ReservasModule {}
