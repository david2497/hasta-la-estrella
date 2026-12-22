import { CASILLAS, META, type Jugador } from './reglas.ts';
import { COLORES_FICHA, DibujoCasilla, TIPOS_CASILLA } from './piezas.tsx';

const CENTRO = 300;
const SEPARACION = 84;
/** Esferas por fila, desde la base del árbol. La guirnalda sube en zigzag. */
const FILAS = [6, 5, 4, 4, 3, 2];

const PUNTOS: { x: number; y: number }[] = [{ x: 100, y: 672 }];
FILAS.forEach((cantidad, fila) => {
  for (let i = 0; i < cantidad; i++) {
    const columna = fila % 2 === 0 ? i : cantidad - 1 - i;
    PUNTOS.push({ x: CENTRO + (columna - (cantidad - 1) / 2) * SEPARACION, y: 560 - fila * SEPARACION });
  }
});
PUNTOS.push({ x: CENTRO, y: 58 });

function ramas(cima: number, base: number, mitad: number, ondas: number): string {
  const ancho = (mitad * 2) / ondas;
  const borde = Array.from({ length: ondas }, () => `q${-ancho / 2} 26 ${-ancho} 0`).join('');
  return `M${CENTRO} ${cima}L${CENTRO + mitad} ${base}${borde}Z`;
}

const GUIRNALDA = PUNTOS.slice(1)
  .map(({ x, y }, i, puntos) => {
    if (i === 0) return `M${x} ${y}`;
    const previo = puntos[i - 1]!;
    return `Q${(x + previo.x) / 2} ${(y + previo.y) / 2 + 16} ${x} ${y}`;
  })
  .join('');

const ESTRELLA = Array.from({ length: 10 }, (_, i) => {
  const radio = i % 2 === 0 ? 48 : 21;
  const angulo = (i * Math.PI) / 5 - Math.PI / 2;
  return `${(radio * Math.cos(angulo)).toFixed(1)},${(radio * Math.sin(angulo)).toFixed(1)}`;
}).join(' ');

/** Octavos de vuelta: con pocas fichas quedan enfrentadas y no se tapan las iniciales. */
const ORDEN_ALREDEDOR = [0, 4, 2, 6, 1, 5, 3, 7];

/** En la salida hacen fila sobre la nieve; en una esfera, la primera va arriba y el resto alrededor. */
function lugarFicha(posicion: number, orden: number) {
  const { x, y } = PUNTOS[posicion]!;
  if (posicion === 0) return { x: x + orden * 46, y };
  const angulo = -Math.PI / 2 + (ORDEN_ALREDEDOR[orden]! * Math.PI) / 4;
  return { x: x + Math.cos(angulo) * 27, y: y + Math.sin(angulo) * 27 };
}

export function describirLugar(posicion: number): string {
  if (posicion === 0) return 'en la salida';
  if (posicion === META) return 'en la estrella';
  return `en la casilla ${posicion}, ${TIPOS_CASILLA[CASILLAS[posicion - 1]!].nombre.toLowerCase()}`;
}

interface Props {
  jugadores: Pick<Jugador, 'id' | 'nombre' | 'siglas'>[];
  posiciones: number[];
  turno?: number;
}

export function Tablero({ jugadores, posiciones, turno }: Props) {
  const casillaActual = turno === undefined ? undefined : posiciones[turno];
  const detalle = jugadores.map((j, i) => `${j.nombre} ${describirLugar(posiciones[i]!)}`).join('; ');

  return (
    <svg className="tablero" viewBox="0 0 600 700" role="img" aria-label={`Tablero en forma de árbol de Navidad, 24 casillas hasta la estrella. ${detalle}`}>
      <ellipse className="nieve" cx="300" cy="684" rx="292" ry="46" />
      <rect className="tronco" x="268" y="600" width="64" height="72" rx="6" />
      <path className="ramas-bajas" d={ramas(150, 604, 288, 8)} />
      <path className="ramas-medias" d={ramas(80, 424, 238, 6)} />
      <path className="ramas-altas" d={ramas(46, 254, 164, 4)} />
      <path className="guirnalda" d={GUIRNALDA} />
      <text className="salida" x="480" y="679">Salida</text>

      {CASILLAS.map((tipo, i) => {
        const { x, y } = PUNTOS[i + 1]!;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {casillaActual === i + 1 && <circle className="halo" r="35" />}
            <rect className="gancho" x="-6" y="-35" width="12" height="9" rx="2" />
            <circle r="28" fill={TIPOS_CASILLA[tipo].color} />
            <DibujoCasilla tipo={tipo} />
          </g>
        );
      })}

      <polygon className="estrella" points={ESTRELLA} transform={`translate(${CENTRO} 58)`} />

      {jugadores.map((j, i) => {
        const orden = posiciones.slice(0, i).filter((p) => p === posiciones[i]).length;
        const { x, y } = lugarFicha(posiciones[i]!, orden);
        return (
          <g key={j.id} className="peon" style={{ transform: `translate(${x}px, ${y}px)` }}>
            <circle r={turno === i ? 19 : 16} fill={COLORES_FICHA[j.id]} />
            <text textAnchor="middle" y="5">{j.siglas}</text>
          </g>
        );
      })}
    </svg>
  );
}
