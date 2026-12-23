import type { TipoCasilla } from './reglas.ts';

/** El orden es el índice que guarda cada jugador, el de las figuras 3D y el de las caras. */
export const PERSONAJES = [
  { nombre: 'Santa', color: '#ff8a9a' },
  { nombre: 'Reno', color: '#7be0ad' },
  { nombre: 'Muñeco de nieve', color: '#f4f4f4' },
  { nombre: 'Pingüino', color: '#5cc8ff' },
  { nombre: 'Galleta de jengibre', color: '#ff9a52' },
  { nombre: 'Duende', color: '#c3e84f' },
  { nombre: 'Pavo', color: '#c9a2ff' },
  { nombre: 'Tarro de cerveza', color: '#ffd23f' },
] as const;

export const COLORES_CASILLA: Record<TipoCasilla, string> = {
  pregunta: '#d42a48',
  ruleta: '#7b3fa0',
  regalo: '#1b6ca8',
  grinch: '#4f7a12',
  todos: '#b84a05',
  bomba: '#3a2b4d',
};

/** Trazos centrados en 0,0 y de unas 30 unidades. La pregunta no tiene: es una letra. */
export const TRAZOS: Record<Exclude<TipoCasilla, 'pregunta'>, string> = {
  ruleta: 'M0-13a13 13 0 1 0 .01 0M0-13V13M-13 0H13M-9-9 9 9M9-9-9 9',
  regalo: 'M-12-4H12V13H-12ZM0-4V13M0-4C-4-14-13-12-8-4M0-4C4-14 13-12 8-4',
  grinch: 'M-13-10-3-5M13-10 3-5M-7 0v1M7 0v1M-11 8C-4 14 6 13 12 4',
  todos: 'M-13-11H-3L-5 2H-11ZM-8 2V12M-12 12H-4M3-11H13L11 2H5ZM8 2V12M4 12H12',
  bomba: 'M-3-4a8.5 8.5 0 1 0 .01 0M2.5-3 5-6C7-10 11-9 11-5M11-12V-14M15-9 17-11M15-4H18',
};
