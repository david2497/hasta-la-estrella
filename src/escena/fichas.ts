import {
  BoxGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Shape, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry, type Object3D,
} from 'three';
import { PERSONAJES } from '../dibujos.ts';
import type { Animo } from '../vista.ts';
import { texturaSiglas } from './texturas.ts';
import { unir } from './unir.ts';

type Trio = readonly [number, number, number];

// ---- Piezas compartidas: de tamaño 1, cada figura las escala ----

const esfera = new SphereGeometry(1, 20, 14);
/** Para lo chico: a su tamaño no se distinguen de la otra. */
const esferaMediana = new SphereGeometry(1, 14, 10);
const esferaChica = new SphereGeometry(1, 10, 8);
const cilindro = new CylinderGeometry(1, 1, 1, 20);
const cono = new ConeGeometry(1, 1, 16);
const cubo = new BoxGeometry(1, 1, 1);
const rosca = new TorusGeometry(1, 0.28, 8, 22).rotateX(Math.PI / 2);

/** Gorro largo con la punta caída hacia un lado; la base queda en y = 0. */
const gorro = new ConeGeometry(0.31, 0.95, 18, 6, true).translate(0, 0.475, 0);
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
  return new ExtrudeGeometry(contorno, { depth: 0.1, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 16 }).translate(0, 0, -0.05);
})();
const glaseado = new TubeGeometry(
  new CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => new Vector3((i - 3) * 0.045, i % 2 ? 0.025 : -0.025, 0))), 18, 0.018, 5,
);
const sonrisa = new TorusGeometry(0.13, 0.02, 6, 18, Math.PI * 0.8).rotateZ(Math.PI * 1.1);

// ---- Acabados ----

/** `filo`: luz en el contorno, que separa del fondo; `grano`: superficie áspera; `brillo`: chispas, como de escarcha. */
interface Acabado { rugoso: number; filo: number; grano?: number; brillo?: number; opaco?: number; emite?: readonly [string, number] }

const ACABADOS = {
  mate: { rugoso: 0.75, filo: 0.3 },
  tela: { rugoso: 1, filo: 0.6, grano: 0.22 },
  pulido: { rugoso: 0.28, filo: 0.35 },
  nieve: { rugoso: 0.9, filo: 0.25, brillo: 1.1 },
  masa: { rugoso: 0.85, filo: 0.3, grano: 0.4 },
  azucar: { rugoso: 0.4, filo: 0.2, brillo: 0.8 },
  cerveza: { rugoso: 0.2, filo: 0.3, emite: ['#a85a00', 0.35] },
  vidrio: { rugoso: 0.04, filo: 0.9, opaco: 0.28 },
  nariz: { rugoso: 0.3, filo: 0.3, emite: ['#ff1530', 0.9] },
} satisfies Record<string, Acabado>;

/** Lo propio de la ficha que se está armando: así cada una se puede tiznar sin ensuciar a las demás. */
let taller = { materiales: new Map<string, MeshStandardMaterial>(), tizne: { value: 0 } };

