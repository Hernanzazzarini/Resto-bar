// Ayudantes de fechas en hora de Argentina (UTC-3, sin horario de verano)

// "2026-12-12" de HOY en Argentina
export function hoyArgentina(): string {
  return new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Argentina/Cordoba',
  });
}

// Inicio y fin de un día argentino, para filtrar con BETWEEN
export function rangoDelDia(fecha: string): { desde: Date; hasta: Date } {
  return {
    desde: new Date(`${fecha}T00:00:00-03:00`),
    hasta: new Date(`${fecha}T23:59:59.999-03:00`),
  };
}

export function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}
