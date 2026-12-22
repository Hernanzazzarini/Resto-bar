import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// Componente raíz: solo muestra la pantalla que corresponde a la URL
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
