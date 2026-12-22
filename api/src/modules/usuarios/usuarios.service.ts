import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Usuario } from './entities/usuario.entity';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto';
import { Rol } from '../../common/enums/rol.enum';

@Injectable()
export class UsuariosService {
  constructor(
    // El "repositorio" es el objeto que habla con la tabla usuarios
    @InjectRepository(Usuario)
    private readonly usuariosRepo: Repository<Usuario>,
  ) {}

  async crear(dto: CrearUsuarioDto): Promise<Usuario> {
    const email = dto.email.toLowerCase().trim();

    const existe = await this.usuariosRepo.findOne({ where: { email } });
    if (existe) {
      throw new ConflictException('Ya existe un usuario con ese email');
    }

    // Nunca se guarda la contraseña: se guarda su "hash" (irreversible)
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const usuario = this.usuariosRepo.create({
      nombre: dto.nombre.trim(),
      email,
      rol: dto.rol,
      passwordHash,
    });
    const guardado = await this.usuariosRepo.save(usuario);
    return this.buscarPorId(guardado.id); // lo devuelve sin el hash
  }

  listar(): Promise<Usuario[]> {
    return this.usuariosRepo.find({ order: { nombre: 'ASC' } });
  }

  async buscarPorId(id: number): Promise<Usuario> {
    const usuario = await this.usuariosRepo.findOne({ where: { id } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    return usuario;
  }
  // Editar nombre, email, rol o activar / desactivar.
  // quienEdita = el id del dueño que está haciendo el cambio (sale del token)
  async actualizar(
    id: number,
    dto: ActualizarUsuarioDto,
    quienEdita: number,
  ): Promise<Usuario> {
    const usuario = await this.buscarPorId(id);

    // Uno mismo no puede quitarse el rol de dueño ni desactivarse:
    // así nunca se queda el sistema sin nadie que lo administre
    if (id === quienEdita) {
      if (dto.activo === false) {
        throw new BadRequestException('No podés desactivar tu propio usuario');
      }
      if (dto.rol !== undefined && dto.rol !== usuario.rol) {
        throw new BadRequestException('No podés cambiar tu propio rol');
      }
    }

    // El email no se puede repetir
    if (dto.email !== undefined) {
      const email = dto.email.toLowerCase().trim();
      const otro = await this.usuariosRepo.findOne({ where: { email } });
      if (otro && otro.id !== id) {
        throw new ConflictException('Ya existe un usuario con ese email');
      }
      usuario.email = email;
    }

    // Siempre tiene que quedar al menos un dueño activo
    const dejaDeSerDueno =
      usuario.rol === Rol.DUENO &&
      usuario.activo &&
      (dto.activo === false ||
        (dto.rol !== undefined && dto.rol !== Rol.DUENO));
    if (dejaDeSerDueno) {
      const duenosActivos = await this.usuariosRepo.count({
        where: { rol: Rol.DUENO, activo: true },
      });
      if (duenosActivos <= 1) {
        throw new BadRequestException(
          'Tiene que quedar al menos un dueño activo',
        );
      }
    }

    if (dto.nombre !== undefined) usuario.nombre = dto.nombre.trim();
    if (dto.rol !== undefined) usuario.rol = dto.rol;
    if (dto.activo !== undefined) usuario.activo = dto.activo;
    await this.usuariosRepo.save(usuario);
    return this.buscarPorId(id);
  }

  // El dueño le pone una contraseña nueva a un empleado
  async resetearPassword(id: number, password: string): Promise<Usuario> {
    await this.buscarPorId(id); // 404 si no existe
    const passwordHash = await bcrypt.hash(password, 10);
    await this.usuariosRepo.update(id, { passwordHash });
    return this.buscarPorId(id);
  }

  // Cada usuario cambia su propia contraseña: tiene que saber la actual
  async cambiarMiPassword(
    id: number,
    actual: string,
    nueva: string,
  ): Promise<void> {
    const usuario = await this.usuariosRepo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id })
      .getOne();
    if (!usuario || !(await bcrypt.compare(actual, usuario.passwordHash))) {
      // 400 y no 401: un 401 haría que Angular cierre la sesión
      throw new BadRequestException('La contraseña actual no es correcta');
    }
    if (actual === nueva) {
      throw new BadRequestException(
        'La contraseña nueva tiene que ser distinta de la actual',
      );
    }
    await this.usuariosRepo.update(id, {
      passwordHash: await bcrypt.hash(nueva, 10),
    });
  }

  // Lo usa el login (Parte B): trae también el hash para comparar la contraseña
  buscarParaLogin(email: string): Promise<Usuario | null> {
    return this.usuariosRepo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: email.toLowerCase().trim() })
      .getOne();
  }
}
