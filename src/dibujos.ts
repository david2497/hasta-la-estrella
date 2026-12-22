import type { TipoCasilla } from './reglas.ts';

export const COLORES_FICHA = ['#ffd23f', '#5cc8ff', '#ff8fc0', '#7be0ad', '#ff9a52', '#c9a2ff', '#f4f4f4', '#c3e84f'];

export const COLORES_CASILLA: Record<TipoCasilla, string> = {
  pregunta: '#d42a48',
  ruleta: '#7b3fa0',
  regalo: '#1b6ca8',
  grinch: '#4f7a12',
  todos: '#b84a05',
};

/** Trazos centrados en 0,0 y de unas 30 unidades. La pregunta no tiene: es una letra. */
export const TRAZOS: Record<Exclude<TipoCasilla, 'pregunta'>, string> = {
  ruleta: 'M0-13a13 13 0 1 0 .01 0M0-13V13M-13 0H13M-9-9 9 9M9-9-9 9',
  regalo: 'M-12-4H12V13H-12ZM0-4V13M0-4C-4-14-13-12-8-4M0-4C4-14 13-12 8-4',
  grinch: 'M-13-10-3-5M13-10 3-5M-7 0v1M7 0v1M-11 8C-4 14 6 13 12 4',
  todos: 'M-13-11H-3L-5 2H-11ZM-8 2V12M-12 12H-4M3-11H13L11 2H5ZM8 2V12M4 12H12',
};
