// Genera una contraseña al azar para entregarle a un empleado.
// Sin letras que se confunden al dictarlas o leerlas (I, l, O, 0, 1).
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
const NUMEROS = '23456789';

export function generarPassword(largo = 10): string {
  const todos = LETRAS + NUMEROS;
  // crypto.getRandomValues: números al azar "seguros" (Math.random no lo es)
  const azar = crypto.getRandomValues(new Uint32Array(largo));
  const caracteres = [...azar].map((n) => todos[n % todos.length]);
  // Que tenga al menos un número, así es más fácil de reconocer como contraseña
  caracteres[largo - 1] = NUMEROS[azar[0] % NUMEROS.length];
  return caracteres.join('');
}
