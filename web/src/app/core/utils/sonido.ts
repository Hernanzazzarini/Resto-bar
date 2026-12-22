// Sonidos cortos generados por el navegador (no hace falta ningún archivo de audio).
//
// Los navegadores NO dejan reproducir sonido hasta que el usuario toca algo en la página.
// Por eso la cocina tiene un botón "Activar sonido": ese toque habilita el audio.

let contexto: AudioContext | null = null;

// Se llama desde un clic del usuario (botón "Activar sonido")
export async function activarSonido(): Promise<boolean> {
  contexto ??= new AudioContext();
  await contexto.resume();
  return contexto.state === 'running';
}

export function sonidoActivo(): boolean {
  return contexto?.state === 'running';
}

// "aviso": un "ding" (pedido listo, para el mozo)
// "nuevo": dos "dings" seguidos (llegó un pedido a la cocina)
export function sonar(tipo: 'aviso' | 'nuevo' = 'aviso'): void {
  try {
    contexto ??= new AudioContext();
    const notas = tipo === 'nuevo' ? [660, 880] : [880];
    notas.forEach((frecuencia, i) => tocarNota(contexto!, frecuencia, i * 0.25));
  } catch {
    // Si el navegador no permite sonido, no pasa nada: el aviso igual se ve
  }
}

function tocarNota(audio: AudioContext, frecuencia: number, retraso: number): void {
  const inicio = audio.currentTime + retraso;
  const nota = audio.createOscillator();
  const volumen = audio.createGain();
  nota.frequency.value = frecuencia;
  volumen.gain.setValueAtTime(0.25, inicio);
  volumen.gain.exponentialRampToValueAtTime(0.001, inicio + 0.5);
  nota.connect(volumen).connect(audio.destination);
  nota.start(inicio);
  nota.stop(inicio + 0.5);
}
