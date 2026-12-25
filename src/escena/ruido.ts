import { MathUtils } from 'three';

function fijo(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Manchas suaves entre 0 y 1, siempre iguales para el mismo punto. */
export function ruido(x: number, z: number): number {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const u = MathUtils.smoothstep(x - i, 0, 1);
  const v = MathUtils.smoothstep(z - j, 0, 1);
  return MathUtils.lerp(
    MathUtils.lerp(fijo(i, j), fijo(i + 1, j), u),
    MathUtils.lerp(fijo(i, j + 1), fijo(i + 1, j + 1), u),
    v,
  );
}
