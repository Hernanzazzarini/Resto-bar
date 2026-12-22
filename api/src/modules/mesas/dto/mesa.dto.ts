import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { FormaMesa } from '../entities/mesa.entity';

export class CrearMesaDto {
  @ApiProperty({ example: 1 })
  @IsInt({ message: 'El número de mesa debe ser un entero' })
  @Min(1)
  numero: number;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  capacidad?: number;

  @ApiPropertyOptional({ example: 'Salón' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  zona?: string;

  @ApiPropertyOptional({ example: 32 })
  @IsOptional()
  @IsInt()
  @Min(0)
  posX?: number;

  @ApiPropertyOptional({ example: 112 })
  @IsOptional()
  @IsInt()
  @Min(0)
  posY?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(40)
  ancho?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(40)
  alto?: number;

  @ApiPropertyOptional({ enum: FormaMesa, example: FormaMesa.CUADRADA })
  @IsOptional()
  @IsEnum(FormaMesa, { message: 'La forma debe ser CUADRADA o REDONDA' })
  forma?: FormaMesa;
}

export class ActualizarMesaDto extends PartialType(CrearMesaDto) {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}

// Para guardar de una vez las posiciones después de mover mesas en el croquis
export class PosicionMesaDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  id: number;

  @ApiProperty({ example: 40 })
  @IsInt()
  @Min(0)
  posX: number;

  @ApiProperty({ example: 120 })
  @IsInt()
  @Min(0)
  posY: number;
}

export class GuardarPosicionesDto {
  @ApiProperty({ type: [PosicionMesaDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PosicionMesaDto)
  posiciones: PosicionMesaDto[];
}