import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Min } from 'class-validator';

export class AbrirTurnoDto {
  @ApiProperty({ example: 20000, description: 'Efectivo en caja al empezar' })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El monto inicial debe ser un número' })
  @Min(0, { message: 'El monto inicial no puede ser negativo' })
  montoInicial: number;
}