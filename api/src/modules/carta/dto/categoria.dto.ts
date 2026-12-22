import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsInt, IsNotEmpty, IsOptional, MaxLength, Min } from 'class-validator';
import { TipoCategoria } from '../entities/categoria.entity';

export class CrearCategoriaDto {
  @ApiProperty({ example: 'Hamburguesas' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80)
  nombre: string;

  @ApiProperty({ enum: TipoCategoria, example: TipoCategoria.COMIDA })
  @IsEnum(TipoCategoria, { message: 'El tipo debe ser COMIDA o BEBIDA' })
  tipo: TipoCategoria;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  orden?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}

// PartialType: los mismos campos pero todos opcionales (para editar)
export class ActualizarCategoriaDto extends PartialType(CrearCategoriaDto) {}