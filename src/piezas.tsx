import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CARAS } from './caras.tsx';
import { COLORES_CASILLA, PERSONAJES, TRAZOS } from './dibujos.ts';
import type { Jugador, TipoCasilla } from './reglas.ts';

export const TIPOS_CASILLA: Record<TipoCasilla, { nombre: string; explicacion: string }> = {
  pregunta: { nombre: 'Pregunta', explicacion: 'Apuesta de 1 a 3 sorbos. Si aciertas, los repartes; si fallas, te los tomas.' },
  ruleta: { nombre: 'Ruleta', explicacion: 'Gira y que decida la suerte.' },
  regalo: { nombre: 'Regalo', explicacion: 'Ganas una carta. Puedes guardar hasta 3.' },
  grinch: { nombre: 'Grinch', explicacion: 'Inventas una regla. Dura hasta tu próximo turno, o hasta que otro Grinch ponga la suya. Quien la rompa toma 1 sorbo.' },
  todos: { nombre: 'Todos juegan', explicacion: 'Yo nunca, quién es más probable o un reto para todo el grupo.' },
  bomba: { nombre: 'Bomba', explicacion: 'Digan por turnos algo del tema mientras arde la mecha. A quien le explote, toma 2 sorbos.' },
};

export const estrellas = (n: number) => `${n} ${n === 1 ? 'estrella' : 'estrellas'}`;
export const sorbos = (n: number) => (n === 1 ? '1 sorbo' : `${n} sorbos`);

export const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Dibujo de cada casilla, centrado en 0,0 y de unas 30 unidades. */
export function DibujoCasilla({ tipo }: { tipo: TipoCasilla }) {
  if (tipo === 'pregunta') return <text className="dibujo-letra" textAnchor="middle" y="11">?</text>;
  return <path className="dibujo-linea" d={TRAZOS[tipo]} />;
}

export function IconoCasilla({ tipo }: { tipo: TipoCasilla }) {
  return (
    <svg className="icono-casilla" viewBox="-26 -26 52 52" aria-hidden="true">
      <circle r="25" fill={COLORES_CASILLA[tipo]} />
      <DibujoCasilla tipo={tipo} />
    </svg>
  );
}

/** Cara del personaje, con las mismas letras que lleva su figura en el tablero. */
export function Ficha({ jugador }: { jugador: Pick<Jugador, 'siglas' | 'personaje'> }) {
  return (
    <span className="ficha" aria-hidden="true">
      <svg viewBox="-22 -22 44 44"><circle r="20.5" fill={PERSONAJES[jugador.personaje]!.color} />{CARAS[jugador.personaje]}</svg>
      <b>{jugador.siglas}</b>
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
