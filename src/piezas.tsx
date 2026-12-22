import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Jugador, TipoCasilla } from './reglas.ts';

export const COLORES_FICHA = ['#ffd23f', '#5cc8ff', '#ff8fc0', '#7be0ad', '#ff9a52', '#c9a2ff', '#f4f4f4', '#c3e84f'];

export const TIPOS_CASILLA: Record<TipoCasilla, { nombre: string; color: string; explicacion: string }> = {
  pregunta: { nombre: 'Pregunta', color: '#d42a48', explicacion: 'Apuesta de 1 a 3 sorbos. Si aciertas, los repartes; si fallas, te los tomas.' },
  ruleta: { nombre: 'Ruleta', color: '#7b3fa0', explicacion: 'Gira y que decida la suerte.' },
  regalo: { nombre: 'Regalo', color: '#1b6ca8', explicacion: 'Ganas una carta. Puedes guardar hasta 3.' },
  grinch: { nombre: 'Grinch', color: '#4f7a12', explicacion: 'Inventas una regla. Dura hasta tu próximo turno, o hasta que otro Grinch ponga la suya. Quien la rompa toma 1 sorbo.' },
  todos: { nombre: 'Todos juegan', color: '#b84a05', explicacion: 'Yo nunca, quién es más probable o un reto para todo el grupo.' },
};

export const sorbos = (n: number) => (n === 1 ? '1 sorbo' : `${n} sorbos`);

export const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Dibujo de cada casilla, centrado en 0,0 y de unas 30 unidades. */
export function DibujoCasilla({ tipo }: { tipo: TipoCasilla }) {
  switch (tipo) {
    case 'pregunta':
      return <text className="dibujo-letra" textAnchor="middle" y="11">?</text>;
    case 'ruleta':
      return <path className="dibujo-linea" d="M0-13a13 13 0 1 0 .01 0M0-13V13M-13 0H13M-9-9 9 9M9-9-9 9" />;
    case 'regalo':
      return <path className="dibujo-linea" d="M-12-4H12V13H-12ZM0-4V13M0-4C-4-14-13-12-8-4M0-4C4-14 13-12 8-4" />;
    case 'grinch':
      return <path className="dibujo-linea" d="M-13-10-3-5M13-10 3-5M-7 0v1M7 0v1M-11 8C-4 14 6 13 12 4" />;
    case 'todos':
      return <path className="dibujo-linea" d="M-13-11H-3L-5 2H-11ZM-8 2V12M-12 12H-4M3-11H13L11 2H5ZM8 2V12M4 12H12" />;
  }
}

export function IconoCasilla({ tipo }: { tipo: TipoCasilla }) {
  return (
    <svg className="icono-casilla" viewBox="-26 -26 52 52" aria-hidden="true">
      <circle r="25" fill={TIPOS_CASILLA[tipo].color} />
      <DibujoCasilla tipo={tipo} />
    </svg>
  );
}

export function Ficha({ jugador }: { jugador: Pick<Jugador, 'id' | 'siglas'> }) {
  return (
    <span className="ficha" style={{ background: COLORES_FICHA[jugador.id] }} aria-hidden="true">
      {jugador.siglas}
    </span>
  );
}

/** Título que recibe el foco al aparecer: así el teclado y el lector de pantalla siguen cada cambio de fase. */
export function Titulo({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return <h2 ref={ref} tabIndex={-1}>{children}</h2>;
}

const PUNTOS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

export function Dado({ valor, girando }: { valor: number; girando: boolean }) {
  const [cara, setCara] = useState(1);
  useEffect(() => {
    if (!girando) return;
    const reloj = setInterval(() => setCara((c) => (c % 6) + 1), 130);
    return () => clearInterval(reloj);
  }, [girando]);

  return (
    <svg className={girando ? 'dado dado-girando' : 'dado'} viewBox="0 0 100 100" aria-hidden="true">
      <rect x="4" y="4" width="92" height="92" rx="20" />
      {PUNTOS[girando ? cara : valor]!.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="9.5" />)}
    </svg>
  );
}

/** Se monta abierto; al cerrarse (botón o Esc) avisa para que se desmonte. */
export function Dialogo({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: (cerrar: () => void) => ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const encabezado = useRef<HTMLHeadingElement>(null);
  const id = useId();
  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal();
    // Si el foco cayera en el botón final, un diálogo largo se abriría desplazado hasta abajo.
    encabezado.current!.focus();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onCerrar}>
      <h1 id={id} ref={encabezado} tabIndex={-1}>{titulo}</h1>
      {children(() => ref.current?.close())}
    </dialog>
  );
}
