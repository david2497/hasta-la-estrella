import type { ReactNode } from 'react';

const TINTA = '#360a1b';
const CREMA = '#fffafa';
const ROJO = '#d8213f';
const PIEL = '#f2b48f';

function ojos(x: number, y: number, r = 1.9): ReactNode {
  return <><circle cx={-x} cy={y} r={r} fill={TINTA} /><circle cx={x} cy={y} r={r} fill={TINTA} /></>;
}

const trazo = (d: string, color: string, ancho: number) => (
  <path d={d} fill="none" stroke={color} strokeWidth={ancho} strokeLinecap="round" strokeLinejoin="round" />
);

/** Cara de cada personaje, en el orden de `PERSONAJES`; caben en un círculo de radio 20 centrado en 0,0. */
export const CARAS: readonly ReactNode[] = [
  // Santa
  <>
    <circle cy="2" r="10" fill={PIEL} />
    <path d="M-11 1C-6 6 6 6 11 1C13 12 6 18 0 18S-13 12-11 1Z" fill={CREMA} />
    <circle cy="4" r="3.2" fill="#e23b4e" />
    {ojos(4, 0)}
    <path d="M-11-4C-9-16 4-20 14-8L10-4Z" fill={ROJO} />
    <rect x="-13" y="-7.5" width="25" height="5.5" rx="2.7" fill={CREMA} />
    <circle cx="14" cy="-7" r="3.2" fill={CREMA} />
  </>,
  // Reno
  <>
    {trazo('M-5-6C-6-13-13-11-13-17M-9-11-15-9M5-6C6-13 13-11 13-17M9-11 15-9', '#5a2f17', 2.6)}
    <path d="M-8-2-16-5-9 4ZM8-2 16-5 9 4Z" fill="#8a4f28" />
    <ellipse cy="4" rx="9.5" ry="11.5" fill="#a9683a" />
    <ellipse cy="10" rx="7" ry="5.5" fill="#e9c39c" />
    {ojos(4, 0)}
    <circle cy="7" r="4" fill="#e8213b" />
  </>,
  // Muñeco de nieve
  <>
    <circle cy="5" r="12" fill="#fff" stroke="#6d7cab" strokeWidth="1.6" />
    {ojos(4.2, 2)}
    <path d="M-1 4 12 7-1 9Z" fill="#f07f1f" />
    {[-5, -2, 1.5, 5].map((x) => <circle key={x} cx={x} cy={13.5 - x * x * 0.08} r="1.1" fill={TINTA} />)}
    <rect x="-7.5" y="-17.5" width="15" height="12" rx="1.5" fill="#2a2140" />
    <rect x="-7.5" y="-9.5" width="15" height="3" fill={ROJO} />
    <rect x="-12.5" y="-7" width="25" height="3.4" rx="1.7" fill="#2a2140" />
  </>,
  // Pingüino
  <>
    <circle cy="2" r="13" fill="#1f2a5c" />
    <path d="M0-4C-4-9-11-5-10 3S-4 14 0 14 9 11 10 3 4-9 0-4Z" fill={CREMA} />
    {ojos(4.4, 1)}
    <path d="M-4.5 5H4.5L0 11Z" fill="#f59a1b" />
    {trazo('M-13 0A13 13 0 0 1 13 0', ROJO, 3)}
    <circle cx="-13.5" cy="3" r="4.6" fill={ROJO} />
    <circle cx="13.5" cy="3" r="4.6" fill={ROJO} />
  </>,
  // Galleta de jengibre: el mordisco deja ver el fondo.
  <>
    <path d="M7-13.5A15 15 0 1 0 15-1.5Q9-1 9.5-6.5Q4-7 7-13.5Z" fill="#8f4a1c" />
    {trazo('M-11-5q2-4 4 0t4 0', CREMA, 1.8)}
    <circle cx="-5" cy="0.5" r="3.2" fill={CREMA} />
    <circle cx="5" cy="0.5" r="3.2" fill={CREMA} />
    {ojos(5, 0.5, 1.6)}
    {trazo('M-7 7C-4 12 4 12 7 7', CREMA, 2)}
  </>,
  // Duende
  <>
    <path d="M-8 1-19-3-9 9ZM8 1 19-3 9 9Z" fill="#e09a72" />
    <circle cy="6" r="10" fill={PIEL} />
    {ojos(4, 5)}
    {trazo('M-4 10.5C-1 13 4 12.5 5.5 9', TINTA, 1.6)}
    <path d="M-11 1C-10-13-1-19 10-17 6-12 10-6 11 1Z" fill="#2c7a34" />
    <path d="M-12-2H12L8 3.5 4-.5 0 3.5-4-.5-8 3.5Z" fill={ROJO} />
    <circle cx="11" cy="-16" r="2.8" fill="#ffc83d" stroke={TINTA} strokeWidth="0.8" />
  </>,
  // Pavo
  <>
    {[-76, -38, 0, 38, 76].map((giro, i) => (
      <ellipse key={giro} cy="-10" rx="5" ry="9" transform={`translate(0 3) rotate(${giro})`} fill={i % 2 ? '#e8772e' : '#7a2f8f'} />
    ))}
    <circle cy="6" r="9.5" fill="#8a4a26" />
    {ojos(3.8, 4)}
    <path d="M-3.5 7H3.5L0 12Z" fill="#ffc83d" />
    <path d="M1 9C5 10 5 17 2 17S0 12 1 9Z" fill="#e8213b" />
  </>,
  // Tarro de cerveza
  <>
    {trazo('M8 1h3.5a3.5 3.5 0 0 1 0 9H8', '#8a5200', 3)}
    <rect x="-10" y="-6" width="19" height="22" rx="3.5" fill="#e8920c" stroke="#8a5200" strokeWidth="1.6" />
    <path d="M-12-4C-15-11-9-14-6-12-4-17 4-17 5-12 10-14 13-9 10-4 9-1 6-2 5 0 4 3 1 3 0-1-4 1-10 1-12-4Z" fill={CREMA} stroke="#8a5200" strokeWidth="1.2" />
    {ojos(4, 6)}
    {trazo('M-4 10C-2 13 2 13 4 10', TINTA, 1.6)}
  </>,
];
