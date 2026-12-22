import { useEffect, useState } from 'react';
import { sinMovimiento } from './piezas.tsx';
import { RULETA } from './reglas.ts';

const GAJO = 360 / RULETA.length;
const COLORES = ['#ffc83d', '#ff9fb4', '#9fdcf5', '#b6e3a1'];
const DURACION = 3200;

const punta = (grados: number) => {
  const rad = ((grados - 90) * Math.PI) / 180;
  return `${(140 * Math.cos(rad)).toFixed(2)} ${(140 * Math.sin(rad)).toFixed(2)}`;
};

/** Avisa con `onLista` cuando el giro terminó, para no revelar antes el resultado. */
export function Ruleta({ resultado, onLista }: { resultado: number | null; onLista: () => void }) {
  // Si se recargó la página con la ruleta ya girada, aparece quieta en su resultado.
  const [yaGirada] = useState(resultado !== null);
  useEffect(() => {
    if (resultado === null) return;
    const reloj = setTimeout(onLista, yaGirada || sinMovimiento() ? 0 : DURACION);
    return () => clearTimeout(reloj);
  }, [resultado]);

  const giro = resultado === null ? 0 : 360 * 5 - resultado * GAJO;
  return (
    <svg className="ruleta" viewBox="-150 -158 300 308" aria-hidden="true">
      <g className="ruleta-disco" style={{ transform: `rotate(${giro}deg)` }}>
        {RULETA.map(({ corto }, i) => (
          <g key={corto}>
            <path d={`M0 0L${punta((i - 0.5) * GAJO)}A140 140 0 0 1 ${punta((i + 0.5) * GAJO)}Z`} fill={COLORES[i % COLORES.length]} />
            <text textAnchor="middle" transform={`rotate(${i * GAJO})`} y="-104">{corto}</text>
          </g>
        ))}
        <circle r="20" />
      </g>
      <path className="ruleta-aguja" d="M-13-156H13L0-126Z" />
    </svg>
  );
}
