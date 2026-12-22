import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, MaxLength, MinLength } from 'class-validator';
import { Rol } from '../../../common/enums/rol.enum';

// Define qué datos hay que mandar para crear un usuario y los valida.
export class CrearUsuarioDto {
  @ApiProperty({ example: 'Martín Ríos' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(100)
  nombre: string;

  @ApiProperty({ example: 'martin@restobar.com' })
  @IsEmail({}, { message: 'El email no es válido' })
  email: string;

  @ApiProperty({ example: 'Clave1234' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password: string;

  @ApiProperty({ enum: Rol, example: Rol.ENCARGADO })
  @IsEnum(Rol, { message: 'Rol inválido' })
  rol: Rol;
}