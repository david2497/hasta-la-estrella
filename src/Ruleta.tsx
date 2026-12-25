import { useEffect, useState } from 'react';
import { sinMovimiento } from './piezas.tsx';
import { RULETA } from './reglas.ts';
import { sonar } from './sonido.ts';

const GAJO = 360 / RULETA.length;
const COLORES = ['#ffc61a', '#ff7da0', '#5fd0ff', '#8be84f'];
const DURACION = 3200;

const BOMBILLAS = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12);

const punta = (grados: number) => {
  const rad = ((grados - 90) * Math.PI) / 180;
  return `${(140 * Math.cos(rad)).toFixed(2)} ${(140 * Math.sin(rad)).toFixed(2)}`;
};

/** Avisa con `onLista` cuando el giro terminó, para no revelar antes el resultado. */
export function Ruleta({ resultado, lista, onLista }: { resultado: number | null; lista: boolean; onLista: () => void }) {
  // Si se recargó la página con la ruleta ya girada, aparece quieta en su resultado.
  const [yaGirada] = useState(resultado !== null);
  useEffect(() => {
    if (resultado === null) return;
    if (!yaGirada) sonar('ruleta', sinMovimiento() ? 0 : DURACION / 1000);
    const reloj = setTimeout(onLista, yaGirada || sinMovimiento() ? 0 : DURACION);
    return () => clearTimeout(reloj);
  }, [resultado]);

  const giro = resultado === null ? 0 : 360 * 5 - resultado * GAJO;
  return (
    <svg className={lista ? 'ruleta ruleta-lista' : 'ruleta'} viewBox="-166 -172 332 338" aria-hidden="true">
      <circle className="ruleta-aro" r="154" />
      {BOMBILLAS.map((a) => <circle key={a} className="ruleta-bombilla" cx={Math.cos(a) * 153} cy={Math.sin(a) * 153} r="4.5" />)}
      <g className="ruleta-disco" style={{ transform: `rotate(${giro}deg)` }}>
        {RULETA.map(({ corto }, i) => (
          <g key={corto} className={i === resultado ? 'gajo gajo-elegido' : 'gajo'}>
            <path d={`M0 0L${punta((i - 0.5) * GAJO)}A140 140 0 0 1 ${punta((i + 0.5) * GAJO)}Z`} fill={COLORES[i % COLORES.length]} />
            <text textAnchor="middle" transform={`rotate(${i * GAJO})`} y="-104">{corto}</text>
          </g>
        ))}
        <circle className="ruleta-eje" r="21" />
      </g>
      <path className="ruleta-aguja" d="M-15-170H15L0-128Z" />
    </svg>
  );
}
