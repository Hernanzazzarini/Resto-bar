import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { PublicoService } from './publico.service';
import { Public } from '../../common/decorators/public.decorator';

// Rutas SIN login, para los clientes. Con límite de pedidos por minuto
// para que nadie sature la API desde afuera.
@ApiTags('Público (carta QR)')
@Public()
@UseGuards(ThrottlerGuard)
@Throttle({ default: { limit: 60, ttl: 60_000 } }) // 60 pedidos por minuto por IP
@Controller('public')
export class PublicoController {
  constructor(private readonly publicoService: PublicoService) {}

  // GET /api/public/carta/:qrToken
  @Get('carta/:qrToken')
  carta(@Param('qrToken') qrToken: string) {
    return this.publicoService.cartaParaMesa(qrToken);
  }
}