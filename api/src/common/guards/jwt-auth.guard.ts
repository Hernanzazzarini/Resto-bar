import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { Usuario } from '../../modules/usuarios/entities/usuario.entity';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { UsuarioJwt } from '../interfaces/usuario-jwt.interface';

// Se ejecuta ANTES de cada ruta. Si la ruta no es pública,
// exige un token válido en el header: Authorization: Bearer <token>
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // ¿La ruta tiene @Public()? Entonces pasa sin token.
    const esPublica = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (esPublica) return true;

    const request = context.switchToHttp().getRequest();
    const [tipo, token] = request.headers.authorization?.split(' ') ?? [];
    if (tipo !== 'Bearer' || !token) {
      throw new UnauthorizedException('Falta iniciar sesión');
    }

    let payload: UsuarioJwt;
    try {
      // Verifica la firma y que no esté vencido
      payload = await this.jwtService.verifyAsync<UsuarioJwt>(token);
    } catch {
      throw new UnauthorizedException('Sesión inválida o vencida');
    }

    // El token dice quién es, pero el usuario pudo cambiar DESPUÉS de iniciar sesión.
    // Se consulta la base en cada pedido: si lo desactivaron, queda afuera al instante,
    // y si le cambiaron el rol, rige el rol nuevo.
    const usuario = await this.dataSource.getRepository(Usuario).findOne({
      where: { id: payload.sub },
      select: { id: true, nombre: true, email: true, rol: true, activo: true },
    });
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('Usuario desactivado');
    }

    // Queda disponible para @UsuarioActual() y para el control de roles
    request.user = {
      ...payload,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
    };
    return true;
  }
}
