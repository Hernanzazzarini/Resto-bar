import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { MedioPago } from '../entities/pago.entity';

export class EmitirTicketDto {
  @ApiPropertyOptional({
    example: 0,
    description: 'Descuento en pesos (opcional)',
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'El descuento no puede ser negativo' })
  descuento?: number;
}

export class PagoDto {
  @ApiProperty({ enum: MedioPago, example: MedioPago.EFECTIVO })
  @IsEnum(MedioPago, { message: 'Medio de pago inválido' })
  medio: MedioPago;

  @ApiProperty({ example: 20000 })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El monto debe ser un número' })
  @Min(0.01, { message: 'El monto debe ser mayor a 0' })
  monto: number;
}

export class RegistrarPagosDto {
  @ApiProperty({ type: [PagoDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Hay que mandar al menos un pago' })
  @ValidateNested({ each: true })
  @Type(() => PagoDto)
  pagos: PagoDto[];
}

export class AnularTicketDto {
  @ApiProperty({ example: 'Se emitió con un producto de más' })
  @IsNotEmpty({ message: 'El motivo es obligatorio' })
  @MaxLength(200, { message: 'El motivo puede tener hasta 200 caracteres' })
  motivo: string;
}

export class FechaDto {
  @ApiPropertyOptional({
    example: '2026-12-12',
    description: 'Día (AAAA-MM-DD). Por defecto, hoy',
  })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha debe tener el formato AAAA-MM-DD' })
  fecha?: string;
}
