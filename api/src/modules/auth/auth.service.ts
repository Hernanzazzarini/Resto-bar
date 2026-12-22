import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsuariosService } from '../usuarios/usuarios.service';
import { LoginDto } from './dto/login.dto';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const usuario = await this.usuariosService.buscarParaLogin(dto.email);

    // Mismo mensaje si falla el email o la contraseña:
    // así no se puede averiguar qué emails existen.
    const passwordOk = usuario
      ? await bcrypt.compare(dto.password, usuario.passwordHash)
      : false;
    if (!usuario || !passwordOk) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }
    if (!usuario.activo) {
      throw new UnauthorizedException('Usuario desactivado');
    }

    const payload: UsuarioJwt = {
      sub: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
      },
    };
  }

  cambiarMiPassword(usuarioId: number, actual: string, nueva: string) {
    return this.usuariosService.cambiarMiPassword(usuarioId, actual, nueva);
  }

  // Devuelve los datos actualizados del usuario logueado
  perfil(usuarioId: number) {
    return this.usuariosService.buscarPorId(usuarioId);
  }
}
