import { ValueTransformer } from 'typeorm';

// PostgreSQL devuelve las columnas "numeric" como texto ("1500.00")
// para no perder decimales. Esto las convierte a número al leerlas.
export const decimalTransformer: ValueTransformer = {
  to: (valor?: number | null) => valor,
  from: (valor?: string | null) =>
    valor === null || valor === undefined ? null : Number(valor),
};
