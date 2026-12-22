import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ticket } from './entities/ticket.entity';
import { Pago } from './entities/pago.entity';
import { Turno } from '../turnos/entities/turno.entity';
import { TicketsService } from './tickets.service';
import { ReportesService } from './reportes.service';
import { CajaController } from './caja.controller';
import { OrdenesModule } from '../ordenes/ordenes.module';

@Module({
  imports: [TypeOrmModule.forFeature([Ticket, Pago, Turno]), OrdenesModule],
  controllers: [CajaController],
  providers: [TicketsService, ReportesService],
})
export class CajaModule {}
