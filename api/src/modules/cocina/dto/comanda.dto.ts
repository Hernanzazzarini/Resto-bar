import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { EstadoComanda } from '../entities/comanda.entity';

export class CambiarEstadoComandaDto {
  @ApiProperty({
    enum: [EstadoComanda.EN_PREPARACION, EstadoComanda.LISTA],
    example: EstadoComanda.EN_PREPARACION,
  })
  @IsIn([EstadoComanda.EN_PREPARACION, EstadoComanda.LISTA], {
    message: 'El estado debe ser EN_PREPARACION o LISTA',
  })
  estado: EstadoComanda.EN_PREPARACION | EstadoComanda.LISTA;
}