export type TipoCategoria = 'COMIDA' | 'BEBIDA';

// Una categoría de la carta: "Hamburguesas", "Cervezas", "Postres"...
export interface Categoria {
  id: number;
  nombre: string;
  tipo: TipoCategoria;
  orden: number; // posición en la carta: 1 va primero
  activa: boolean; // false = oculta (no se borra)
}

// Un producto de la carta (GET /api/productos)
export interface Producto {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagenUrl: string | null;
  disponible: boolean; // false = agotado
  vaACocina: boolean; // true = se prepara en cocina (comidas)
  categoriaId: number;
  categoria: Categoria;
}

// Lo que se manda para crear o editar una categoría
export interface DatosCategoria {
  nombre: string;
  tipo: TipoCategoria;
  orden: number;
  activa: boolean;
}

// Lo que se manda para crear o editar un producto
export interface DatosProducto {
  nombre: string;
  descripcion?: string;
  precio: number;
  categoriaId: number;
  imagenUrl?: string;
  disponible: boolean;
  vaACocina: boolean;
}