import { CATEGORIAS, DINAMICAS } from './contenido.ts';
import type { Estado } from './reglas.ts';

/*
 * La clave incluye el tamaño del contenido: si agregan o quitan preguntas, una
 * partida vieja apuntaría a índices que ya no existen, así que se ignora.
 */
const CLAVE = `hasta-la-estrella:2:${[
  ...Object.values(CATEGORIAS).map((c) => c.preguntas.length),
  DINAMICAS.length,
].join('-')}`;

export function cargar(): Estado | null {
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (guardado && typeof guardado === 'object' && 'jugadores' in guardado && 'fase' in guardado) {
      return guardado as Estado;
    }
  } catch {
    // Datos dañados o almacenamiento bloqueado: se empieza una partida nueva.
  }
  return null;
}

export function guardar(estado: Estado | null): void {
  try {
    if (estado) localStorage.setItem(CLAVE, JSON.stringify(estado));
    else localStorage.removeItem(CLAVE);
  } catch {
    // Sin almacenamiento (modo privado) se puede jugar igual; solo no sobrevive a una recarga.
  }
}
