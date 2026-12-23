import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UsuarioJwt } from '../interfaces/usuario-jwt.interface';

// Permite recibir el usuario logueado como parámetro de un método.
// Uso: miMetodo(@UsuarioActual() usuario: UsuarioJwt)
export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UsuarioJwt => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
