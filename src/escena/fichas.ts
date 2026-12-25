import {
  BoxGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Shape, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry, type Object3D,
} from 'three';
import { PERSONAJES } from '../dibujos.ts';
import { texturaSiglas } from './texturas.ts';

type Trio = readonly [number, number, number];

// ---- Piezas compartidas: de tamaño 1, cada figura las escala ----

const esfera = new SphereGeometry(1, 20, 14);
const cilindro = new CylinderGeometry(1, 1, 1, 20);
const cono = new ConeGeometry(1, 1, 18);
const cubo = new BoxGeometry(1, 1, 1);
const rosca = new TorusGeometry(1, 0.28, 10, 26).rotateX(Math.PI / 2);

/** Gorro largo con la punta caída hacia un lado; la base queda en y = 0. */
const gorro = new ConeGeometry(0.31, 0.95, 22, 8).translate(0, 0.475, 0);
{
  const p = gorro.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / 0.95;
    p.setX(i, p.getX(i) + h * h * 0.3);
    p.setY(i, p.getY(i) - h * h * 0.1);
  }
  gorro.computeVertexNormals();
}

/** Cabeza de galleta con dos dentelladas arriba a la derecha. */
const cabezaMordida = (() => {
  const en = (grados: number, radio: number) => [Math.cos((grados * Math.PI) / 180) * radio, Math.sin((grados * Math.PI) / 180) * radio] as const;
  const contorno = new Shape();
  contorno.absarc(0, 0, 0.3, (80 * Math.PI) / 180, (375 * Math.PI) / 180);
  contorno.quadraticCurveTo(...en(30, 0.12), ...en(47, 0.25));
  contorno.quadraticCurveTo(...en(65, 0.12), ...en(80, 0.3));
  return new ExtrudeGeometry(contorno, { depth: 0.1, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 24 }).translate(0, 0, -0.05);
})();
const glaseado = new TubeGeometry(
  new CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => new Vector3((i - 3) * 0.045, i % 2 ? 0.025 : -0.025, 0))), 24, 0.018, 6,
);
const sonrisa = new TorusGeometry(0.13, 0.02, 6, 18, Math.PI * 0.8).rotateZ(Math.PI * 1.1);

/** Filo de luz cálida en el contorno: separa a los personajes del fondo. */
const filoDeLuz: MeshStandardMaterial['onBeforeCompile'] = (sombreador) => {
  sombreador.fragmentShader = sombreador.fragmentShader.replace('#include <opaque_fragment>', `
    outgoingLight += vec3(1.0, 0.82, 0.55) * 0.3 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
    #include <opaque_fragment>`);
};

const materiales = new Map<string, MeshStandardMaterial>();
function material(color: string): MeshStandardMaterial {
  let m = materiales.get(color);
  if (!m) {
    materiales.set(color, m = new MeshStandardMaterial({ color, roughness: 0.75 }));
    m.onBeforeCompile = filoDeLuz;
  }
  return m;
}

const BLANCO = '#fdfbf7';
const TINTA = '#1d0a12';
const ROJO = '#f51a45';
const PIEL = '#f0b08a';
const CUERO = '#4a2a20';
const ORO = '#ffc83d';
const nariz = new MeshStandardMaterial({ color: '#ff2a40', emissive: '#ff1530', emissiveIntensity: 0.9, roughness: 0.3 });
const cerveza = new MeshStandardMaterial({ color: '#f2a516', emissive: '#a85a00', emissiveIntensity: 0.35, roughness: 0.15 });

function poner(
  padre: Object3D, geometria: BufferGeometry, acabado: string | MeshStandardMaterial, posicion: Trio, escala: number | Trio = 1, giro: Trio = [0, 0, 0],
): Mesh {
  const pieza = new Mesh(geometria, typeof acabado === 'string' ? material(acabado) : acabado);
  const medidas: Trio = typeof escala === 'number' ? [escala, escala, escala] : escala;
  pieza.position.set(...posicion);
  pieza.scale.set(...medidas);
  pieza.rotation.set(...giro);
  // La sombra de los detalles no se nota y cuesta igual que la de las piezas grandes.
  pieza.castShadow = Math.max(...medidas) > 0.15;
  padre.add(pieza);
  return pieza;
}

