import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../core/auth/auth.service';
import { NOMBRE_ROL, Rol, UsuarioAdmin } from '../../core/models/usuario.model';
import { UsuariosService } from '../../core/services/usuarios.service';
import { mensajeError } from '../../core/utils/mensaje-error';
import { FormUsuario } from './form-usuario/form-usuario';
import { NuevaPassword } from './nueva-password/nueva-password';

// Orden en que se muestran los roles en la lista
const ORDEN_ROL: Record<Rol, number> = { DUENO: 0, ENCARGADO: 1, MOZO: 2, COCINA: 3 };

// Pantalla "Usuarios" (solo el dueño): crear, editar, desactivar y resetear contraseñas.
// Los usuarios no se borran: se desactivan, así no se pierde quién hizo cada venta.
@Component({
  selector: 'app-usuarios',
  imports: [DatePipe, FormUsuario, NuevaPassword],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.css',
})
export class Usuarios implements OnInit {
  private readonly servicio = inject(UsuariosService);
  protected readonly miId = inject(AuthService).usuario()?.id;
  protected readonly nombreRol = NOMBRE_ROL;

  protected readonly usuarios = signal<UsuarioAdmin[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly verInactivos = signal(false);
  protected readonly trabajando = signal<number | null>(null);

  // Ventanas
  protected readonly formulario = signal<{ usuario: UsuarioAdmin | null } | null>(null);
  protected readonly resetear = signal<UsuarioAdmin | null>(null);
  protected readonly confirmarDesactivar = signal<UsuarioAdmin | null>(null);
  protected readonly recienCreado = signal<{ usuario: UsuarioAdmin; password: string } | null>(
    null,
  );
  protected readonly copiado = signal(false);

  // La lista: primero los activos, ordenados por rol y nombre
  protected readonly lista = computed(() =>
    this.usuarios()
      .filter((u) => u.activo || this.verInactivos())
      .sort(
        (a, b) =>
          Number(b.activo) - Number(a.activo) ||
          ORDEN_ROL[a.rol] - ORDEN_ROL[b.rol] ||
          a.nombre.localeCompare(b.nombre),
      ),
  );

  protected readonly inactivos = computed(() => this.usuarios().filter((u) => !u.activo).length);

  // Cuántos activos hay de cada rol: "2 mozos · 1 cocina…"
  protected readonly resumen = computed(() => {
    const activos = this.usuarios().filter((u) => u.activo);
    return (['DUENO', 'ENCARGADO', 'MOZO', 'COCINA'] as Rol[])
      .map((rol) => ({ rol, cantidad: activos.filter((u) => u.rol === rol).length }))
      .filter((r) => r.cantidad > 0);
  });

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      this.usuarios.set(await this.servicio.listar());
      this.error.set(null);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  // Iniciales para el circulito: "Martín Ríos" -> "MR"
  protected iniciales(nombre: string): string {
    return nombre
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }

  // ---------- Acciones ----------

  alGuardar(resultado: { usuario: UsuarioAdmin; password: string | null }): void {
    this.formulario.set(null);
    if (resultado.password) {
      // Usuario nuevo: se muestran sus datos para entregárselos
      this.recienCreado.set({ usuario: resultado.usuario, password: resultado.password });
    } else {
      this.mostrarAviso(`${resultado.usuario.nombre}: cambios guardados.`);
    }
    this.cargar();
  }

  async cambiarActivo(usuario: UsuarioAdmin, activo: boolean): Promise<void> {
    this.confirmarDesactivar.set(null);
    this.trabajando.set(usuario.id);
    this.error.set(null);
    try {
      await this.servicio.actualizar(usuario.id, { activo });
      this.mostrarAviso(
        activo
          ? `${usuario.nombre} puede volver a entrar.`
          : `${usuario.nombre} ya no puede entrar al sistema.`,
      );
      await this.cargar();
    } catch (e) {
      this.error.set(mensajeError(e)); // por ejemplo: "Tiene que quedar al menos un dueño activo"
    } finally {
      this.trabajando.set(null);
    }
  }

  async copiarPassword(password: string): Promise<void> {
    await navigator.clipboard.writeText(password);
    this.copiado.set(true);
    setTimeout(() => this.copiado.set(false), 2000);
  }

  private mostrarAviso(texto: string): void {
    this.aviso.set(texto);
    setTimeout(() => {
      if (this.aviso() === texto) this.aviso.set(null);
    }, 4000);
  }
}
