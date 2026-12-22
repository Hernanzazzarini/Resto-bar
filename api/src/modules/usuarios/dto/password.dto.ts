import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator';

// El dueño le pone una contraseña nueva a un empleado (por ejemplo, si se la olvidó)
export class ResetearPasswordDto {
  @ApiProperty({ example: 'Nueva1234' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72, { message: 'La contraseña es demasiado larga' })
  password: string;
}

// Cada usuario cambia SU propia contraseña (tiene que saber la actual)
export class CambiarMiPasswordDto {
  @ApiProperty({ example: 'Clave1234' })
  @IsNotEmpty({ message: 'Escribí tu contraseña actual' })
  actual: string;

  @ApiProperty({ example: 'MiClaveNueva99' })
  @MinLength(8, {
    message: 'La contraseña nueva debe tener al menos 8 caracteres',
  })
  @MaxLength(72, { message: 'La contraseña es demasiado larga' })
  nueva: string;
}
