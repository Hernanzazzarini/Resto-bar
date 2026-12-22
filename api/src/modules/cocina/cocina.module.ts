import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Comanda } from './entities/comanda.entity';
import { ComandasService } from './comandas.service';
import { CocinaController } from './cocina.controller';
import { OrdenesModule } from '../ordenes/ordenes.module';

@Module({
  imports: [TypeOrmModule.forFeature([Comanda]), OrdenesModule],
  controllers: [CocinaController],
  providers: [ComandasService],
  exports: [ComandasService],
})
export class CocinaModule {}