function palo(padre: Object3D, color: string, desde: Trio, hasta: Trio, radio: number): void {
  const a = new Vector3(...desde);
  const b = new Vector3(...hasta);
  const pieza = poner(padre, cilindro, color, a.clone().lerp(b, 0.5).toArray(), [radio, a.distanceTo(b), radio]);
  pieza.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize());
}

function grupoEn(padre: Object3D, posicion: Trio): Group {
  const grupo = new Group();
  grupo.position.set(...posicion);
  padre.add(grupo);
  return grupo;
}

/** Ojos saltones, para que se noten desde lejos. `mirada` desvía cada pupila. */
function ojos(padre: Object3D, x: number, y: number, z: number, r: number, mirada: readonly [Trio, Trio] = [[0, 0, 0], [0, 0, 0]]): void {
  [-1, 1].forEach((lado, i) => {
    const [dx, dy] = mirada[i]!;
    poner(padre, esfera, BLANCO, [lado * x, y, z], r);
    poner(padre, esfera, TINTA, [lado * x + dx, y + dy, z + r * 0.62], r * 0.55);
  });
}

function pies(padre: Object3D, x: number, color: string, r = 0.13): void {
  for (const lado of [-1, 1]) poner(padre, esfera, color, [lado * x, r * 0.6, 0.08], [r, r * 0.7, r * 1.35]);
}

function gorroFiesta(padre: Object3D, posicion: Trio, escala: number, color: string, inclinado: number, ribete = BLANCO): Group {
  const grupo = grupoEn(padre, posicion);
  grupo.scale.setScalar(escala);
  grupo.rotation.z = inclinado;
  poner(grupo, gorro, color, [0, 0, 0]);
  poner(grupo, rosca, ribete, [0, 0, 0], [0.28, 0.3, 0.28]);
  poner(grupo, esfera, ribete === BLANCO ? BLANCO : ORO, [0.3, 0.85, 0], 0.11);
  return grupo;
}

function bufanda(padre: Object3D, y: number, r: number, color: string): void {
  poner(padre, rosca, color, [0, y, 0], [r, r * 1.2, r]);
  poner(padre, cubo, color, [r * 0.55, y - 0.15, r * 1.05], [0.1, 0.24, 0.05], [-0.15, 0, 0.12]);
}

// ---- Personajes: miran hacia +z y pisan en y = 0 ----

interface Modelo {
  /** Hasta dónde llega la figura; encima va el letrero. */
  alto: number;
  /** Gesto de su turno a los `s` segundos. Con 0 queda en reposo. */
  gesto: (s: number) => void;
}

