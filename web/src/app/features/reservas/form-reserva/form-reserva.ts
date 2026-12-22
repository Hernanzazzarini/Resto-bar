import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Mesa } from '../../../core/models/mesa.model';
import { Reserva } from '../../../core/models/reserva.model';
import { ReservasService } from '../../../core/services/reservas.service';
import { fechaHoraArgentina, hoyArgentina, partesArgentina } from '../../../core/utils/fechas';
import { mensajeError } from '../../../core/utils/mensaje-error';

// Ventana para cargar o editar una reserva que llegó por WhatsApp.
// Al completar día, hora y personas, muestra SOLO las mesas libres para ese horario.
@Component({
  selector: 'app-form-reserva',
  imports: [FormsModule],
  templateUrl: './form-reserva.html',
  styleUrl: './form-reserva.css',
})
export class FormReserva implements OnInit {
  private readonly reservas = inject(ReservasService);

  readonly reserva = input<Reserva | null>(null); // null = reserva nueva
  readonly fechaInicial = input(hoyArgentina());
  readonly guardada = output<Reserva>();
  readonly cerrar = output<void>();

  protected readonly hoy = hoyArgentina();

  // Campos
  protected nombre = '';
  protected apellido = '';
  protected telefono = '';
  protected fecha = '';
  protected hora = '';
  protected personas = 2;
  protected notas = '';
  protected readonly mesaId = signal<number | null>(null);

  protected readonly mesas = signal<Mesa[]>([]);
  protected readonly buscando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const r = this.reserva();
    if (r) {
      // Editar: se completan los campos con la reserva
      const { fecha, hora } = partesArgentina(r.fechaHora);
      Object.assign(this, {
        nombre: r.nombre,
        apellido: r.apellido,
        telefono: r.telefono ?? '',
        fecha,
        hora,
        personas: r.personas,
        notas: r.notas ?? '',
      });
      this.mesaId.set(r.mesaId);
    } else {
      this.fecha = this.fechaInicial();
      this.hora = '21:00';
    }
    this.buscarMesas();
  }

  // Se llama cada vez que cambia el día, la hora o la cantidad de personas
  async buscarMesas(): Promise<void> {
    if (!this.fecha || !this.hora || !(this.personas >= 1)) return;
    this.buscando.set(true);
    try {
      const libres = await this.reservas.mesasLibres(
        fechaHoraArgentina(this.fecha, this.hora),
        this.personas,
      );
      // Al editar, la mesa actual "choca" con su propia reserva: se agrega igual a la lista
      const actual = this.reserva()?.mesa;
      if (actual && actual.capacidad >= this.personas && !libres.some((m) => m.id === actual.id)) {
        libres.unshift(actual);
      }
      this.mesas.set(libres);
      // Si la mesa elegida ya no sirve (por ejemplo, cambió la cantidad de personas), se deselecciona
      if (!libres.some((m) => m.id === this.mesaId())) this.mesaId.set(null);
      this.error.set(null);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.buscando.set(false);
    }
  }

  protected valido(): boolean {
    return (
      !!this.nombre.trim() &&
      !!this.apellido.trim() &&
      !!this.fecha &&
      !!this.hora &&
      this.personas >= 1 &&
      this.mesaId() !== null
    );
  }

  async guardar(): Promise<void> {
    if (!this.valido()) return;
    this.guardando.set(true);
    this.error.set(null);
    const datos = {
      nombre: this.nombre.trim(),
      apellido: this.apellido.trim(),
      telefono: this.telefono.trim() || undefined,
      fechaHora: fechaHoraArgentina(this.fecha, this.hora),
      personas: Number(this.personas),
      mesaId: this.mesaId()!,
      notas: this.notas.trim() || undefined,
    };
    try {
      const r = this.reserva();
      this.guardada.emit(
        r ? await this.reservas.actualizar(r.id, datos) : await this.reservas.crear(datos),
      );
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.guardando.set(false);
    }
  }
}
