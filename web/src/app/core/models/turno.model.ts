export interface Turno {
  id: number;
  estado: 'ABIERTO' | 'CERRADO';
  montoInicial: number;
  abiertoEn: string;
  abiertoPor: { nombre: string } | null;
  // Se completan al cerrar el turno
  cerradoEn: string | null;
  cerradoPor: { nombre: string } | null;
  efectivoEsperado: number | null; // caja inicial + efectivo cobrado
  efectivoDeclarado: number | null; // lo que se contó en la caja
  diferencia: number | null; // declarado - esperado (negativo = faltante)
  observaciones: string | null;
}