function santa(raiz: Group): Modelo {
  pies(raiz, 0.17, TINTA, 0.15);
  poner(raiz, esfera, ROJO, [0, 0.45, 0], [0.42, 0.38, 0.4]);
  poner(raiz, rosca, TINTA, [0, 0.42, 0], [0.385, 0.2, 0.365]);
  poner(raiz, cubo, ORO, [0, 0.42, 0.44], [0.17, 0.14, 0.06]);
  for (const lado of [-1, 1]) {
    poner(raiz, esfera, ROJO, [lado * 0.4, 0.55, 0.06], [0.13, 0.17, 0.13], [0, 0, lado * 0.6]);
    poner(raiz, esfera, BLANCO, [lado * 0.47, 0.42, 0.14], 0.1);
  }
  const cabeza = grupoEn(raiz, [0, 0.98, 0.02]);
  poner(cabeza, esfera, PIEL, [0, 0, 0], 0.26);
  poner(cabeza, esfera, BLANCO, [0, -0.16, 0.08], [0.28, 0.25, 0.22]);
  for (const lado of [-1, 1]) {
    poner(cabeza, esfera, BLANCO, [lado * 0.09, -0.05, 0.28], [0.11, 0.05, 0.06], [0, 0, lado * -0.35]);
    poner(cabeza, esfera, '#ff6b6b', [lado * 0.17, 0, 0.2], 0.065);
  }
  poner(cabeza, esfera, '#ff4b4b', [0, 0.02, 0.29], 0.075);
  // Cada ojo por su lado: ya lleva unas cuantas.
  ojos(cabeza, 0.09, 0.1, 0.21, 0.07, [[0.02, 0.02, 0], [0.025, -0.025, 0]]);
  gorroFiesta(cabeza, [0, 0.21, -0.05], 0.88, ROJO, -0.2);
  return {
    alto: 1.85,
    gesto(s) {
      raiz.rotation.z = Math.sin(s * 1.9) * 0.17;
      raiz.rotation.x = Math.sin(s * 2.6) * 0.07;
    },
  };
}

function reno(raiz: Group): Modelo {
  const pelo = '#c26d2c';
  const claro = '#e9c39c';
  pies(raiz, 0.15, CUERO);
  poner(raiz, esfera, pelo, [0, 0.42, 0], [0.29, 0.36, 0.27]);
  poner(raiz, esfera, claro, [0, 0.38, 0.1], [0.2, 0.26, 0.2]);
  for (const lado of [-1, 1]) poner(raiz, esfera, pelo, [lado * 0.29, 0.45, 0.1], [0.08, 0.17, 0.09], [0, 0, lado * 0.45]);
  bufanda(raiz, 0.72, 0.2, '#10c46c');
  const cabeza = grupoEn(raiz, [0, 0.93, 0.03]);
  poner(cabeza, esfera, pelo, [0, 0, 0], [0.25, 0.26, 0.25]);
  poner(cabeza, esfera, claro, [0, -0.08, 0.2], [0.18, 0.14, 0.16]);
  poner(cabeza, esfera, nariz, [0, -0.01, 0.37], 0.1);
  ojos(cabeza, 0.1, 0.11, 0.19, 0.07);
  for (const lado of [-1, 1]) {
    poner(cabeza, esfera, pelo, [lado * 0.3, 0.1, 0], [0.15, 0.07, 0.05], [0, 0, lado * 0.35]);
    palo(cabeza, '#e8cfa6', [lado * 0.1, 0.2, 0], [lado * 0.3, 0.48, 0], 0.035);
    palo(cabeza, '#e8cfa6', [lado * 0.3, 0.48, 0], [lado * 0.27, 0.74, 0], 0.032);
    palo(cabeza, '#e8cfa6', [lado * 0.3, 0.48, 0], [lado * 0.5, 0.62, 0], 0.03);
    palo(cabeza, '#e8cfa6', [lado * 0.2, 0.34, 0], [lado * 0.42, 0.38, 0.02], 0.028);
  }
  return {
    alto: 1.7,
    gesto(s) {
      const fuerza = Math.max(0, Math.sin(s * 1.6));
      cabeza.rotation.z = Math.sin(s * 11) * 0.2 * fuerza;
      raiz.position.y = Math.abs(Math.sin(s * 3)) * 0.05;
    },
  };
}

