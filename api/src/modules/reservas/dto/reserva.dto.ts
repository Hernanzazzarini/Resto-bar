import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CrearReservaDto {
  @ApiProperty({ example: 'Lucía' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80)
  nombre: string;

  @ApiProperty({ example: 'Pérez' })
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
    description: 'Fecha y hora (con -03:00 para hora argentina)',
  })
  @IsDateString({}, { message: 'La fecha y hora no es válida' })
  fechaHora: string;

  @ApiProperty({ example: 4 })
  @IsInt()
  @Min(1)
  @Max(50)
  personas: number;

  @ApiProperty({
    example: 4,
    description: 'id de la mesa elegida en el croquis',
  })
  @IsInt()
  mesaId: number;

  @ApiPropertyOptional({ example: 'Cumpleaños, traen torta' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  notas?: string;
}

export class ActualizarReservaDto extends PartialType(CrearReservaDto) {}

export class FiltroReservasDto {
  @ApiPropertyOptional({
    example: '2026-12-12',
    description: 'Día (por defecto, hoy)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha debe tener el formato AAAA-MM-DD' })
  fecha?: string;
}

// GET /reservas/mesas-libres?fechaHora=...&personas=4
export class MesasLibresDto {
  @ApiProperty({ example: '2026-12-12T21:30:00-03:00' })
  @IsDateString({}, { message: 'La fecha y hora no es válida' })
  fechaHora: string;

  @ApiProperty({ example: 4 })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  personas: number;
}
