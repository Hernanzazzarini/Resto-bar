import { Global, Module } from '@nestjs/common';
import { TiempoRealGateway } from './tiempo-real.gateway';
import { TiempoRealService } from './tiempo-real.service';

// @Global: cualquier servicio puede inyectar TiempoRealService
@Global()
@Module({
  providers: [TiempoRealGateway, TiempoRealService],
  exports: [TiempoRealService],
})
export class TiempoRealModule {}