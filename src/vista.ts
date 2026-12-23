import type { Jugador } from './reglas.ts';

/** Lo que el tablero necesita saber para dibujarse, en 3D o en 2D. */
export interface Vista {
  jugadores: Pick<Jugador, 'id' | 'nombre' | 'siglas' | 'personaje'>[];
  posiciones: number[];
  turno: number | null;
  /** `estrella`: alguien acaba de llegar a la punta; `final`: ya hay ganador. */
  modo: 'portada' | 'turno' | 'seguir' | 'estrella' | 'final';
  /** Número sacado, mientras se ve el dado. */
  dado: number | null;
  girando: boolean;
  /** Hay una regla del Grinch vigente. */
  grinch: boolean;
}
