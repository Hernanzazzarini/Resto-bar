import { Injectable } from '@nestjs/common';
import { TiempoRealGateway } from './tiempo-real.gateway';
import { EVENTOS, SALAS } from './eventos';
import { Mesa } from '../mesas/entities/mesa.entity';
import { Orden } from '../ordenes/entities/orden.entity';
import { Turno } from '../turnos/entities/turno.entity';
import type { ComandaVista } from '../cocina/comanda-vista';

// Los demás servicios llaman a estos métodos para avisar cambios.
// Así no necesitan saber nada de WebSocket.
@Injectable()
export class TiempoRealService {
  constructor(private readonly gateway: TiempoRealGateway) {}

  mesaCambio(mesa: Pick<Mesa, 'id' | 'numero' | 'estado'>) {
    this.gateway.server
      .to(SALAS.SALON)
      .emit(EVENTOS.MESA_ESTADO, { mesaId: mesa.id, numero: mesa.numero, estado: mesa.estado });
  }

  ordenActualizada(orden: Orden) {
    this.gateway.server.to(SALAS.SALON).emit(EVENTOS.ORDEN_ACTUALIZADA, orden);
  }

  turnoCambio(turno: Turno | null) {
    // Lo reciben todas las pantallas (salón y cocina)
    this.gateway.server
      .to([SALAS.SALON, SALAS.COCINA])
      .emit(EVENTOS.TURNO_CAMBIO, { turno });
  }

  // Llega una comanda nueva: solo a la pantalla de cocina
  comandaNueva(comanda: ComandaVista) {
    this.gateway.server.to(SALAS.COCINA).emit(EVENTOS.COMANDA_NUEVA, comanda);
  }

  // Una comanda cambió de estado: la cocina mueve la tarjeta y el salón se entera
  comandaEstado(comanda: ComandaVista) {
    this.gateway.server
      .to([SALAS.COCINA, SALAS.SALON])
      .emit(EVENTOS.COMANDA_ESTADO, comanda);
  }

  // El aviso "pedido listo" para los mozos
  comandaLista(comanda: ComandaVista) {
    this.gateway.server.to(SALAS.SALON).emit(EVENTOS.COMANDA_LISTA, comanda);
  }
}