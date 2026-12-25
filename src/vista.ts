import { META, type Estado, type Jugador } from './reglas.ts';

/** Lo que le está pasando a una ficha, para que lo actúe. */
export type Animo = 'bebe' | 'festeja' | 'explota' | 'roba' | 'robado';

/** Lo que el tablero necesita saber para dibujarse. */
export interface Vista {
  jugadores: Pick<Jugador, 'id' | 'nombre' | 'siglas' | 'personaje' | 'sorbos'>[];
  posiciones: number[];
  /** Uno por jugador, en el mismo orden. */
  animos: (Animo | null)[];
  /** Cambia con cada robo, para volver a actuarlo aunque sea entre las mismas personas. */
  robo: string | null;
  turno: number | null;
  /** `estrella`: alguien acaba de llegar a la punta; `final`: ya hay ganador. */
  modo: 'portada' | 'turno' | 'seguir' | 'estrella' | 'final';
  /** Número sacado, mientras se ve el dado. */
  dado: number | null;
  girando: boolean;
  /** Hay una regla del Grinch vigente. */
  grinch: boolean;
}

/** Distingue un robo del siguiente: a la misma persona le van quedando menos cartas. */
export const roboDe = ({ jugadores, fase }: Pick<Estado, 'jugadores' | 'fase'>): string | null =>
  (fase.tipo === 'regalo' && fase.de !== undefined ? `${fase.de}-${jugadores[fase.de]!.cartas.length}` : null);

/** Qué le pasa a cada quien en esta fase. Quien juega sin alcohol cumple un reto: su ficha no bebe. */
export function animosDe({ jugadores, turno, fase, ganador }: Pick<Estado, 'jugadores' | 'turno' | 'fase' | 'ganador'>): (Animo | null)[] {
  const actual = jugadores[turno]!;
  return jugadores.map(({ id }) => {
    switch (fase.tipo) {
      case 'pregunta': return id === turno && fase.elegida === 0 ? 'festeja' : null;
      case 'repartir': return id === turno && actual.posicion === META ? 'festeja' : null;
      case 'final': return id === ganador ? 'festeja' : null;
      case 'regalo':
        if (fase.de === undefined) return null;
        return id === fase.de ? 'robado' : id === turno ? 'roba' : null;
      case 'beber':
        if (id === fase.bomba) return 'explota';
        return fase.tragos.some((t) => t.para === id && t.reto === null) ? 'bebe' : null;
      default: return null;
    }
  });
}
