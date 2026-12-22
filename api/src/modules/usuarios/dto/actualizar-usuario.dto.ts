import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CrearUsuarioDto } from './crear-usuario.dto';

// Para editar: los mismos campos que al crear (todos opcionales) MENOS la contraseña,
// que se cambia aparte. Además se puede activar / desactivar.
export class ActualizarUsuarioDto extends PartialType(
  OmitType(CrearUsuarioDto, ['password']),
) {
  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean({ message: 'activo debe ser true o false' })
  activo?: boolean;
}
