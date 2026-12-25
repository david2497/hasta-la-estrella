import { CATEGORIAS, DINAMICAS } from './contenido.ts';
import type { Estado } from './reglas.ts';

/*
 * La clave incluye el tamaño del contenido: si agregan o quitan preguntas, una
 * partida vieja apuntaría a índices que ya no existen, así que se ignora.
 */
const CLAVE = `hasta-la-estrella:3:${[
  ...Object.values(CATEGORIAS).map((c) => c.preguntas.length),
  DINAMICAS.length,
].join('-')}`;

type Preferencia = 'pausa' | 'silencio';

export function leerPreferencia(nombre: Preferencia): boolean | null {
  try {
    const valor = localStorage.getItem(`hasta-la-estrella:${nombre}`);
    return valor === null ? null : valor === 'si';
  } catch {
    return null;
  }
}

export function guardarPreferencia(nombre: Preferencia, valor: boolean): void {
  try {
    localStorage.setItem(`hasta-la-estrella:${nombre}`, valor ? 'si' : 'no');
  } catch {
    // Sin almacenamiento la preferencia dura lo que dure la pestaña.
  }
}

/** Lo que va corriendo dentro de una fase. Va aparte de la partida para no redibujar el juego en cada segundo. */
export interface Avance {
  /** Tiempo que queda, en la unidad de quien lo guarda. */
  falta: number;
  momento?: string;
  fuera?: number[];
}

const CLAVE_AVANCE = 'hasta-la-estrella:avance';

/** `marca` dice a qué momento de la partida pertenece; en cualquier otro no se usa. */
export function cargarAvance(marca: string): Avance | null {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_AVANCE) ?? 'null') as (Avance & { marca: string }) | null;
    if (guardado?.marca === marca && Number.isFinite(guardado.falta) && (!guardado.fuera || Array.isArray(guardado.fuera))) return guardado;
  } catch {
    // Dañado o bloqueado: esa fase empieza de cero.
  }
  return null;
}

export function guardarAvance(marca: string, avance: Avance | null): void {
  try {
    if (avance) localStorage.setItem(CLAVE_AVANCE, JSON.stringify({ marca, ...avance }));
    else localStorage.removeItem(CLAVE_AVANCE);
  } catch {
    // Sin almacenamiento, recargar reinicia el tiempo.
  }
}

export function cargar(): Estado | null {
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (guardado && typeof guardado === 'object' && 'jugadores' in guardado && 'fase' in guardado) {
      const estado = guardado as Estado;
      // Lo que no existía cuando se guardó la partida: personaje por orden de turno y cuentas en cero.
      return { ...estado, dobleSiguiente: estado.dobleSiguiente ?? false, jugadores: estado.jugadores.map((j) => ({ ...{ personaje: j.id, aciertos: 0, reglasRotas: 0, bombas: 0 }, ...j })) };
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
