import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

export class CrearProductoDto {
  @ApiProperty({ example: 'Hamburguesa completa' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional({ example: 'Doble carne, cheddar, panceta, huevo y papas' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiProperty({ example: 9800 })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El precio debe ser un número' })
  @Min(0, { message: 'El precio no puede ser negativo' })
  precio: number;

  @ApiProperty({ example: 1, description: 'id de la categoría' })
  @IsInt({ message: 'categoriaId debe ser un número entero' })
  categoriaId: number;

  @ApiPropertyOptional({ example: 'https://mi-sitio.com/hamburguesa.jpg' })
  @IsOptional()
  @IsUrl({}, { message: 'La imagen debe ser una URL válida' })
  imagenUrl?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  disponible?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Si no se envía: true para comidas, false para bebidas',
  })
  @IsOptional()
  @IsBoolean()
  vaACocina?: boolean;
}

export class ActualizarProductoDto extends PartialType(CrearProductoDto) {}

export class CambiarDisponibilidadDto {
  @ApiProperty({ example: false })
  @IsBoolean()
  disponible: boolean;
}

// Filtros para GET /productos?categoriaId=1&disponible=true
export class FiltroProductosDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  categoriaId?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  disponible?: boolean;
}