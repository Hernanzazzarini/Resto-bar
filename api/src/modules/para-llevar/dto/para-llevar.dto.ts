import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ItemNuevoDto } from '../../ordenes/dto/orden.dto';

// El cliente pidió por WhatsApp: el encargado carga quién es, a qué hora retira y qué pidió
export class CrearParaLlevarDto {
  @ApiProperty({ example: 'Ana' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80)
  nombre: string;

  @ApiProperty({ example: 'García' })
  @IsNotEmpty({ message: 'El apellido es obligatorio' })
  @MaxLength(80)
  apellido: string;

  @ApiPropertyOptional({ example: '3434123456' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;

  @ApiProperty({
    example: '2026-12-12T21:30:00-03:00',
    description: 'A qué hora pasa a retirar',
  })
  @IsDateString({}, { message: 'La hora de retiro no es válida' })
  horaRetiro: string;

  @ApiProperty({ type: [ItemNuevoDto] })
  @IsArray()
  @ArrayMinSize(1, {
    message: 'El pedido tiene que tener al menos un producto',
  })
  @ValidateNested({ each: true })
  @Type(() => ItemNuevoDto)
  items: ItemNuevoDto[];
}

export class FiltroParaLlevarDto {
  @ApiPropertyOptional({
    example: '2026-12-12',
    description: 'Día (por defecto, hoy)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha debe tener el formato AAAA-MM-DD' })
  fecha?: string;
}
