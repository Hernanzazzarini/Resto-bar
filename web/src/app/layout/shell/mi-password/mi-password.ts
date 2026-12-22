import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { mensajeError } from '../../../core/utils/mensaje-error';

// Ventana para que CUALQUIER usuario cambie su propia contraseña.
// Pide la actual (para que nadie la cambie con la sesión abierta de otro)
// y la nueva dos veces (para no equivocarse al escribirla).
@Component({
  selector: 'app-mi-password',
  imports: [FormsModule],
  templateUrl: './mi-password.html',
  styleUrl: './mi-password.css',
})
export class MiPassword {
  private readonly auth = inject(AuthService);
  readonly cerrar = output<void>();

  protected actual = '';
  protected nueva = '';
  protected repetir = '';

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly listo = signal(false);

  protected noCoinciden(): boolean {
    return this.repetir.length > 0 && this.nueva !== this.repetir;
  }

  protected valido(): boolean {
    return !!this.actual && this.nueva.length >= 8 && this.nueva === this.repetir;
  }

  async guardar(): Promise<void> {
    if (!this.valido()) return;
    this.guardando.set(true);
    this.error.set(null);
    try {
      await this.auth.cambiarMiPassword(this.actual, this.nueva);
      this.listo.set(true);
    } catch (e) {
      this.error.set(mensajeError(e)); // por ejemplo: "La contraseña actual no es correcta"
    } finally {
      this.guardando.set(false);
    }
  }
}
