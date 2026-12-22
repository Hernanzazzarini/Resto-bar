import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

// Filtros para GET /api/auditoria?fecha=2026-12-11&accion=ANULAR_ITEM
export class FiltroAuditoriaDto {
  @ApiPropertyOptional({
    example: '2026-12-11',
    description: 'Día (AAAA-MM-DD)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha debe tener el formato AAAA-MM-DD' })
  fecha?: string;

  @ApiPropertyOptional({ example: 'ANULAR_ITEM' })
  @IsOptional()
  @IsString()
  accion?: string;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  usuarioId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  turnoId?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(500)
  limite?: number;
}
