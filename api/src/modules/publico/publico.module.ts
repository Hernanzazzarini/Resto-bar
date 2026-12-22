import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { Categoria } from '../carta/entities/categoria.entity';
import { MesasModule } from '../mesas/mesas.module';
import { PublicoService } from './publico.service';
import { PublicoController } from './publico.controller';

@Module({
  imports: [
    MesasModule,
    TypeOrmModule.forFeature([Categoria]),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
  ],
  controllers: [PublicoController],
  providers: [PublicoService],
})
export class PublicoModule {}