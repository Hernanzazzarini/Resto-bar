import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class AbrirOrdenDto {
  @ApiProperty({ example: 7 })
  @IsInt()
  mesaId: number;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  comensales?: number;
}

export class ItemNuevoDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  productoId: number;

  @ApiProperty({ example: 2 })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad mínima es 1' })
  @Max(99)
  cantidad: number;

  @ApiPropertyOptional({ example: 'Sin cebolla' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  notas?: string;
}

export class AgregarItemsDto {
  @ApiProperty({ type: [ItemNuevoDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Hay que mandar al menos un producto' })
  @ValidateNested({ each: true })
  @Type(() => ItemNuevoDto)
  items: ItemNuevoDto[];
}

export class ActualizarItemDto {
  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(99)
  cantidad?: number;

  @ApiPropertyOptional({ example: 'Bien cocida' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  notas?: string;
}

export class AnularDto {
  @ApiProperty({ example: 'El cliente cambió de idea' })
  @IsNotEmpty({ message: 'El motivo es obligatorio' })
  @MaxLength(200, { message: 'El motivo puede tener hasta 200 caracteres' })
  motivo: string;
}