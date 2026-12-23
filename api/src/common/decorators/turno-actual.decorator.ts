import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Turno } from '../../modules/turnos/entities/turno.entity';

// Devuelve el turno abierto que dejó TurnoAbiertoGuard.
// Uso: miMetodo(@TurnoActual() turno: Turno)
export const TurnoActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Turno =>
    ctx.switchToHttp().getRequest().turno,
);
