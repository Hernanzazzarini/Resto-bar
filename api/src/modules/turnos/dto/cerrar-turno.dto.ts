import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CerrarTurnoDto {
  @ApiProperty({ example: 85500, description: 'Efectivo contado en caja al cerrar' })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El efectivo declarado debe ser un número' })
  @Min(0)
  efectivoDeclarado: number;

  @ApiPropertyOptional({ example: 'Faltaron $500 de cambio' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}