function muñeco(raiz: Group): Modelo {
  const sombrero = '#4a1fa8';
  poner(raiz, esfera, BLANCO, [0, 0.33, 0], [0.38, 0.34, 0.36]);
  poner(raiz, esfera, BLANCO, [0, 0.76, 0], [0.27, 0.25, 0.26]);
  for (const y of [0.68, 0.82]) poner(raiz, esfera, TINTA, [0, y, 0.26], 0.035);
  for (const lado of [-1, 1]) {
    palo(raiz, CUERO, [lado * 0.22, 0.8, 0.03], [lado * 0.5, 0.98, 0.08], 0.028);
    palo(raiz, CUERO, [lado * 0.42, 0.93, 0.07], [lado * 0.52, 0.88, 0.1], 0.022);
  }
  bufanda(raiz, 0.97, 0.18, ROJO);
  const cabeza = grupoEn(raiz, [0, 1.15, 0]);
  poner(cabeza, esfera, BLANCO, [0, 0, 0], 0.23);
  poner(cabeza, cono, '#f07f1f', [0, -0.01, 0.35], [0.06, 0.3, 0.06], [Math.PI / 2, 0, 0]);
  for (const lado of [-1, 1]) poner(cabeza, esfera, TINTA, [lado * 0.09, 0.07, 0.2], 0.042);
  for (const x of [-0.1, -0.04, 0.04, 0.1]) poner(cabeza, esfera, TINTA, [x, -0.13 + x * x * 3, 0.2], 0.02);
  poner(cabeza, cilindro, sombrero, [0, 0.17, 0], [0.3, 0.035, 0.3]);
  poner(cabeza, cilindro, sombrero, [0, 0.33, 0], [0.19, 0.3, 0.19]);
  poner(cabeza, cilindro, ROJO, [0, 0.23, 0], [0.196, 0.07, 0.196]);
  return {
    alto: 1.72,
    gesto(s) {
      // La cabeza salta, da una vuelta en el aire y cae en su sitio.
      const ciclo = (s * 0.42) % 1;
      const vuelo = Math.min(ciclo / 0.45, 1);
      cabeza.position.y = 1.15 + Math.sin(vuelo * Math.PI) * 0.26;
      cabeza.rotation.y = vuelo * Math.PI * 2;
    },
  };
}

function pinguino(raiz: Group): Modelo {
  const lomo = '#2a45c9';
  for (const lado of [-1, 1]) poner(raiz, esfera, '#f59a1b', [lado * 0.15, 0.05, 0.14], [0.13, 0.05, 0.18]);
  poner(raiz, esfera, lomo, [0, 0.55, 0], [0.36, 0.5, 0.33]);
  poner(raiz, esfera, BLANCO, [0, 0.45, 0.09], [0.28, 0.37, 0.27]);
  for (const lado of [-1, 1]) poner(raiz, esfera, BLANCO, [lado * 0.11, 0.8, 0.15], [0.13, 0.14, 0.13]);
  ojos(raiz, 0.1, 0.83, 0.25, 0.065);
  poner(raiz, cono, '#f59a1b', [0, 0.72, 0.36], [0.085, 0.2, 0.06], [Math.PI / 2, 0, 0]);
  const aletas = [-1, 1].map((lado) => {
    const aleta = grupoEn(raiz, [lado * 0.32, 0.68, 0]);
    poner(aleta, esfera, lomo, [lado * 0.05, -0.17, 0.02], [0.05, 0.21, 0.11]);
    return aleta;
  });
  // Orejeras.
  const diadema = poner(raiz, rosca, ROJO, [0, 0.8, 0], [0.3, 0.12, 0.3], [Math.PI / 2, 0, 0]);
  diadema.scale.set(0.31, 0.12, 0.3);
  for (const lado of [-1, 1]) poner(raiz, esfera, '#ff5470', [lado * 0.33, 0.8, 0], [0.09, 0.14, 0.14]);
  return {
    alto: 1.2,
    gesto(s) {
      raiz.rotation.z = Math.sin(s * 5) * 0.17;
      raiz.position.y = Math.abs(Math.sin(s * 5)) * 0.05;
      aletas.forEach((aleta, i) => { aleta.rotation.z = (i ? 1 : -1) * Math.min(s * 2, 0.75 + 0.2 * Math.sin(s * 10)); });
    },
  };
}

