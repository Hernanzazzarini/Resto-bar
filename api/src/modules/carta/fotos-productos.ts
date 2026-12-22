import { BadRequestException } from '@nestjs/common';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Las fotos de los productos se guardan en la carpeta api/uploads/productos
// y se ven en el navegador en /api/uploads/productos/<archivo>
// (main.ts publica la carpeta uploads).
export const CARPETA_UPLOADS = join(process.cwd(), 'uploads');
const CARPETA_FOTOS = join(CARPETA_UPLOADS, 'productos');
const RUTA_PUBLICA = '/api/uploads/productos/';

export const TAMANIO_MAXIMO = 3 * 1024 * 1024; // 3 MB

// Revisa los primeros bytes del archivo para saber si de verdad es una imagen.
// No se confía en el nombre ni en el tipo que manda el navegador, porque se pueden falsificar.
// Devuelve la extensión correcta o null si no es JPG, PNG ni WEBP.
function extensionReal(datos: Buffer): string | null {
  if (datos.length < 12) return null;
  // JPG: empieza con FF D8 FF
  if (datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff)
    return '.jpg';
  // PNG: empieza con 89 50 4E 47 ("‰PNG")
  if (datos.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])))
    return '.png';
  // WEBP: "RIFF" + 4 bytes de tamaño + "WEBP"
  if (
    datos.subarray(0, 4).toString('ascii') === 'RIFF' &&
    datos.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}

// Valida y guarda la foto en el disco. Devuelve la dirección pública para guardar en la base.
export async function guardarFoto(
  productoId: number,
  archivo?: Express.Multer.File,
) {
  if (!archivo) throw new BadRequestException('Elegí una imagen para subir');
  if (archivo.size > TAMANIO_MAXIMO) {
    throw new BadRequestException('La imagen no puede pesar más de 3 MB');
  }
  const extension = extensionReal(archivo.buffer);
  if (!extension)
    throw new BadRequestException('La imagen debe ser JPG, PNG o WEBP');

  // Nombre único: producto-12-1734480000000.jpg (la fecha evita que el navegador
  // muestre la foto vieja guardada en caché)
  const nombre = `producto-${productoId}-${Date.now()}${extension}`;
  await mkdir(CARPETA_FOTOS, { recursive: true }); // crea la carpeta si no existe
  await writeFile(join(CARPETA_FOTOS, nombre), archivo.buffer);
  return RUTA_PUBLICA + nombre;
}

// Borra del disco una foto que ya no se usa.
// Solo borra fotos subidas acá (no toca direcciones de otras páginas).
export async function borrarFoto(direccion: string | null) {
  if (!direccion?.startsWith(RUTA_PUBLICA)) return;
  const nombre = direccion.slice(RUTA_PUBLICA.length);
  if (nombre.includes('/') || nombre.includes('..')) return; // por seguridad
  await unlink(join(CARPETA_FOTOS, nombre)).catch(() => undefined); // si ya no estaba, no pasa nada
}