function material(color: string, nombre: keyof typeof ACABADOS = 'mate'): MeshStandardMaterial {
  const { materiales, tizne } = taller;
  const clave = `${color}-${nombre}`;
  const hecho = materiales.get(clave);
  if (hecho) return hecho;

  const { rugoso, filo, grano = 0, brillo = 0, opaco = 1, emite }: Acabado = ACABADOS[nombre];
  const m = new MeshStandardMaterial({ color, transparent: opaco < 1, opacity: opaco, depthWrite: opaco === 1 });
  // Va en los vértices: así las piezas de distinto acabado se funden en una sola.
  m.userData.porVertice = { acabado: [rugoso, filo, grano, brillo] };
  if (emite) {
    m.emissive.set(emite[0]);
    m.emissiveIntensity = emite[1];
  }
  m.onBeforeCompile = (sombreador) => {
    sombreador.uniforms.tizne = tizne;
    sombreador.vertexShader = sombreador.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 acabado;\nvarying vec4 vAcabado;\nvarying vec3 vPunto;')
      // Sin la escala de la ficha: al respirar o aplastarse, el grano se deslizaría.
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAcabado = acabado;\nvPunto = position;');
    sombreador.fragmentShader = sombreador.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vAcabado;
        varying vec3 vPunto;
        uniform float tizne;
        float azarEn(vec3 p) {
          p = fract(p * 0.3183099 + 0.1) * 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vAcabado.x;')
      .replace('#include <opaque_fragment>', `
        outgoingLight *= 1.0 + vAcabado.z * (azarEn(floor(vPunto * 42.0)) - 0.5);
        float chispa = azarEn(floor(vPunto * 34.0) + 3.0);
        outgoingLight += vAcabado.w * step(0.93, chispa) * pow(max(0.0, sin(chispa * 400.0 + (vViewPosition.x + vViewPosition.y) * 7.0)), 3.0);
        outgoingLight += vec3(1.0, 0.82, 0.55) * vAcabado.y * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        float mancha = 0.5 + 0.5 * sin(vPunto.x * 11.0) * sin(vPunto.y * 13.0 + 1.0) * sin(vPunto.z * 12.0 + 2.0);
        outgoingLight = mix(outgoingLight, outgoingLight * 0.07 + 0.006, tizne * (0.78 + 0.22 * mancha));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ficha';
  materiales.set(clave, m);
  return m;
}
const tela = (color: string) => material(color, 'tela');

const BLANCO = '#fdfbf7';
const TINTA = '#1d0a12';
const ROJO = '#f51a45';
const PIEL = '#f0b08a';
const CUERO = '#4a2a20';
const ORO = '#ffc83d';
/** Compartidos y sin tizne: los ojos quedan blancos aunque la cara esté negra. */
const blancoOjo = new MeshStandardMaterial({ color: '#fdfbf7', roughness: 0.2 });
const tintaOjo = new MeshStandardMaterial({ color: '#1d0a12', roughness: 0.2 });

function poner(
  padre: Object3D, geometria: BufferGeometry, acabado: string | MeshStandardMaterial, posicion: Trio, escala: number | Trio = 1, giro: Trio = [0, 0, 0],
): Mesh {
  const medidas: Trio = typeof escala === 'number' ? [escala, escala, escala] : escala;
  const mayor = Math.max(...medidas);
  const forma = geometria !== esfera || mayor > 0.2 ? geometria : mayor > 0.085 ? esferaMediana : esferaChica;
  const pieza = new Mesh(forma, typeof acabado === 'string' ? material(acabado) : acabado);
  pieza.position.set(...posicion);
  pieza.scale.set(...medidas);
  pieza.rotation.set(...giro);
  // La sombra de los detalles no se nota y cuesta igual que la de las piezas grandes.
  pieza.castShadow = mayor > 0.15;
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

/** Lo que se mueve por su cuenta. Todo lo demás se funde al terminar la ficha. */
function articulacion(padre: Object3D, posicion: Trio): Group {
  const grupo = grupoEn(padre, posicion);
  grupo.userData.suelto = true;
  return grupo;
}

/** La parte de la cara que se mueve. */
interface Cara {
  /** `abierto` de 0 a 1; `x` e `y` desvían las pupilas, en radios del ojo. */
  mirar: (abierto: number, x: number, y: number) => void;
  enojar: (si: boolean) => void;
}

/** Ojos saltones, para que se noten desde lejos. `mirada` desvía cada pupila; sin `blanco` son dos carbones. */
function ojos(
  padre: Object3D, x: number, y: number, z: number, r: number, mirada: readonly [Trio, Trio] = [[0, 0, 0], [0, 0, 0]], blanco = true,
): Cara {
  // Los dos ojos hacen siempre lo mismo, así que van juntos.
  const par = articulacion(padre, [0, y, z]);
  const pupilas = articulacion(par, [0, 0, 0]);
  const cejas = articulacion(padre, [0, y, z]);
  cejas.visible = false;
  const alzada = Math.max(r, 0.06);
  [-1, 1].forEach((lado, i) => {
    const [dx, dy] = mirada[i]!;
    if (blanco) poner(par, esfera, blancoOjo, [lado * x, 0, 0], r);
    poner(pupilas, esfera, tintaOjo, [lado * x + dx, dy, blanco ? r * 0.62 : 0], blanco ? r * 0.55 : r);
    poner(cejas, cubo, tintaOjo, [lado * x, alzada * 1.05, alzada * 0.85], [0.13, 0.035, 0.04], [0, 0, lado * 0.5]);
  });
  return {
    mirar(abierto, mx, my) {
      par.scale.y = Math.max(abierto, 0.12);
      if (blanco) pupilas.position.set(mx * r, my * r, 0);
    },
    enojar(si) { cejas.visible = si; },
  };
}

/** Mejillas y nariz que se van poniendo rojas con los tragos: crecen con la ebriedad, de 0 a 1. */
function colorete(padre: Object3D, r: number, ...puntos: Trio[]): (ebriedad: number) => void {
  const manchas = new InstancedMesh(esferaChica, new MeshStandardMaterial({ color: '#ff2f4a', roughness: 0.6 }), puntos.length);
  padre.add(manchas);
  const lugar = new Matrix4();
  let puesta = -1;
  return (ebriedad) => {
    if (ebriedad === puesta) return;
    puesta = ebriedad;
    manchas.visible = ebriedad > 0.06;
    const radio = r * (0.55 + 0.45 * ebriedad);
    puntos.forEach((punto, i) => manchas.setMatrixAt(i, lugar.makeScale(radio, radio, radio).setPosition(...punto)));
    manchas.instanceMatrix.needsUpdate = true;
  };
}

function pies(padre: Object3D, x: number, color: string, r = 0.13): void {
  for (const lado of [-1, 1]) poner(padre, esfera, color, [lado * x, r * 0.6, 0.08], [r, r * 0.7, r * 1.35]);
}

function gorroFiesta(padre: Object3D, posicion: Trio, escala: number, color: string, inclinado: number, ribete = BLANCO): Group {
  const grupo = grupoEn(padre, posicion);
  grupo.scale.setScalar(escala);
  grupo.rotation.z = inclinado;
  poner(grupo, gorro, tela(color), [0, 0, 0]);
  poner(grupo, rosca, tela(ribete), [0, 0, 0], [0.28, 0.3, 0.28]);
  poner(grupo, esfera, ribete === BLANCO ? tela(BLANCO) : material(ORO, 'pulido'), [0.3, 0.85, 0], 0.11);
  return grupo;
}

function bufanda(padre: Object3D, y: number, r: number, color: string): void {
  poner(padre, rosca, tela(color), [0, y, 0], [r, r * 1.2, r]);
  poner(padre, cubo, tela(color), [r * 0.55, y - 0.15, r * 1.05], [0.1, 0.24, 0.05], [-0.15, 0, 0.12]);
}

// ---- Personajes: miran hacia +z y pisan en y = 0 ----

interface Modelo {
  /** Hasta dónde llega la figura; encima va el letrero. */
  alto: number;
  /** Gesto de su turno a los `s` segundos. Con 0 queda en reposo. */
  gesto: (s: number) => void;
  cara: Cara;
  sonrojar: (ebriedad: number) => void;
  /** Adonde se lleva la jarra. */
  boca: Trio;
}

function santa(raiz: Group): Modelo {
  pies(raiz, 0.17, TINTA, 0.15);
  poner(raiz, esfera, tela(ROJO), [0, 0.45, 0], [0.42, 0.38, 0.4]);
  poner(raiz, rosca, TINTA, [0, 0.42, 0], [0.385, 0.2, 0.365]);
  poner(raiz, cubo, material(ORO, 'pulido'), [0, 0.42, 0.44], [0.17, 0.14, 0.06]);
  for (const lado of [-1, 1]) {
    poner(raiz, esfera, tela(ROJO), [lado * 0.4, 0.55, 0.06], [0.13, 0.17, 0.13], [0, 0, lado * 0.6]);
    poner(raiz, esfera, BLANCO, [lado * 0.47, 0.42, 0.14], 0.1);
  }
  const cabeza = grupoEn(raiz, [0, 0.98, 0.02]);
  poner(cabeza, esfera, PIEL, [0, 0, 0], 0.26);
  poner(cabeza, esfera, tela(BLANCO), [0, -0.16, 0.08], [0.28, 0.25, 0.22]);
  for (const lado of [-1, 1]) {
    poner(cabeza, esfera, BLANCO, [lado * 0.09, -0.05, 0.28], [0.11, 0.05, 0.06], [0, 0, lado * -0.35]);
    poner(cabeza, esfera, '#ff6b6b', [lado * 0.17, 0, 0.2], 0.065);
  }
  poner(cabeza, esfera, '#ff4b4b', [0, 0.02, 0.29], 0.075);
  // Cada ojo por su lado: ya lleva unas cuantas.
  const cara = ojos(cabeza, 0.09, 0.1, 0.21, 0.07, [[0.02, 0.02, 0], [0.025, -0.025, 0]]);
  gorroFiesta(cabeza, [0, 0.21, -0.05], 0.88, ROJO, -0.2);
  return {
    alto: 1.85,
    cara,
    sonrojar: colorete(cabeza, 0.08, [-0.18, -0.03, 0.2], [0.18, -0.03, 0.2], [0, 0.02, 0.29]),
    boca: [0, 0.87, 0.36],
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
  poner(raiz, esfera, tela(pelo), [0, 0.42, 0], [0.29, 0.36, 0.27]);
  poner(raiz, esfera, tela(claro), [0, 0.38, 0.1], [0.2, 0.26, 0.2]);
  for (const lado of [-1, 1]) poner(raiz, esfera, tela(pelo), [lado * 0.29, 0.45, 0.1], [0.08, 0.17, 0.09], [0, 0, lado * 0.45]);
  bufanda(raiz, 0.72, 0.2, '#10c46c');
  const cabeza = articulacion(raiz, [0, 0.93, 0.03]);
  poner(cabeza, esfera, tela(pelo), [0, 0, 0], [0.25, 0.26, 0.25]);
  poner(cabeza, esfera, claro, [0, -0.08, 0.2], [0.18, 0.14, 0.16]);
  poner(cabeza, esfera, material('#ff2a40', 'nariz'), [0, -0.01, 0.37], 0.1);
  const cara = ojos(cabeza, 0.1, 0.11, 0.19, 0.07);
  for (const lado of [-1, 1]) {
    poner(cabeza, esfera, pelo, [lado * 0.3, 0.1, 0], [0.15, 0.07, 0.05], [0, 0, lado * 0.35]);
    palo(cabeza, '#e8cfa6', [lado * 0.1, 0.2, 0], [lado * 0.3, 0.48, 0], 0.035);
    palo(cabeza, '#e8cfa6', [lado * 0.3, 0.48, 0], [lado * 0.27, 0.74, 0], 0.032);
    palo(cabeza, '#e8cfa6', [lado * 0.3, 0.48, 0], [lado * 0.5, 0.62, 0], 0.03);
    palo(cabeza, '#e8cfa6', [lado * 0.2, 0.34, 0], [lado * 0.42, 0.38, 0.02], 0.028);
  }
  return {
    alto: 1.7,
    cara,
    sonrojar: colorete(cabeza, 0.07, [-0.18, 0, 0.16], [0.18, 0, 0.16]),
    boca: [0, 0.8, 0.42],
    gesto(s) {
      const fuerza = Math.max(0, Math.sin(s * 1.6));
      cabeza.rotation.z = Math.sin(s * 11) * 0.2 * fuerza;
      raiz.position.y = Math.abs(Math.sin(s * 3)) * 0.05;
    },
  };
}

function muñeco(raiz: Group): Modelo {
  const sombrero = '#4a1fa8';
  const nieve = material(BLANCO, 'nieve');
  poner(raiz, esfera, nieve, [0, 0.33, 0], [0.38, 0.34, 0.36]);
  poner(raiz, esfera, nieve, [0, 0.76, 0], [0.27, 0.25, 0.26]);
  for (const y of [0.68, 0.82]) poner(raiz, esfera, TINTA, [0, y, 0.26], 0.035);
  for (const lado of [-1, 1]) {
    palo(raiz, CUERO, [lado * 0.22, 0.8, 0.03], [lado * 0.5, 0.98, 0.08], 0.028);
    palo(raiz, CUERO, [lado * 0.42, 0.93, 0.07], [lado * 0.52, 0.88, 0.1], 0.022);
  }
  bufanda(raiz, 0.97, 0.18, ROJO);
  const cabeza = articulacion(raiz, [0, 1.15, 0]);
  poner(cabeza, esfera, nieve, [0, 0, 0], 0.23);
  poner(cabeza, cono, '#f07f1f', [0, -0.01, 0.35], [0.06, 0.3, 0.06], [Math.PI / 2, 0, 0]);
  const cara = ojos(cabeza, 0.09, 0.07, 0.2, 0.042, undefined, false);
  for (const x of [-0.1, -0.04, 0.04, 0.1]) poner(cabeza, esfera, TINTA, [x, -0.13 + x * x * 3, 0.2], 0.02);
  poner(cabeza, cilindro, tela(sombrero), [0, 0.17, 0], [0.3, 0.035, 0.3]);
  poner(cabeza, cilindro, tela(sombrero), [0, 0.33, 0], [0.19, 0.3, 0.19]);
  poner(cabeza, cilindro, ROJO, [0, 0.23, 0], [0.196, 0.07, 0.196]);
  return {
    alto: 1.72,
    cara,
    sonrojar: colorete(cabeza, 0.055, [-0.14, -0.04, 0.17], [0.14, -0.04, 0.17]),
    boca: [0, 1.02, 0.27],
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
  poner(raiz, esfera, material(lomo, 'pulido'), [0, 0.55, 0], [0.36, 0.5, 0.33]);
  poner(raiz, esfera, BLANCO, [0, 0.45, 0.09], [0.28, 0.37, 0.27]);
  for (const lado of [-1, 1]) poner(raiz, esfera, BLANCO, [lado * 0.11, 0.8, 0.15], [0.13, 0.14, 0.13]);
  const cara = ojos(raiz, 0.1, 0.83, 0.25, 0.065);
  poner(raiz, cono, '#f59a1b', [0, 0.72, 0.36], [0.085, 0.2, 0.06], [Math.PI / 2, 0, 0]);
  const aletas = [-1, 1].map((lado) => {
    const aleta = articulacion(raiz, [lado * 0.32, 0.68, 0]);
    poner(aleta, esfera, material(lomo, 'pulido'), [lado * 0.05, -0.17, 0.02], [0.05, 0.21, 0.11]);
    return aleta;
  });
  // Orejeras.
  const diadema = poner(raiz, rosca, ROJO, [0, 0.8, 0], [0.3, 0.12, 0.3], [Math.PI / 2, 0, 0]);
  diadema.scale.set(0.31, 0.12, 0.3);
  for (const lado of [-1, 1]) poner(raiz, esfera, tela('#ff5470'), [lado * 0.33, 0.8, 0], [0.09, 0.14, 0.14]);
  return {
    alto: 1.2,
    cara,
    sonrojar: colorete(raiz, 0.055, [-0.19, 0.73, 0.22], [0.19, 0.73, 0.22]),
    boca: [0, 0.68, 0.46],
    gesto(s) {
      raiz.rotation.z = Math.sin(s * 5) * 0.17;
      raiz.position.y = Math.abs(Math.sin(s * 5)) * 0.05;
      aletas.forEach((aleta, i) => { aleta.rotation.z = (i ? 1 : -1) * Math.min(s * 2, 0.75 + 0.2 * Math.sin(s * 10)); });
    },
  };
}

function galleta(raiz: Group): Modelo {
  const masa = material('#d97a2e', 'masa');
  const azucar = material('#fff4ea', 'azucar');
  for (const lado of [-1, 1]) {
    poner(raiz, esfera, masa, [lado * 0.16, 0.2, 0], [0.14, 0.24, 0.1], [0, 0, lado * 0.25]);
    poner(raiz, esfera, masa, [lado * 0.33, 0.68, 0], [0.24, 0.12, 0.095], [0, 0, lado * 0.35]);
    poner(raiz, glaseado, azucar, [lado * 0.18, 0.13, 0.1], 0.75);
    poner(raiz, glaseado, azucar, [lado * 0.44, 0.72, 0.085], [0.6, 0.75, 0.75], [0, 0, Math.PI / 2 + lado * 0.35]);
  }
  poner(raiz, esfera, masa, [0, 0.52, 0], [0.27, 0.32, 0.12]);
  poner(raiz, esfera, material('#e2344f', 'azucar'), [0, 0.6, 0.125], [0.045, 0.045, 0.03]);
  poner(raiz, esfera, material('#2fb36b', 'azucar'), [0, 0.46, 0.125], [0.045, 0.045, 0.03]);
  poner(raiz, cabezaMordida, masa, [0, 1.06, 0]);
  poner(raiz, glaseado, azucar, [-0.12, 1.24, 0.08], 0.85, [0, 0, 0.45]);
  const cara = ojos(raiz, 0.11, 1.09, 0.06, 0.06);
  poner(raiz, sonrisa, azucar, [0, 1.03, 0.085]);
  return {
    alto: 1.4,
    cara,
    sonrojar: colorete(raiz, 0.05, [-0.18, 1.01, 0.06], [0.18, 1.01, 0.06]),
    boca: [0, 0.99, 0.16],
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
    poner(raiz, esfera, material(ORO, 'pulido'), [lado * 0.12, 0.15, 0.25], 0.045);
  }
  poner(raiz, cono, tela(verde), [0, 0.55, 0], [0.33, 0.58, 0.3]);
  poner(raiz, rosca, ROJO, [0, 0.47, 0], [0.215, 0.2, 0.2]);
  const brazos = [-1, 1].map((lado) => {
    const brazo = articulacion(raiz, [lado * 0.15, 0.68, 0.02]);
    poner(brazo, esfera, tela(verde), [lado * 0.12, -0.08, 0], [0.16, 0.07, 0.07], [0, 0, lado * -0.6]);
    poner(brazo, esfera, PIEL, [lado * 0.25, -0.17, 0], 0.07);
    return brazo;
  });
  poner(raiz, esfera, PIEL, [0, 0.93, 0], [0.25, 0.23, 0.24]);
  for (const lado of [-1, 1]) {
    poner(raiz, cono, PIEL, [lado * 0.36, 0.97, 0], [0.085, 0.32, 0.05], [0, 0, lado * -1.25]);
    poner(raiz, esfera, '#ff8f7a', [lado * 0.15, 0.86, 0.17], 0.055);
  }
  const cara = ojos(raiz, 0.09, 0.96, 0.18, 0.07);
  poner(raiz, esfera, '#e08f6a', [0, 0.89, 0.25], 0.05);
  gorroFiesta(raiz, [0, 1.07, -0.01], 0.86, verde, 0.08, ROJO);
  return {
    alto: 1.85,
    cara,
    sonrojar: colorete(raiz, 0.068, [-0.15, 0.86, 0.17], [0.15, 0.86, 0.17], [0, 0.89, 0.25]),
    boca: [0, 0.82, 0.27],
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
    const pluma = articulacion(raiz, [0, 0.42, -0.2 - Math.abs(i - 3) * 0.012]);
    poner(pluma, esfera, material(color, 'pulido'), [0, 0.42, 0], [0.12, 0.33, 0.04]);
    poner(pluma, esfera, material('#ffe08a', 'pulido'), [0, 0.6, 0.02], [0.06, 0.09, 0.035]);
    return pluma;
  });
  for (const lado of [-1, 1]) {
    palo(raiz, '#f0a02a', [lado * 0.12, 0.05, 0.02], [lado * 0.12, 0.25, 0], 0.035);
    poner(raiz, esfera, '#f0a02a', [lado * 0.12, 0.04, 0.09], [0.1, 0.04, 0.14]);
  }
  poner(raiz, esfera, tela(plumaje), [0, 0.45, 0], [0.33, 0.3, 0.33]);
  poner(raiz, esfera, '#cf8c54', [0, 0.42, 0.12], [0.24, 0.23, 0.24]);
  for (const lado of [-1, 1]) poner(raiz, esfera, plumaje, [lado * 0.32, 0.46, 0.02], [0.07, 0.17, 0.2], [0, 0, lado * 0.25]);
  poner(raiz, esfera, plumaje, [0, 0.75, 0.13], [0.12, 0.22, 0.12]);
  const cabeza = articulacion(raiz, [0, 0.97, 0.16]);
  poner(cabeza, esfera, plumaje, [0, 0, 0], 0.17);
  const cara = ojos(cabeza, 0.075, 0.05, 0.12, 0.06, [[0.015, 0, 0], [-0.015, 0, 0]]);
  poner(cabeza, cono, ORO, [0, -0.03, 0.22], [0.06, 0.16, 0.05], [Math.PI / 2, 0, 0]);
  poner(cabeza, esfera, '#ff2a40', [0.03, -0.14, 0.17], [0.04, 0.1, 0.04]);
  gorroFiesta(cabeza, [0, 0.12, -0.02], 0.5, ROJO, -0.15);
  return {
    alto: 1.62,
    cara,
    sonrojar: colorete(cabeza, 0.05, [-0.12, -0.04, 0.1], [0.12, -0.04, 0.1]),
    boca: [0, 0.9, 0.45],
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
  poner(raiz, cilindro, material('#f2a516', 'cerveza'), [0, 0.56, 0], [0.29, 0.56, 0.29]);
  poner(raiz, cilindro, material('#fff3d0', 'vidrio'), [0, 0.56, 0], [0.33, 0.62, 0.33]);
  for (const y of [0.28, 0.84]) poner(raiz, rosca, material('#ffe3a3', 'pulido'), [0, y, 0], [0.3, 0.18, 0.3]);
  // El asa es una rosca de pie, medio metida en el vaso.
  poner(raiz, rosca, material('#ffe3a3', 'pulido'), [0.38, 0.57, 0], [0.17, 0.22, 0.2], [Math.PI / 2, 0, 0]);
  const espuma: readonly [number, number, number, number][] = [
    [0, 0.93, 0, 0.27], [0.2, 0.92, 0.12, 0.15], [-0.2, 0.93, 0.12, 0.16], [0, 0.9, 0.24, 0.14],
    [-0.18, 0.92, -0.16, 0.17], [0.17, 0.93, -0.16, 0.16], [-0.16, 0.8, 0.26, 0.08],
  ];
  for (const [x, y, z, r] of espuma) poner(raiz, esfera, BLANCO, [x, y, z], r);
  const cara = ojos(raiz, 0.12, 0.62, 0.3, 0.08, [[0.02, 0, 0], [-0.02, 0, 0]]);
  poner(raiz, sonrisa, TINTA, [0, 0.5, 0.335]);
  palo(raiz, CUERO, [-0.3, 0.55, 0.05], [-0.48, 0.42, 0.14], 0.035);
  poner(raiz, esfera, BLANCO, [-0.5, 0.41, 0.15], 0.085);
  gorroFiesta(raiz, [-0.02, 1.13, -0.02], 0.72, ROJO, -0.18);
  const gota = articulacion(raiz, [-0.34, 0.9, 0.1]);
  poner(gota, esferaChica, BLANCO, [0, 0, 0]).castShadow = false;
  return {
    alto: 1.75,
    cara,
    sonrojar: colorete(raiz, 0.055, [-0.22, 0.53, 0.23], [0.22, 0.53, 0.23]),
    boca: [0, 0.5, 0.36],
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
  /** Dentro de la figura: respiración, balanceo y reacciones. */
  vida: Group;
  jarra: Group;
  tizne: { value: number };
  animo: Animo | null;
  /** Segundos que lleva actuando su ánimo; negativo mientras la cámara llega. */
  relojAnimo: number;
  /** Sorbos que lleva, de 0 a 1: enrojece y se balancea. */
  ebriedad: number;
  /** Van de 0 a 1 y se pasan solos. */
  mareo: number;
  hollin: number;
  /** La fase terminó con la ficha en el aire: acaba de caer antes de soltar el ánimo. */
  cayendo: boolean;
  /** Hacia dónde se vuelve para mirar a quien juega. */
  giro: number;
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

/** El tarro usa todos los sombreadores de las fichas: prepararlo a él los deja listos para las demás. */
export const crearFichaDeEnsayo = () => crearFicha(MODELOS.indexOf(tarro), '');

export function crearFicha(personaje: number, siglas: string): FichaEscena {
  taller = { materiales: new Map(), tizne: { value: 0 } };
  const { tizne } = taller;
  const figura = new Group();
  const vida = grupoEn(figura, [0, 0, 0]);
  const raiz = articulacion(vida, [0, 0, 0]);
  const modelo = MODELOS[personaje]!(raiz);
  modelo.gesto(0);
  const jarra = articulacion(vida, modelo.boca);
  poner(jarra, cilindro, material('#f2a516', 'cerveza'), [0, 0, 0], [0.1, 0.2, 0.1]);
  poner(jarra, cilindro, material('#fff3d0', 'vidrio'), [0, 0, 0], [0.12, 0.23, 0.12]);
  poner(jarra, rosca, material('#ffe3a3', 'pulido'), [0.14, 0, 0], [0.06, 0.07, 0.07], [Math.PI / 2, 0, 0]);
  for (const [x, z] of [[0, 0], [0.06, 0.03], [-0.06, 0.02], [0, -0.06]] as const) poner(jarra, esfera, BLANCO, [x, 0.12, z], 0.07);
  jarra.visible = false;
  unir(vida);

  const letrero = new Sprite(new SpriteMaterial({ map: texturaSiglas(siglas, PERSONAJES[personaje]!.color), transparent: true }));
  letrero.position.y = modelo.alto + 0.36;
  letrero.scale.setScalar(0.62);

  const grupo = new Group();
  grupo.add(figura, letrero);
  function liberar() {
    letrero.material.map?.dispose();
    letrero.material.dispose();
    figura.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      // El colorete usa una esfera compartida: solo se sueltan sus copias.
      if (o instanceof InstancedMesh) o.dispose();
      else o.geometry.dispose();
      (o.material as MeshStandardMaterial).dispose();
    });
  }
  return {
    ...modelo, grupo, figura, vida, jarra, tizne, posicion: 0, siglas, personaje, reloj: 0, enVuelo: false, enTrineo: false,
    animo: null, relojAnimo: 0, ebriedad: 0, mareo: 0, hollin: 0, cayendo: false, giro: 0, liberar,
  };
}

/** Segundos que dura cada reacción; las demás siguen mientras dure la fase. */
const DURA_ANIMO: Partial<Record<Animo, number>> = { festeja: 3.2, roba: 3.4, robado: 4 };
const SORBO = 1.7;
const PAUSA_SORBO = 2.9;
const VUELO = 1.3;
/** Vuelo y golpe contra el suelo. */
export const CAIDA = 1.9;

/** Lo que actúa ahora mismo: null si no le pasa nada, si ya terminó o si la cámara todavía no llega. */
export function animoActual({ animo, relojAnimo }: FichaEscena): Animo | null {
  return animo && relojAnimo >= 0 && relojAnimo < (DURA_ANIMO[animo] ?? Infinity) ? animo : null;
}

/**
 * Respira, parpadea, mira a quien juega y reacciona. `giro` es el ángulo hacia esa persona.
 * Con `quieto` (en pausa o con movimiento reducido) queda la pose que cuenta lo mismo, sin moverse.
 */
export function vivir(ficha: FichaEscena, dt: number, tiempo: number, giro: number, quieto: boolean): void {
  const { vida, cara, jarra, tizne, personaje, ebriedad, alto } = ficha;
  if (!quieto) ficha.relojAnimo += dt;
  if (ficha.cayendo && (quieto || ficha.relojAnimo > CAIDA)) {
    ficha.animo = null;
    ficha.cayendo = false;
  }
  const animo = quieto ? ficha.animo : animoActual(ficha);
  const s = quieto ? 0 : ficha.relojAnimo;
  // Cada personaje va a su ritmo; al unísono parecerían de cuerda.
  const t = quieto ? 0 : tiempo + personaje * 1.7;
  ficha.giro += (giro - ficha.giro) * (quieto ? 1 : 1 - Math.exp(-4 * dt));

  let [y, z] = [0, 0];
  let [cabeceo, vuelta, ladeo] = [0, ficha.giro, 0];
  let estirar = quieto ? 1 : 1 + 0.018 * Math.sin(t * 2.1);
  let abierto = !quieto && t % (2.7 + personaje * 0.31) < 0.13 ? 0 : 1;
  let mareado = false;
  jarra.visible = animo === 'bebe';

  switch (animo) {
    case 'bebe': {
      const paso = s % (SORBO + PAUSA_SORBO);
      const sorbo = quieto ? 0 : Math.sin(Math.PI * Math.min(paso / SORBO, 1));
      cabeceo = -0.34 * sorbo;
      abierto = Math.min(abierto, 1 - 0.85 * sorbo);
      jarra.position.set(ficha.boca[0] + 0.1 * (1 - sorbo), ficha.boca[1] - 0.2 + 0.16 * sorbo, ficha.boca[2] + 0.2 - 0.02 * sorbo);
      jarra.rotation.x = -1.15 * sorbo;
      mareado = quieto || s > SORBO;
      break;
    }
    case 'festeja': {
      const salto = (s * 1.6) % 1;
      const arco = quieto ? 0 : 4 * salto * (1 - salto);
      y = 0.5 * arco;
      estirar += 0.1 * arco - 0.05;
      // Uno de cada dos saltos, con vuelta completa.
      if (Math.floor(s * 1.6) % 2) vuelta += salto * Math.PI * 2;
      abierto = 0.35;
      break;
    }
    case 'explota': {
      if (!quieto && s > 0.12) ficha.hollin = 1;
      const u = Math.min(s / VUELO, 1);
      if (!quieto && u < 1) {
        // Da dos vueltas sobre su centro, no sobre los pies.
        cabeceo = u * Math.PI * 4;
        y = 1.7 * 4 * u * (1 - u) + (alto / 2) * (1 - Math.cos(cabeceo));
        z = -(alto / 2) * Math.sin(cabeceo);
      } else {
        const golpe = quieto ? 0 : Math.exp(-(s - VUELO) * 5) * Math.cos((s - VUELO) * 16);
        estirar -= 0.35 * golpe;
        mareado = true;
      }
      break;
    }
    case 'roba':
      y = 0.07 * Math.abs(Math.sin(s * 11));
      cabeceo = quieto ? 0 : -0.14 + 0.05 * Math.sin(s * 11);
      abierto = 0.3;
      break;
    case 'robado':
      y = 0.08 * Math.abs(Math.sin(s * 8));
      ladeo = 0.09 * Math.sin(s * 8);
      break;
  }

  // En pausa no se gastan: al reanudar siguen donde iban.
  if (!quieto) {
    ficha.mareo = mareado ? 1 : Math.max(0, ficha.mareo - dt / 2.5);
    if (animo !== 'explota') ficha.hollin = Math.max(0, ficha.hollin - dt / 25);
  }
  tizne.value = quieto ? Number(animo === 'explota') : ficha.hollin;
  const mareo = quieto ? Number(mareado) : ficha.mareo;
  if (!quieto) {
    ladeo += 0.15 * mareo * Math.sin(t * 3.1) + 0.07 * ebriedad * Math.sin(t * 1.3);
    cabeceo += 0.07 * mareo * Math.cos(t * 2.3);
  }
  vida.position.set(0, y, z);
  vida.rotation.set(cabeceo, vuelta, ladeo);
  vida.scale.set(1 / Math.sqrt(estirar), estirar, 1 / Math.sqrt(estirar));
  cara.mirar(abierto * (1 - 0.35 * mareo), 0.35 * mareo * Math.cos(t * 7), 0.35 * mareo * Math.sin(t * 7));
  cara.enojar(animo === 'robado');
  ficha.sonrojar(ebriedad);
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