function galleta(raiz: Group): Modelo {
  const masa = '#d97a2e';
  const azucar = '#fff4ea';
  for (const lado of [-1, 1]) {
    poner(raiz, esfera, masa, [lado * 0.16, 0.2, 0], [0.14, 0.24, 0.1], [0, 0, lado * 0.25]);
    poner(raiz, esfera, masa, [lado * 0.33, 0.68, 0], [0.24, 0.12, 0.095], [0, 0, lado * 0.35]);
    poner(raiz, glaseado, azucar, [lado * 0.18, 0.13, 0.1], 0.75);
    poner(raiz, glaseado, azucar, [lado * 0.44, 0.72, 0.085], [0.6, 0.75, 0.75], [0, 0, Math.PI / 2 + lado * 0.35]);
  }
  poner(raiz, esfera, masa, [0, 0.52, 0], [0.27, 0.32, 0.12]);
  poner(raiz, esfera, '#e2344f', [0, 0.6, 0.125], [0.045, 0.045, 0.03]);
  poner(raiz, esfera, '#2fb36b', [0, 0.46, 0.125], [0.045, 0.045, 0.03]);
  poner(raiz, cabezaMordida, masa, [0, 1.06, 0]);
  poner(raiz, glaseado, azucar, [-0.12, 1.24, 0.08], 0.85, [0, 0, 0.45]);
  ojos(raiz, 0.11, 1.09, 0.06, 0.06);
  poner(raiz, sonrisa, azucar, [0, 1.03, 0.085]);
  return {
    alto: 1.4,
    gesto(s) {
      // Gira como moneda y descansa de frente.
      const t = Math.min(((s / 2.4) % 1) / 0.5, 1);
      raiz.rotation.y = t * t * (3 - 2 * t) * Math.PI * 2;
      raiz.position.y = Math.sin(t * Math.PI) * 0.2;
    },
  };
}

function duende(raiz: Group): Modelo {
  const verde = '#22b52e';
  for (const lado of [-1, 1]) {
    for (const [i, color] of [BLANCO, ROJO, BLANCO].entries()) poner(raiz, cilindro, color, [lado * 0.11, 0.13 + i * 0.07, 0], [0.065, 0.07, 0.065]);
    poner(raiz, esfera, verde, [lado * 0.12, 0.07, 0.08], [0.1, 0.07, 0.17]);
    poner(raiz, esfera, ORO, [lado * 0.12, 0.15, 0.25], 0.045);
  }
  poner(raiz, cono, verde, [0, 0.55, 0], [0.33, 0.58, 0.3]);
  poner(raiz, rosca, ROJO, [0, 0.47, 0], [0.215, 0.2, 0.2]);
  const brazos = [-1, 1].map((lado) => {
    const brazo = grupoEn(raiz, [lado * 0.15, 0.68, 0.02]);
    poner(brazo, esfera, verde, [lado * 0.12, -0.08, 0], [0.16, 0.07, 0.07], [0, 0, lado * -0.6]);
    poner(brazo, esfera, PIEL, [lado * 0.25, -0.17, 0], 0.07);
    return brazo;
  });
  poner(raiz, esfera, PIEL, [0, 0.93, 0], [0.25, 0.23, 0.24]);
  for (const lado of [-1, 1]) {
    poner(raiz, cono, PIEL, [lado * 0.36, 0.97, 0], [0.085, 0.32, 0.05], [0, 0, lado * -1.25]);
    poner(raiz, esfera, '#ff8f7a', [lado * 0.15, 0.86, 0.17], 0.055);
  }
  ojos(raiz, 0.09, 0.96, 0.18, 0.07);
  poner(raiz, esfera, '#e08f6a', [0, 0.89, 0.25], 0.05);
  gorroFiesta(raiz, [0, 1.07, -0.01], 0.86, verde, 0.08, ROJO);
  return {
    alto: 1.85,
    gesto(s) {
      const brinco = Math.abs(Math.sin(s * 3.6));
      raiz.position.y = brinco * 0.24;
      brazos.forEach((brazo, i) => { brazo.rotation.z = (i ? 1 : -1) * brinco * 1.3; });
    },
  };
}

