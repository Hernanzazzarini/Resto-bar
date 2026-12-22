import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from './entities/usuario.entity';
import { UsuariosService } from './usuarios.service';
import { UsuariosController } from './usuarios.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario])], // habilita el repositorio de Usuario
  controllers: [UsuariosController],
  providers: [UsuariosService],
  exports: [UsuariosService], // para que el módulo de login (Parte B) lo pueda usar
})
export class UsuariosModule {}