import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { Usuario } from '../usuarios/entities/usuario.entity';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Rol } from '../../common/enums/rol.enum';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { SALAS } from './eventos';

// Servidor de WebSocket en ws://localhost:3000/tiempo-real
// Las pantallas se conectan una vez y quedan escuchando: la API les "empuja"
// los cambios sin que tengan que preguntar a cada rato.
@WebSocketGateway({
  namespace: 'tiempo-real',
  // El acceso real lo controla el token (abajo), por eso se acepta cualquier origen
  cors: { origin: true, credentials: true },
})
export class TiempoRealGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger('TiempoReal');

  constructor(
    private readonly jwtService: JwtService,
    private readonly dataSource: DataSource,
  ) {}

  // Se ejecuta cada vez que una pantalla se conecta
  async handleConnection(cliente: Socket) {
    try {
      // Angular manda el mismo token del login: io(url, { auth: { token } })
      const token = cliente.handshake.auth?.token as string | undefined;
      if (!token) throw new Error('sin token');

      const payload = await this.jwtService.verifyAsync<UsuarioJwt>(token);

      // Igual que en la API: un usuario desactivado no se puede conectar,
      // y el rol que vale es el que tiene hoy en la base
      const actual = await this.dataSource
        .getRepository(Usuario)
        .findOne({
          where: { id: payload.sub },
          select: { id: true, rol: true, activo: true },
        });
      if (!actual?.activo) throw new Error('usuario desactivado');
      const usuario: UsuarioJwt = { ...payload, rol: actual.rol };
      cliente.data.usuario = usuario;

      // Cada pantalla entra a la "sala" que le corresponde según el rol
      if (usuario.rol === Rol.COCINA) {
        await cliente.join(SALAS.COCINA);
      } else {
        await cliente.join(SALAS.SALON);
        // Dueño y encargado también pueden mirar la pantalla de cocina
        if (usuario.rol === Rol.DUENO || usuario.rol === Rol.ENCARGADO) {
          await cliente.join(SALAS.COCINA);
        }
      }
      this.logger.log(`Conectado: ${usuario.nombre} (${usuario.rol})`);
    } catch {
      // Token inválido o vencido: se lo desconecta
      cliente.emit('error', { message: 'Sesión inválida o vencida' });
      cliente.disconnect(true);
    }
  }

  handleDisconnect(cliente: Socket) {
    const usuario = cliente.data.usuario as UsuarioJwt | undefined;
    if (usuario) this.logger.log(`Desconectado: ${usuario.nombre}`);
  }
}