function pavo(raiz: Group): Modelo {
  const plumaje = '#b05a22';
  const COLORES = ['#a31fd1', '#ff7a14', '#2ec4ff', '#ff1f4b', '#2ec4ff', '#ff7a14', '#a31fd1'];
  const cola = COLORES.map((color, i) => {
    const pluma = grupoEn(raiz, [0, 0.42, -0.2 - Math.abs(i - 3) * 0.012]);
    poner(pluma, esfera, color, [0, 0.42, 0], [0.12, 0.33, 0.04]);
    poner(pluma, esfera, '#ffe08a', [0, 0.6, 0.02], [0.06, 0.09, 0.035]);
    return pluma;
  });
  for (const lado of [-1, 1]) {
    palo(raiz, '#f0a02a', [lado * 0.12, 0.05, 0.02], [lado * 0.12, 0.25, 0], 0.035);
    poner(raiz, esfera, '#f0a02a', [lado * 0.12, 0.04, 0.09], [0.1, 0.04, 0.14]);
  }
  poner(raiz, esfera, plumaje, [0, 0.45, 0], [0.33, 0.3, 0.33]);
  poner(raiz, esfera, '#cf8c54', [0, 0.42, 0.12], [0.24, 0.23, 0.24]);
  for (const lado of [-1, 1]) poner(raiz, esfera, plumaje, [lado * 0.32, 0.46, 0.02], [0.07, 0.17, 0.2], [0, 0, lado * 0.25]);
  poner(raiz, esfera, plumaje, [0, 0.75, 0.13], [0.12, 0.22, 0.12]);
  const cabeza = grupoEn(raiz, [0, 0.97, 0.16]);
  poner(cabeza, esfera, plumaje, [0, 0, 0], 0.17);
  ojos(cabeza, 0.075, 0.05, 0.12, 0.06, [[0.015, 0, 0], [-0.015, 0, 0]]);
  poner(cabeza, cono, ORO, [0, -0.03, 0.22], [0.06, 0.16, 0.05], [Math.PI / 2, 0, 0]);
  poner(cabeza, esfera, '#ff2a40', [0.03, -0.14, 0.17], [0.04, 0.1, 0.04]);
  gorroFiesta(cabeza, [0, 0.12, -0.02], 0.5, ROJO, -0.15);
  return {
    alto: 1.62,
    gesto(s) {
      // Presume la cola: de abanico recogido a rueda completa.
      const abierta = 0.55 + 0.45 * (0.5 - 0.5 * Math.cos(s * 2.4));
      cola.forEach((pluma, i) => { pluma.rotation.z = (3 - i) * 0.46 * abierta; });
      cabeza.position.z = 0.16 + Math.max(0, Math.sin(s * 4.8)) * 0.07;
    },
  };
}

