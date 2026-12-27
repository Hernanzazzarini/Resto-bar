import {
  CanActivate,
  ConflictException,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { TurnosService } from '../../modules/turnos/turnos.service';

// Para rutas que solo funcionan con un turno abierto
// (abrir mesa, cargar ítems, cobrar...). Se usa así:
//   @UseGuards(TurnoAbiertoGuard)
// y deja el turno disponible con @TurnoActual().
@Injectable()
export class TurnoAbiertoGuard implements CanActivate {
  constructor(private readonly turnosService: TurnosService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const turno = await this.turnosService.obtenerAbierto();
    if (!turno) {
      throw new ConflictException(
        'No hay turno abierto. El encargado tiene que abrir el turno.',
      );
    }
    context.switchToHttp().getRequest().turno = turno;
    return true;
  }
}
