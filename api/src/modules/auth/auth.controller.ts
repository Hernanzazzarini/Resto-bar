import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { CambiarMiPasswordDto } from '../usuarios/dto/password.dto';
import { Public } from '../../common/decorators/public.decorator';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /api/auth/login -> devuelve el token
  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // GET /api/auth/me -> quién soy (requiere token)
  @ApiBearerAuth()
  @Get('me')
  me(@UsuarioActual() usuario: UsuarioJwt) {
    return this.authService.perfil(usuario.sub);
  }
  // PATCH /api/auth/mi-password -> cualquier usuario cambia SU contraseña
  @ApiBearerAuth()
  @Patch('mi-password')
  @HttpCode(204)
  async cambiarMiPassword(
    @UsuarioActual() usuario: UsuarioJwt,
    @Body() dto: CambiarMiPasswordDto,
  ): Promise<void> {
    await this.authService.cambiarMiPassword(
      usuario.sub,
      dto.actual,
      dto.nueva,
    );
  }
}
