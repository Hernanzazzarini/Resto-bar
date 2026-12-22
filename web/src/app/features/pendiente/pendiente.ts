import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

// Pantalla provisoria: la usan las secciones que todavía no armamos.
// El título sale de "data" en app.routes.ts
@Component({
  selector: 'app-pendiente',
  template: `
    <section class="pendiente">
      <h1>{{ titulo }}</h1>
      <p>Esta pantalla la armamos en los próximos pasos.</p>
    </section>
  `,
  styles: `
    .pendiente {
      padding: 32px;
    }
    .pendiente p {
      color: var(--texto-suave);
    }
  `,
})
export class Pendiente {
  protected readonly titulo = inject(ActivatedRoute).snapshot.data['titulo'] ?? '';
}