import { Pipe, PipeTransform } from '@angular/core';

const formato = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

// Muestra un importe con formato argentino. Uso en el HTML: {{ 34500 | precio }} -> "$ 34.500"
// Los negativos se muestran "− $ 500" (por ejemplo, un faltante de caja)
@Pipe({ name: 'precio' })
export class PrecioPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    const numero = valor ?? 0;
    return `${numero < 0 ? '− ' : ''}$ ${formato.format(Math.abs(numero))}`;
  }
}
