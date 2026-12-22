import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'dueno@restobar.com' })
  @IsEmail({}, { message: 'El email no es válido' })
  email: string;

  @ApiProperty({ example: 'Cambiar1234' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  password: string;
}