import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { from, mergeMap, Observable } from 'rxjs';
import { AUDITAR_KEY, AuditarConfig } from '../decorators/auditar.decorator';
import { UsuarioJwt } from '../interfaces/usuario-jwt.interface';
import { AuditoriaService } from '../../modules/auditoria/auditoria.service';
import { TurnosService } from '../../modules/turnos/turnos.service';

// Se ejecuta en TODAS las rutas, pero solo hace algo en las que tienen @Auditar.
// 1) Antes de la acción: guarda una copia del registro como estaba.
// 2) Deja que la ruta haga su trabajo.
// 3) Si salió bien: guarda en la tabla auditoria el antes, el después y quién fue.
@Injectable()
export class AuditoriaInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Auditoria');

  constructor(
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
    private readonly auditoriaService: AuditoriaService,
    private readonly turnosService: TurnosService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const config = this.reflector.get<AuditarConfig>(
      AUDITAR_KEY,
      context.getHandler(),
    );
    if (!config) return next.handle(); // ruta sin @Auditar: no hace nada

    const request = context.switchToHttp().getRequest();
    const id = Number(request.params?.[config.idParam ?? 'id']) || null;

    return from(this.leerAntes(config, id)).pipe(
      mergeMap((antes) =>
        next.handle().pipe(
          mergeMap(async (resultado) => {
            await this.guardar(config, request, id, antes, resultado);
            return resultado; // la respuesta sigue igual hacia el cliente
          }),
        ),
      ),
    );
  }

  private async leerAntes(config: AuditarConfig, id: number | null) {
    if (!id) return null;
    return this.dataSource.getRepository(config.entidad).findOneBy({ id });
  }

  private async guardar(
    config: AuditarConfig,
    request: any,
    id: number | null,
    antes: unknown,
    resultado: any,
  ) {
    try {
      const usuario = request.user as UsuarioJwt | undefined;
      const turno = await this.turnosService.obtenerAbierto();
      await this.auditoriaService.registrar({
        accion: config.accion,
        entidad: this.dataSource.getMetadata(config.entidad).tableName,
        entidadId: id ?? resultado?.id ?? null,
        antes,
        despues: resultado ?? null,
        datos: { params: request.params, body: sinSecretos(request.body) },
        usuarioId: usuario?.sub ?? null,
        usuarioNombre: usuario?.nombre ?? null,
        turnoId: turno?.id ?? null,
        ruta: `${request.method} ${request.originalUrl}`.slice(0, 200),
      });
    } catch (error) {
      // Si falla la auditoría, la acción del usuario NO se cancela: solo se avisa en la consola
      this.logger.error(`No se pudo registrar ${config.accion}: ${error}`);
    }
  }
}

// Nunca guardar contraseñas en la auditoría
function sinSecretos(body: unknown) {
  if (!body || typeof body !== 'object') return body ?? null;
  const copia: Record<string, unknown> = {
    ...(body as Record<string, unknown>),
  };
  for (const clave of Object.keys(copia)) {
    if (clave.toLowerCase().includes('password')) copia[clave] = '***';
  }
  return copia;
}
