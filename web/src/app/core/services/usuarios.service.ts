import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { DatosUsuario, UsuarioAdmin } from '../models/usuario.model';

// Pantalla "Usuarios" (solo el dueño)
@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);

  listar(): Promise<UsuarioAdmin[]> {
    return firstValueFrom(this.http.get<UsuarioAdmin[]>('/api/usuarios'));
  }

  crear(datos: DatosUsuario): Promise<UsuarioAdmin> {
    return firstValueFrom(this.http.post<UsuarioAdmin>('/api/usuarios', datos));
  }

  // Editar nombre, email, rol, o activar / desactivar ({ activo: false })
  actualizar(
    id: number,
    datos: Partial<Omit<DatosUsuario, 'password'>> & { activo?: boolean },
  ): Promise<UsuarioAdmin> {
    return firstValueFrom(this.http.patch<UsuarioAdmin>(`/api/usuarios/${id}`, datos));
  }

  // El dueño le pone una contraseña nueva a un empleado
  resetearPassword(id: number, password: string): Promise<UsuarioAdmin> {
    return firstValueFrom(
      this.http.post<UsuarioAdmin>(`/api/usuarios/${id}/password`, { password }),
    );
  }
}
