import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Orden } from './entities/orden.entity';
import { OrdenItem } from './entities/orden-item.entity';
import { OrdenesService } from './ordenes.service';
import { OrdenesController } from './ordenes.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Orden, OrdenItem])],
  controllers: [OrdenesController],
  providers: [OrdenesService],
  exports: [OrdenesService], // lo usarán tickets y cocina
})
export class OrdenesModule {}