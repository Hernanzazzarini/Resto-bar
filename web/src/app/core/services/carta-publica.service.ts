import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CartaPublica } from '../models/carta-publica.model';

// La carta que ve el cliente al escanear el QR de la mesa.
// Es una ruta pública de la API: no necesita login.
@Injectable({ providedIn: 'root' })
export class CartaPublicaService {
  private readonly http = inject(HttpClient);

  // GET /api/public/carta/<código del QR>
  deMesa(qrToken: string): Promise<CartaPublica> {
    return firstValueFrom(
      this.http.get<CartaPublica>(`/api/public/carta/${encodeURIComponent(qrToken)}`),
    );
  }
}
