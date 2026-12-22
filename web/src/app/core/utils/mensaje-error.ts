import { HttpErrorResponse } from '@angular/common/http';

// Convierte un error de la API en un texto para mostrar al usuario.
// NestJS responde { message: "texto" } o { message: ["texto 1", "texto 2"] }
export function mensajeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No hay conexión con el servidor. ¿Está corriendo la API?';
    }
    const mensaje = error.error?.message;
    if (Array.isArray(mensaje)) return mensaje.join('. ');
    if (typeof mensaje === 'string') return mensaje;
  }
  return 'Ocurrió un error inesperado';
}
