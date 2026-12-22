import { Euler, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { texturaDado } from './texturas.ts';

/** Valor de cada cara en el orden de three: +x, -x, +y, -y, +z, -z. Las opuestas suman 7. */
const CARAS = [3, 4, 1, 6, 2, 5];

/** Giro que deja cada valor en la cara del frente (+z). */
const AL_FRENTE: Record<number, Quaternion> = Object.fromEntries(
  ([[3, 0, -Math.PI / 2], [4, 0, Math.PI / 2], [1, Math.PI / 2, 0], [6, -Math.PI / 2, 0], [2, 0, 0], [5, 0, Math.PI]] as const)
    .map(([valor, x, y]) => [
      valor,
      new Quaternion().setFromEuler(new Euler(x, y, 0)),
    ]),
);

const FRENTE = new Vector3(0, 0, 1);
const EJE = new Vector3(0.8, 0.5, -0.35).normalize();
const LUGAR = { x: 0, y: -0.35 };

/** Rebotes amortiguados: 1 en el aire, 0 en la mesa. */
function rebote(t: number): number {
  if (t < 0.45) return 1 - (t / 0.45) ** 2;
  if (t < 0.75) return 0.32 * (1 - ((t - 0.6) / 0.15) ** 2);
  if (t < 0.93) return 0.09 * (1 - ((t - 0.84) / 0.09) ** 2);
  return 0;
}

/** El dado cuelga de la cámara, así que siempre cae a la vista. */
export function crearDado() {
  const grupo = new Group();
  const malla = new Mesh(
    new RoundedBoxGeometry(1.15, 1.15, 1.15, 5, 0.18),
    CARAS.map((valor) => {
      const map = texturaDado(valor);
      return new MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.42, roughness: 0.32 });
    }),
  );
  grupo.add(malla);
  grupo.visible = false;
  const giro = new Quaternion();
  const haciaCamara = new Quaternion();
  const direccion = new Vector3();

  let lejania = 6.6;
  let valorActual = 1;

  /** Gira el dado para que desde (x, y) solo se vea la cara que salió; con otras a la vista no se sabe cuál vale. */
  function encarar(x: number, y: number) {
    haciaCamara.setFromUnitVectors(FRENTE, direccion.set(-x, -y, lejania).normalize());
    malla.quaternion.copy(haciaCamara).multiply(AL_FRENTE[valorActual]!);
  }

  return {
    grupo,
    /** Qué tan lejos cae, para que ocupe lo mismo en cualquier pantalla. */
    alejar(distancia: number) {
      lejania = distancia;
    },
    /** t de 0 a 1: entra rodando desde un lado y termina exacto en `valor`. */
    rodar(valor: number, t: number) {
      grupo.visible = true;
      const salida = 1 - (1 - t) ** 3;
      giro.setFromAxisAngle(EJE, (1 - salida) * Math.PI * 7);
      valorActual = valor;
      encarar(LUGAR.x, LUGAR.y);
      malla.quaternion.premultiply(giro);
      grupo.position.set(LUGAR.x - (1 - salida) * 3.2, LUGAR.y + rebote(t) * 1.9, -lejania);
      grupo.scale.setScalar(1);
    },
    /** t de 0 a 1: se encoge y se aparta para dejar ver a la ficha. */
    apartar(t: number) {
      const s = t * t * (3 - 2 * t);
      grupo.position.set(LUGAR.x - 1.5 * s, LUGAR.y - 1.1 * s, -lejania);
      encarar(grupo.position.x, grupo.position.y);
      grupo.scale.setScalar(1 - 0.55 * s);
    },
    ocultar() {
      grupo.visible = false;
    },
  };
}
