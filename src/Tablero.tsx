import { CARAS } from './caras.tsx';
import { COLORES_CASILLA, PERSONAJES } from './dibujos.ts';
import { DibujoCasilla, TIPOS_CASILLA } from './piezas.tsx';
import { CASILLAS, CIUDAD, META } from './reglas.ts';
import type { Vista } from './vista.ts';

const CENTRO = 300;
const SEPARACION = 84;
/** Esferas por fila, desde la base del árbol. La guirnalda sube en zigzag. */
const FILAS = [6, 5, 4, 4, 3, 2];

/** La calle cruza el pueblo en dos filas, de ida y vuelta, y termina en la plaza bajo el árbol. */
const PUNTOS: { x: number; y: number }[] = [{ x: 60, y: 928 }];
for (let i = 0; i < CIUDAD; i++) {
  PUNTOS.push(i < 8 ? { x: 55 + i * 70, y: 850 } : { x: 545 - (i - 8) * 70, y: 760 });
}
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

const CALLE = PUNTOS.slice(1, CIUDAD + 1).map(({ x, y }, i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
const CASAS = [[70, '#c8465a'], [160, '#3f7fa8'], [440, '#d98a3d'], [530, '#7a5aa8']] as const;

const GUIRNALDA = PUNTOS.slice(CIUDAD + 1)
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

function describirLugar(posicion: number): string {
  if (posicion === 0) return 'en la salida';
  if (posicion === META) return 'en la estrella';
  return `en la casilla ${posicion}, ${posicion <= CIUDAD ? 'en la ciudad' : 'en el árbol'}, ${TIPOS_CASILLA[CASILLAS[posicion - 1]!].nombre.toLowerCase()}`;
}

export function describirTablero({ jugadores, posiciones }: Pick<Vista, 'jugadores' | 'posiciones'>): string {
  const detalle = jugadores.map((j, i) => `${j.nombre} ${describirLugar(posiciones[i]!)}`).join('; ');
  return `Tablero de ${CASILLAS.length} casillas que cruza una ciudad nevada y sube por un árbol de Navidad hasta la estrella. ${detalle}`;
}

/** Versión plana del tablero, para dispositivos sin 3D o a petición. */
export function Tablero({ jugadores, posiciones, turno }: Pick<Vista, 'jugadores' | 'posiciones' | 'turno'>) {
  const casillaActual = turno === null ? undefined : posiciones[turno];
  const lugares = posiciones.map((posicion, i) => {
    const { x, y } = lugarFicha(posicion, posiciones.slice(0, i).filter((p) => p === posicion).length);
    return { transform: `translate(${x}px, ${y}px)` };
  });

  return (
    <svg className="tablero" viewBox="0 0 600 970" role="img" aria-label={describirTablero({ jugadores, posiciones })}>
      <rect className="nieve" x="4" y="690" width="592" height="276" rx="46" />
      {CASAS.map(([x, color]) => (
        <g key={x} transform={`translate(${x} 700)`}>
          <path d="M-32-46V0H32V-46Z" fill={color} />
          <path className="techo" d="M-42-42 0-78 42-42Z" />
          <path className="ventana" d="M-20-34h13v13h-13ZM7-34h13v13H7Z" />
        </g>
      ))}
      <path className="calle" d={CALLE} />
      <rect className="tronco" x="268" y="600" width="64" height="72" rx="6" />
      <path className="ramas-bajas" d={ramas(150, 604, 288, 8)} />
      <path className="ramas-medias" d={ramas(80, 424, 238, 6)} />
      <path className="ramas-altas" d={ramas(46, 254, 164, 4)} />
      <path className="guirnalda" d={GUIRNALDA} />
      <text className="salida" x="480" y="936">Salida</text>

      {CASILLAS.map((tipo, i) => {
        const { x, y } = PUNTOS[i + 1]!;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {casillaActual === i + 1 && <circle className="halo" r="35" />}
            {i >= CIUDAD && <rect className="gancho" x="-6" y="-35" width="12" height="9" rx="2" />}
            <circle r="28" fill={COLORES_CASILLA[tipo]} />
            <DibujoCasilla tipo={tipo} />
          </g>
        );
      })}

      <polygon className="estrella" points={ESTRELLA} transform={`translate(${CENTRO} 58)`} />

      {jugadores.map((j, i) => (
        <g key={j.id} className="peon" style={lugares[i]}>
          <circle r={turno === i ? 21 : 18} fill={PERSONAJES[j.personaje]!.color} />
          <g transform={`scale(${turno === i ? 1 : 0.85})`}>{CARAS[j.personaje]}</g>
        </g>
      ))}
      {/* Aparte y al final: una ficha vecina taparía las letras. */}
      {jugadores.map((j, i) => (
        <g key={j.id} className="peon" style={lugares[i]}><text textAnchor="middle" y="25">{j.siglas}</text></g>
      ))}
    </svg>
  );
}
