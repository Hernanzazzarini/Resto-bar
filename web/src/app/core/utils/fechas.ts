// La fecha de hoy en Argentina, como "2026-12-13" (el formato que usa la API).
// Se arma con las partes sueltas (año, mes, día) porque cada navegador
// formatea las fechas distinto: Safari, por ejemplo, puede devolver "13/12/2026".
export function hoyArgentina(): string {
  const partes = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${parte('year')}-${parte('month')}-${parte('day')}`;
}

// "2026-12-13" + 1 -> "2026-12-14" (sirve para los botones "día anterior / siguiente")
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`); // al mediodía, para no tener problemas de horario
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

// "2026-12-13" + "21:30" -> "2026-12-13T21:30:00-03:00" (lo que espera la API)
export function fechaHoraArgentina(fecha: string, hora: string): string {
  return `${fecha}T${hora}:00-03:00`;
}

// Una fecha de la API -> sus partes en hora argentina: { fecha: "2026-12-13", hora: "21:30" }
export function partesArgentina(iso: string): { fecha: string; hora: string } {
  const partes = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '';
  return {
    fecha: `${parte('year')}-${parte('month')}-${parte('day')}`,
    hora: `${parte('hour')}:${parte('minute')}`,
  };
}
