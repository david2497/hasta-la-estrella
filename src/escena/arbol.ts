import {
  AdditiveBlending, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
  ExtrudeGeometry, Float32BufferAttribute, Group, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, Points, PointsMaterial, RingGeometry, Shape, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector3,
} from 'three';
import { CASILLAS, CIUDAD, type TipoCasilla } from '../reglas.ts';
import { ruido } from './ruido.ts';
import { anguloDe, BASE, CALLE, CIMA, PARADAS, radioFollaje, RUTA, tramo } from './ruta.ts';
import { texturaBrillo, texturaCaramelo, texturaCasilla } from './texturas.ts';
import { unir } from './unir.ts';

const MEDIO_ANCHO = 0.6;
const BRILLO_CASILLA = 0.38;
const AUREA = Math.PI * (3 - Math.sqrt(5));
const COLORES_LUZ = ['#ffc21a', '#ff2e5f', '#2ec4ff', '#d14dff'];
const COLORES_GRINCH = ['#7dff2e', '#22e02a', '#c8ff2e', '#2eff8a'];

/** Punto sobre el cono del árbol, repartido con el ángulo áureo para que no se noten filas. */
function enFollaje(i: number, y: number, afuera: number) {
  const angulo = i * AUREA;
  const radio = radioFollaje(y) + afuera;
  return { angulo, x: Math.sin(angulo) * radio, z: Math.cos(angulo) * radio };
}

function crearFollaje(): Group {
  const grupo = new Group();
  const interior = new Mesh(
    new ConeGeometry(2.75, CIMA - BASE - 0.5, 24),
    new MeshStandardMaterial({ color: '#05502c', roughness: 1 }),
  );
  interior.position.y = (CIMA + BASE) / 2 - 0.2;
  const tronco = new Mesh(new CylinderGeometry(0.5, 0.7, 1.6, 14), new MeshStandardMaterial({ color: '#8a4520', roughness: 0.95 }));
  tronco.position.y = 0.6;
  tronco.castShadow = true;

  // Cada rama es un cono que va de verde oscuro en la base a nieve en la punta.
  const rama = new ConeGeometry(0.34, 1.25, 6, 3, true);
  rama.translate(0, 0.3, 0);
  const verde = new Color('#00803c');
  const claro = new Color('#22d160');
  const nieve = new Color('#f4ffe8');
  const posicion = rama.getAttribute('position');
  const colores: number[] = [];
  for (let i = 0; i < posicion.count; i++) {
    const h = MathUtils.clamp((posicion.getY(i) + 0.325) / 1.25, 0, 1);
    const c = h < 0.67 ? verde.clone().lerp(claro, h / 0.67) : claro.clone().lerp(nieve, (h - 0.67) / 0.33);
    colores.push(c.r, c.g, c.b);
  }
  rama.setAttribute('color', new Float32BufferAttribute(colores, 3));

  const CANTIDAD = 760;
  const ramas = new InstancedMesh(rama, new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), CANTIDAD);
  ramas.castShadow = ramas.receiveShadow = true;
  const molde = new Object3D();
  const tono = new Color();
  for (let i = 0; i < CANTIDAD; i++) {
    // Más ramas abajo, donde el cono es más ancho.
    const y = BASE - 0.05 + (1 - Math.sqrt(1 - (i + 0.5) / CANTIDAD)) * (CIMA - BASE - 0.25);
    const { angulo, x, z } = enFollaje(i, y, -0.42);
    const escala = MathUtils.lerp(1, 0.48, (y - BASE) / (CIMA - BASE));
    molde.position.set(x, y, z);
    molde.rotation.set(1.92 + Math.sin(i * 7.3) * 0.12, 0, 0);
    molde.rotation.order = 'YXZ';
    molde.rotation.y = angulo + Math.sin(i * 3.1) * 0.15;
    molde.scale.setScalar(escala);
    molde.updateMatrix();
    ramas.setMatrixAt(i, molde.matrix);
    ramas.setColorAt(i, tono.setScalar(0.82 + 0.18 * Math.sin(i * 12.9)));
  }
  grupo.add(tronco, interior, ramas);
  return grupo;
}

