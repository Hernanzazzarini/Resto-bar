// Lo que devuelve GET /api/public/carta/:qrToken (sin login).
// Solo trae lo que el cliente necesita ver: nada de ids, costos ni productos agotados.

export interface ProductoPublico {
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagenUrl: string | null;
}

export interface CategoriaPublica {
  nombre: string;
  tipo: 'COMIDA' | 'BEBIDA';
  productos: ProductoPublico[];
}

export interface CartaPublica {
  local: { nombre: string };
  mesa: { numero: number };
  categorias: CategoriaPublica[];
}