function tarro(raiz: Group): Modelo {
  pies(raiz, 0.17, '#8f1d2c', 0.14);
  for (const lado of [-1, 1]) palo(raiz, CUERO, [lado * 0.15, 0.08, 0], [lado * 0.15, 0.25, 0], 0.05);
  poner(raiz, cilindro, cerveza, [0, 0.56, 0], [0.32, 0.6, 0.32]);
  for (const y of [0.28, 0.84]) poner(raiz, rosca, '#ffe3a3', [0, y, 0], [0.3, 0.18, 0.3]);
  // El asa es una rosca de pie, medio metida en el vaso.
  poner(raiz, rosca, '#ffe3a3', [0.38, 0.57, 0], [0.17, 0.22, 0.2], [Math.PI / 2, 0, 0]);
  const espuma: readonly [number, number, number, number][] = [
    [0, 0.93, 0, 0.27], [0.2, 0.92, 0.12, 0.15], [-0.2, 0.93, 0.12, 0.16], [0, 0.9, 0.24, 0.14],
    [-0.18, 0.92, -0.16, 0.17], [0.17, 0.93, -0.16, 0.16], [-0.16, 0.8, 0.26, 0.08],
  ];
  for (const [x, y, z, r] of espuma) poner(raiz, esfera, BLANCO, [x, y, z], r);
  ojos(raiz, 0.12, 0.62, 0.3, 0.08, [[0.02, 0, 0], [-0.02, 0, 0]]);
  poner(raiz, sonrisa, TINTA, [0, 0.5, 0.32]);
  palo(raiz, CUERO, [-0.3, 0.55, 0.05], [-0.48, 0.42, 0.14], 0.035);
  poner(raiz, esfera, BLANCO, [-0.5, 0.41, 0.15], 0.085);
  gorroFiesta(raiz, [-0.02, 1.13, -0.02], 0.72, ROJO, -0.18);
  const gota = poner(raiz, esfera, BLANCO, [-0.34, 0.9, 0.1], 0.001);
  return {
    alto: 1.75,
    gesto(s) {
      // Se inclina y se le va escurriendo la espuma.
      raiz.rotation.z = Math.sin(s * 2.1) * 0.2;
      const caida = (s * 0.7) % 1;
      gota.position.y = 0.9 - caida * caida * 0.82;
      gota.scale.setScalar(Math.max(0.001, 0.075 * Math.sin(caida * Math.PI)));
    },
  };
}

/** En el orden de `PERSONAJES`. */
const MODELOS = [santa, reno, muñeco, pinguino, galleta, duende, pavo, tarro];

export interface FichaEscena extends Modelo {
  grupo: Group;
  /** Lo que se aplasta y estira al saltar; el letrero queda fuera. */
  figura: Group;
  posicion: number;
  siglas: string;
  personaje: number;
  /** Segundos que lleva repitiendo su gesto. */
  reloj: number;
  enVuelo: boolean;
  enTrineo: boolean;
  /** Suelta lo propio de esta ficha; lo demás es compartido. */
  liberar: () => void;
}

export function crearFicha(personaje: number, siglas: string): FichaEscena {
  const figura = new Group();
  const raiz = grupoEn(figura, [0, 0, 0]);
  const modelo = MODELOS[personaje]!(raiz);
  modelo.gesto(0);

  const letrero = new Sprite(new SpriteMaterial({ map: texturaSiglas(siglas, PERSONAJES[personaje]!.color), transparent: true }));
  letrero.position.y = modelo.alto + 0.36;
  letrero.scale.setScalar(0.62);

  const grupo = new Group();
  grupo.add(figura, letrero);
  function liberar() {
    letrero.material.map?.dispose();
    letrero.material.dispose();
  }
  return { ...modelo, grupo, figura, posicion: 0, siglas, personaje, reloj: 0, enVuelo: false, enTrineo: false, liberar };
}

/** Aro luminoso bajo quien tiene el turno. */
export function crearAro(): Mesh<TorusGeometry, MeshBasicMaterial> {
  return new Mesh(new TorusGeometry(0.52, 0.045, 8, 40).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: '#fff3c4' }));
}

/** Trineo para bajar de la estrella a la plaza; mira hacia +z, como las fichas. */
export function crearTrineo(): Group {
  const trineo = new Group();
  const rojo = new MeshStandardMaterial({ color: '#f51a45', roughness: 0.4 });
  const oro = new MeshStandardMaterial({ color: '#ffc83d', roughness: 0.3, metalness: 0.5 });
  const tabla = new Mesh(new BoxGeometry(0.62, 0.08, 1.15).translate(0, 0.02, 0), rojo);
  const frente = new Mesh(new BoxGeometry(0.62, 0.42, 0.08).rotateX(0.5).translate(0, 0.2, 0.62), rojo);
  trineo.add(tabla, frente);
  for (const lado of [-1, 1]) trineo.add(new Mesh(new BoxGeometry(0.07, 0.07, 1.4).translate(lado * 0.27, -0.09, 0.06), oro));
  return trineo;
}