function crearEsferas(): InstancedMesh {
  const CANTIDAD = 52;
  const colores = ['#ff1f4b', '#ffc21a', '#1f9bff', '#c13dff'].map((c) => new Color(c));
  const esferas = new InstancedMesh(new SphereGeometry(0.2, 14, 10), new MeshStandardMaterial({ roughness: 0.16, metalness: 0.55 }), CANTIDAD);
  const molde = new Object3D();
  for (let i = 0; i < CANTIDAD; i++) {
    const y = BASE + 0.35 + (1 - Math.sqrt(1 - (i + 0.5) / CANTIDAD)) * 7.6;
    const { x, z } = enFollaje(i + 0.4, y, 0.1);
    molde.position.set(x, y, z);
    molde.scale.setScalar(MathUtils.lerp(1.15, 0.65, y / CIMA));
    molde.updateMatrix();
    esferas.setMatrixAt(i, molde.matrix);
    esferas.setColorAt(i, colores[i % 4]!);
  }
  return esferas;
}

/** Cinta con espesor que sigue una ruta: nieve en la espiral, pan de jengibre en la calle. */
function crearCinta(ruta: CatmullRomCurve3, color: string, manchas: string): Mesh {
  const TRAMOS = 240;
  const vertices: number[] = [];
  const colores: number[] = [];
  const indices: number[] = [];
  const [base, otro, tono] = [new Color(color), new Color(manchas), new Color()];
  for (let i = 0; i <= TRAMOS; i++) {
    const { punto: p, afuera } = tramo(ruta, i / TRAMOS);
    for (const [lado, alto] of [[-MEDIO_ANCHO, 0.06], [0, 0.1], [MEDIO_ANCHO, 0.02], [MEDIO_ANCHO, -0.16], [-MEDIO_ANCHO, -0.16]] as const) {
      vertices.push(p.x + afuera.x * lado, p.y + alto, p.z + afuera.z * lado);
      tono.lerpColors(base, otro, ruido((p.x + afuera.x * lado) * 1.3, (p.z + afuera.z * lado) * 1.3 + p.y));
      colores.push(tono.r, tono.g, tono.b);
    }
    if (i === TRAMOS) continue;
    for (let k = 0; k < 5; k++) {
      const a0 = i * 5 + k;
      const b0 = i * 5 + ((k + 1) % 5);
      indices.push(a0, b0, a0 + 5, b0, b0 + 5, a0 + 5);
    }
  }
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometria.setAttribute('color', new Float32BufferAttribute(colores, 3));
  geometria.setIndex(indices);
  geometria.computeVertexNormals();
  const cinta = new Mesh(geometria, new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: 2 }));
  cinta.castShadow = cinta.receiveShadow = true;
  return cinta;
}

/** Bordes de bastón de caramelo, y un arco igual en la salida. */
function crearBarandas(): Group {
  const grupo = new Group();
  for (const [ruta, rayas] of [[RUTA, 150], [CALLE, 85]] as const) {
    const material = new MeshStandardMaterial({ map: texturaCaramelo(rayas), roughness: 0.3 });
    for (const lado of [-MEDIO_ANCHO, MEDIO_ANCHO]) {
      const borde = new CatmullRomCurve3(Array.from({ length: 161 }, (_, i) => {
        const { punto, afuera } = tramo(ruta, i / 160);
        return punto.addScaledVector(afuera, lado).setY(punto.y + 0.06);
      }));
      // Sin sombra propia: la cinta que bordean ya la da.
      grupo.add(new Mesh(new TubeGeometry(borde, 240, 0.085, 6), material));
    }
  }
  const { punto, avance } = tramo(CALLE, 0);
  const arco = new Mesh(new TorusGeometry(1.15, 0.13, 10, 36, Math.PI).scale(1, 1.7, 1), new MeshStandardMaterial({ map: texturaCaramelo(9), roughness: 0.3 }));
  arco.position.set(punto.x, 0, punto.z);
  arco.rotation.y = anguloDe(avance);
  arco.castShadow = true;
  grupo.add(arco);
  unir(grupo);
  return grupo;
}

