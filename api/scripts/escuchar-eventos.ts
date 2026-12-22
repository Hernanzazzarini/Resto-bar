// Herramienta de prueba: se conecta al WebSocket y muestra los eventos que llegan.
// Uso:  npm run escuchar -- <email> <contraseña>
import { io } from 'socket.io-client';

const API = process.env.API_URL ?? 'http://localhost:3000';
const [email, password] = process.argv.slice(2);

async function main() {
  if (!email || !password) {
    console.log('Uso: npm run escuchar -- <email> <contraseña>');
    process.exit(1);
  }

  // 1) Login para obtener el token
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    console.log('Login fallido:', await res.text());
    process.exit(1);
  }
  const { accessToken, usuario } = await res.json();

  // 2) Conexión al WebSocket con el token
  const socket = io(`${API}/tiempo-real`, { auth: { token: accessToken } });

  socket.on('connect', () =>
    console.log(`Conectado como ${usuario.nombre} (${usuario.rol}). Esperando eventos...`),
  );
  socket.on('error', (e) => console.log('Error:', e));
  socket.on('disconnect', () => console.log('Desconectado'));

  // 3) Muestra cualquier evento que llegue
  socket.onAny((evento, datos) => {
    const hora = new Date().toLocaleTimeString('es-AR', { hour12: false });
    console.log(`\n[${hora}] ${evento}`);
    console.log(JSON.stringify(datos, null, 2).slice(0, 600));
  });
}

main();