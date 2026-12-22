import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DESCRIPCION_ROL, NOMBRE_ROL, Rol, UsuarioAdmin } from '../../../core/models/usuario.model';
import { UsuariosService } from '../../../core/services/usuarios.service';
import { mensajeError } from '../../../core/utils/mensaje-error';
import { generarPassword } from '../../../core/utils/password';

// Ventana para crear o editar un usuario.
// La contraseña solo se pide al CREAR (para cambiarla está "Nueva contraseña").
@Component({
  selector: 'app-form-usuario',
  imports: [FormsModule],
  templateUrl: './form-usuario.html',
  styleUrl: './form-usuario.css',
})
export class FormUsuario implements OnInit {
  private readonly servicio = inject(UsuariosService);

  readonly usuario = input<UsuarioAdmin | null>(null); // null = usuario nuevo
  readonly esUnoMismo = input(false); // editando el propio usuario: no se cambia el rol
  readonly guardado = output<{ usuario: UsuarioAdmin; password: string | null }>();
  readonly cerrar = output<void>();

  protected readonly roles: Rol[] = ['MOZO', 'COCINA', 'ENCARGADO', 'DUENO'];
  protected readonly nombreRol = NOMBRE_ROL;
  protected readonly descripcionRol = DESCRIPCION_ROL;

  // Campos del formulario
  protected nombre = '';
  protected email = '';
  protected rol: Rol = 'MOZO';
  protected password = '';
  protected readonly verPassword = signal(false);

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const u = this.usuario();
    if (u) {
      this.nombre = u.nombre;
      this.email = u.email;
      this.rol = u.rol;
    } else {
      // Usuario nuevo: se propone una contraseña al azar (se puede cambiar)
      this.password = generarPassword();
      this.verPassword.set(true);
    }
  }

  generar(): void {
    this.password = generarPassword();
    this.verPassword.set(true);
  }

  protected valido(): boolean {
    const datosOk = !!this.nombre.trim() && this.email.includes('@');
    return this.usuario() ? datosOk : datosOk && this.password.length >= 8;
  }

  async guardar(): Promise<void> {
    if (!this.valido()) return;
    this.guardando.set(true);
    this.error.set(null);
    const datos = { nombre: this.nombre.trim(), email: this.email.trim(), rol: this.rol };
    try {
      const u = this.usuario();
      if (u) {
        // Al editarse a uno mismo no se manda el rol (la API no deja cambiarlo)
        const cambios = this.esUnoMismo() ? { nombre: datos.nombre, email: datos.email } : datos;
        this.guardado.emit({
          usuario: await this.servicio.actualizar(u.id, cambios),
          password: null,
        });
      } else {
        const nuevo = await this.servicio.crear({ ...datos, password: this.password });
        // Se devuelve la contraseña para mostrarla una vez y que se la den al empleado
        this.guardado.emit({ usuario: nuevo, password: this.password });
      }
    } catch (e) {
      this.error.set(mensajeError(e)); // por ejemplo: "Ya existe un usuario con ese email"
    } finally {
      this.guardando.set(false);
    }
  }
}