interface GrupoLuces { foco: MeshBasicMaterial; halo: PointsMaterial; normal: Color; grinch: Color }

/** Foquitos en el follaje y colgando del borde de la ruta, en cuatro grupos que titilan por separado. */
function crearLuces(brillo: PointsMaterial['map']): { grupo: Group; grupos: GrupoLuces[] } {
  const grupo = new Group();
  const lugares: Vector3[][] = [[], [], [], []];
  for (let i = 0; i < 150; i++) {
    const y = BASE + 0.1 + (1 - Math.sqrt(1 - (i + 0.5) / 150)) * (CIMA - BASE - 0.7);
    const { x, z } = enFollaje(i + 0.7, y, 0.16);
    lugares[i % 4]!.push(new Vector3(x, y, z));
  }
  for (let i = 0; i <= 110; i++) {
    const p = RUTA.getPointAt(i / 110);
    const a = anguloDe(p);
    lugares[i % 4]!.push(new Vector3(p.x + Math.sin(a) * 0.68, p.y - 0.2, p.z + Math.cos(a) * 0.68));
  }

  const geometria = new SphereGeometry(0.065, 8, 5);
  const molde = new Object3D();
  const grupos = lugares.map((puntos, g): GrupoLuces => {
    const normal = new Color(COLORES_LUZ[g]);
    const foco = new MeshBasicMaterial({ color: normal });
    const focos = new InstancedMesh(geometria, foco, puntos.length);
    puntos.forEach((p, i) => {
      molde.position.copy(p);
      molde.updateMatrix();
      focos.setMatrixAt(i, molde.matrix);
    });
    const halo = new PointsMaterial({
      color: normal, map: brillo, size: 1, transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending,
    });
    grupo.add(focos, new Points(new BufferGeometry().setFromPoints(puntos), halo));
    return { foco, halo, normal, grinch: new Color(COLORES_GRINCH[g]) };
  });
  return { grupo, grupos };
}

function crearEstrella(brillo: SpriteMaterial['map']) {
  const forma = new Shape();
  for (let i = 0; i < 10; i++) {
    const radio = i % 2 === 0 ? 0.95 : 0.42;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    forma[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * radio, Math.sin(a) * radio);
  }
  const geometria = new ExtrudeGeometry(forma, { depth: 0.16, bevelSize: 0.12, bevelThickness: 0.2, bevelSegments: 4 });
  geometria.translate(0, 0, -0.08);
  const material = new MeshStandardMaterial({ color: '#ffb300', emissive: '#ff8a00', emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.45, transparent: true });
  const estrella = new Mesh(geometria, material);
  // Se pinta después del halo, que si no la cortaría por la mitad.
  estrella.renderOrder = 1;
  estrella.position.y = CIMA + 0.75;
  const halo = new Sprite(new SpriteMaterial({ map: brillo, color: '#ffb52e', transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending }));
  halo.position.copy(estrella.position);
  halo.scale.setScalar(4.5);
  return { estrella, material, halo };
}

