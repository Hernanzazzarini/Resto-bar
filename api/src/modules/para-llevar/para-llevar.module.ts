import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Orden } from '../ordenes/entities/orden.entity';
import { Comanda } from '../cocina/entities/comanda.entity';
import { Ticket } from '../caja/entities/ticket.entity';
import { OrdenesModule } from '../ordenes/ordenes.module';
import { CocinaModule } from '../cocina/cocina.module';
import { ParaLlevarService } from './para-llevar.service';
import { ParaLlevarController } from './para-llevar.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Orden, Comanda, Ticket]),
    OrdenesModule,
    CocinaModule,
  ],
  controllers: [ParaLlevarController],
  providers: [ParaLlevarService],
})
export class ParaLlevarModule {}
