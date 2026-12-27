import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Rol } from '../enums/rol.enum';
import { UsuarioJwt } from '../interfaces/usuario-jwt.interface';

// Se ejecuta DESPUÉS de JwtAuthGuard. Si la ruta tiene @Roles(...),
// revisa que el usuario logueado tenga uno de esos roles.
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const rolesPermitidos = this.reflector.getAllAndOverride<Rol[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    // Sin @Roles: alcanza con estar logueado
    if (!rolesPermitidos || rolesPermitidos.length === 0) return true;

    const usuario: UsuarioJwt | undefined = context
      .switchToHttp()
      .getRequest().user;
    if (!usuario || !rolesPermitidos.includes(usuario.rol)) {
      throw new ForbiddenException('No tenés permiso para esta acción');
    }
    return true;
  }
}
