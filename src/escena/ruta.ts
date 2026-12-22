import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import { CASILLAS, CIUDAD, META } from '../reglas.ts';

export const BASE = 0.9;
export const CIMA = 10.2;
const VUELTAS = 2.6;
const ANGULO_INICIAL = -0.35;

/** Radio del follaje a la altura y: el árbol es un cono. */
export const radioFollaje = (y: number) => 3.3 * Math.min(1, Math.max(0, 1 - (y - BASE) / (CIMA - BASE)));

/** La ruta sube en espiral por fuera del follaje. Ángulo 0 mira hacia la cámara (+z). */
export const RUTA = new CatmullRomCurve3(
  Array.from({ length: 121 }, (_, i) => {
    const u = i / 120;
    const y = 0.45 + u * 8.2;
    const angulo = ANGULO_INICIAL + u * VUELTAS * Math.PI * 2;
    const radio = radioFollaje(y) + 0.95;
    return new Vector3(Math.sin(angulo) * radio, y, Math.cos(angulo) * radio);
  }),
);
RUTA.arcLengthDivisions = 600;

/** La calle serpentea entre las casas, rodea el árbol y entra a la plaza donde arranca la espiral. */
const ARCO_CALLE = 3.4;
export const CALLE = new CatmullRomCurve3(
  Array.from({ length: 81 }, (_, i) => {
    const u = i / 80;
    const llegada = MathUtils.smoothstep(u, 0.66, 1);
    const angulo = ANGULO_INICIAL - ARCO_CALLE * (1 - u);
    const radio = MathUtils.lerp(10.2 + 1.1 * Math.sin(u * Math.PI * 6), 4.25, llegada);
    const y = MathUtils.lerp(0.14, 0.45, MathUtils.smoothstep(u, 0.85, 1));
    return new Vector3(Math.sin(angulo) * radio, y, Math.cos(angulo) * radio);
  }),
);
CALLE.arcLengthDivisions = 400;

export const anguloDe = (p: Vector3) => Math.atan2(p.x, p.z);

/** Punto de una ruta con su dirección de avance y la perpendicular horizontal, que mira hacia afuera del árbol. */
export function tramo(ruta: CatmullRomCurve3, u: number) {
  const avance = ruta.getTangentAt(u).setY(0).normalize();
  return { punto: ruta.getPointAt(u), avance, afuera: new Vector3(-avance.z, 0, avance.x) };
}

const EN_ARBOL = CASILLAS.length - CIUDAD;

/** Centro de cada parada: 0 es la salida, 15 la plaza, 39 lo más alto de la espiral y 40 la estrella. */
export const PARADAS: readonly Vector3[] = [
  ...Array.from({ length: CIUDAD }, (_, i) => CALLE.getPointAt(i / CIUDAD)),
  ...Array.from({ length: EN_ARBOL + 1 }, (_, i) => RUTA.getPointAt(i / EN_ARBOL)),
  new Vector3(0, CIMA + 1.75, 0),
];

/** Dónde se para una ficha según cuántas comparten la parada. En la salida hacen fila antes del arco. */
export function lugarEnParada(posicion: number, orden: number, total: number): { punto: Vector3; escala: number } {
  if (posicion === 0) {
    const { punto, avance, afuera } = tramo(CALLE, 0);
    punto.addScaledVector(avance, -0.9 - Math.floor(orden / 2) * 0.95).addScaledVector(afuera, orden % 2 ? -0.5 : 0.5);
    return { punto: punto.setY(0.02), escala: 1.05 };
  }
  const centro = PARADAS[posicion]!.clone();
  if (posicion === META) return { punto: centro, escala: 1.15 };
  centro.y += 0.2;
  if (total === 1) return { punto: centro, escala: 1.15 };
  const giro = anguloDe(centro) + (orden / total) * Math.PI * 2;
  const separacion = total > 4 ? 0.5 : 0.38;
  centro.x += Math.sin(giro) * separacion;
  centro.z += Math.cos(giro) * separacion;
  return { punto: centro, escala: total > 4 ? 0.66 : 0.84 };
}
