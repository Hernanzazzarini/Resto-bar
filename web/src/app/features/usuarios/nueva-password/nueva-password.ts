import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UsuarioAdmin } from '../../../core/models/usuario.model';
import { UsuariosService } from '../../../core/services/usuarios.service';
import { mensajeError } from '../../../core/utils/mensaje-error';
import { generarPassword } from '../../../core/utils/password';

// Ventana para ponerle una contraseña nueva a un empleado (por ejemplo, si se la olvidó).
// Paso 1: se elige la contraseña. Paso 2: se muestra para copiarla y dársela.
@Component({
  selector: 'app-nueva-password',
  imports: [FormsModule],
  templateUrl: './nueva-password.html',
  styleUrl: './nueva-password.css',
})
export class NuevaPassword {
  private readonly servicio = inject(UsuariosService);

  readonly usuario = input.required<UsuarioAdmin>();
  readonly cerrar = output<void>();

  protected password = generarPassword();
  protected readonly lista = signal(false); // true = ya se guardó (paso 2)
  protected readonly copiado = signal(false);
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  generar(): void {
    this.password = generarPassword();
  }

  async guardar(): Promise<void> {
    if (this.password.length < 8) return;
    this.guardando.set(true);
    this.error.set(null);
    try {
      await this.servicio.resetearPassword(this.usuario().id, this.password);
      this.lista.set(true);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.guardando.set(false);
    }
  }

  async copiar(): Promise<void> {
    await navigator.clipboard.writeText(this.password);
    this.copiado.set(true);
    setTimeout(() => this.copiado.set(false), 2000);
  }
}
