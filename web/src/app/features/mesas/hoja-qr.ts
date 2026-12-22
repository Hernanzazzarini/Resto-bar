// Arma la hoja para imprimir los QR: una tarjeta por mesa, para recortar.
// Las imágenes van adentro del HTML (como texto "data:image/png;base64,...")
// porque la hoja se imprime en un marco aparte que no tiene el token de login.

export interface TarjetaQr {
  numero: number;
  zona: string;
  imagen: Blob; // el PNG que devuelve la API
}

// Convierte la imagen en texto para poder meterla en el HTML
function aTexto(imagen: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result as string);
    lector.onerror = () => reject(lector.error);
    lector.readAsDataURL(imagen);
  });
}

export async function hojaDeQrs(tarjetas: TarjetaQr[]): Promise<string> {
  const imagenes = await Promise.all(tarjetas.map((t) => aTexto(t.imagen)));
  const html = tarjetas
    .map(
      (t, i) => `
        <div class="tarjeta">
          <div class="mesa">Mesa ${t.numero}</div>
          <img src="${imagenes[i]}" alt="QR de la mesa ${t.numero}" />
          <div class="texto">Escaneá el código y mirá la carta</div>
          <div class="zona">${t.zona}</div>
        </div>`,
    )
    .join('');

  return `<!DOCTYPE html>
  <html lang="es">
  <head>
  <meta charset="utf-8" />
  <title>Códigos QR de las mesas</title>
  <style>
    @page { size: A4; margin: 12mm; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; }
    .hoja { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; }
    .tarjeta {
      display: flex; flex-direction: column; align-items: center; gap: 2mm;
      padding: 6mm; border: 1px dashed #999; border-radius: 4mm;
      break-inside: avoid;
    }
    .mesa { font-size: 26pt; font-weight: bold; }
    img { width: 55mm; height: 55mm; }
    .texto { font-size: 12pt; }
    .zona { font-size: 9pt; color: #666; }
  </style>
  </head>
  <body><div class="hoja">${html}</div></body>
  </html>`;
}