function crearParadas() {
  const grupo = new Group();
  const cara = new CircleGeometry(0.51, 32).rotateX(-Math.PI / 2).translate(0, 0.085, 0);
  const aros = new InstancedMesh(
    new CylinderGeometry(0.58, 0.64, 0.16, 30), new MeshStandardMaterial({ color: '#ffc83d', roughness: 0.28, metalness: 0.6 }), CASILLAS.length,
  );
  aros.castShadow = aros.receiveShadow = true;
  grupo.add(aros);

  const caras = new Map<TipoCasilla, InstancedMesh>();
  for (const tipo of new Set(CASILLAS)) {
    const dibujo = texturaCasilla(tipo);
    const material = new MeshStandardMaterial({ map: dibujo, emissiveMap: dibujo, emissive: '#ffffff', emissiveIntensity: BRILLO_CASILLA, roughness: 0.55 });
    // El color de cada copia dice cuánto brilla, no de qué color es: así una sola se enciende al pisarla.
    material.onBeforeCompile = (sombreador) => {
      sombreador.fragmentShader = sombreador.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;');
    };
    const malla = new InstancedMesh(cara, material, CASILLAS.filter((t) => t === tipo).length);
    malla.count = 0;
    malla.receiveShadow = true;
    caras.set(tipo, malla);
    grupo.add(malla);
  }

  const molde = new Object3D();
  molde.rotation.order = 'YXZ';
  const brillo = new Color();
  const encender = CASILLAS.map((tipo, i) => {
    const p = PARADAS[i + 1]!;
    molde.position.set(p.x, p.y + 0.17, p.z);
    // Inclinada hacia afuera para que el dibujo se lea desde la cámara; en la calle, casi plana.
    molde.rotation.set(i + 1 < CIUDAD ? 0.1 : 0.3, anguloDe(p), 0);
    molde.updateMatrix();
    aros.setMatrixAt(i, molde.matrix);
    const malla = caras.get(tipo)!;
    const lugar = malla.count++;
    malla.setMatrixAt(lugar, molde.matrix);
    malla.setColorAt(lugar, brillo.setScalar(1));
    return (veces: number) => {
      malla.setColorAt(lugar, brillo.setScalar(veces));
      malla.instanceColor!.needsUpdate = true;
    };
  });
  return { grupo, encender };
}

export type Arbol = ReturnType<typeof crearArbol>;

export function crearArbol() {
  const grupo = new Group();
  const brillo = texturaBrillo();
  const luces = crearLuces(brillo);
  const paradas = crearParadas();
  const { estrella, material: materialEstrella, halo } = crearEstrella(brillo);

  const onda = new Mesh(
    new RingGeometry(0.62, 0.74, 48).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0, depthWrite: false, side: 2 }),
  );
  grupo.add(crearFollaje(), crearEsferas(), crearCinta(RUTA, '#ffffff', '#ffd3ea'), crearCinta(CALLE, '#e8843a', '#c9602a'), crearBarandas(), luces.grupo, paradas.grupo, estrella, halo, onda);

  let mezclaGrinch = 0;
  let mezclaVictoria = 0;

  return {
    grupo,
    /** Onda y destello en la parada recién pisada; t va de 0 a 1. */
    destello(posicion: number, t: number) {
      const encender = paradas.encender[posicion - 1];
      if (!encender) return;
      encender(1 + (1.3 * (1 - t) ** 2) / BRILLO_CASILLA);
      onda.position.copy(PARADAS[posicion]!);
      onda.position.y += 0.3;
      onda.scale.setScalar(1 + t * 1.3);
      onda.material.opacity = 0.85 * (1 - t);
    },
    actualizar(dt: number, tiempo: number, grinch: boolean, victoria: boolean, inmediato: boolean) {
      const paso = inmediato ? 1 : 1 - Math.exp(-3 * dt);
      mezclaGrinch += ((grinch ? 1 : 0) - mezclaGrinch) * paso;
      mezclaVictoria += ((victoria ? 1 : 0) - mezclaVictoria) * paso;
      luces.grupos.forEach(({ foco, halo: h, normal, grinch: verde }, i) => {
        // Titilar lento (menos de un ciclo por segundo): vistoso sin llegar a parpadear.
        const pulso = 0.5 + 0.5 * Math.sin(tiempo * 2.1 + i * 1.7);
        foco.color.lerpColors(normal, verde, mezclaGrinch);
        h.color.copy(foco.color);
        h.opacity = 0.36 + 0.4 * pulso + 0.24 * mezclaVictoria;
        h.size = 1 + 0.35 * mezclaVictoria;
      });
      estrella.rotation.y = Math.sin(tiempo * 0.5) * 0.45 + mezclaVictoria * tiempo * 0.9;
      materialEstrella.emissiveIntensity = 0.55 + 0.35 * mezclaVictoria;
      halo.material.opacity = 0.5 + 0.08 * Math.sin(tiempo * 1.6) + 0.3 * mezclaVictoria;
      halo.scale.setScalar(4.5 + 5 * mezclaVictoria);
    },
  };
}
