import {
  AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute,
  Group, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Points,
  PointsMaterial, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ruido } from './ruido.ts';
import { CALLE, tramo } from './ruta.ts';
import { unir } from './unir.ts';

export const COLOR_HORIZONTE = '#ff8ac0';
const COLORES_BUFANDA = ['#ff1f4b', '#1f8fff', '#ffc21a', '#14b85a'];

/** Azar fijo: el pueblo se ve igual cada vez. */
function azarFijo(semilla: number) {
  let s = semilla;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function alturaSuelo(x: number, z: number): number {
  const lejos = MathUtils.smoothstep(Math.hypot(x, z), 14, 32);
  return lejos * (1.5 + 1.2 * Math.sin(x * 0.21 + 1) * Math.cos(z * 0.17) + 0.7 * Math.sin(x * 0.37 + z * 0.29));
}

function crearCielo(): Mesh {
  return new Mesh(new SphereGeometry(110, 32, 20), new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      alto: { value: new Color('#1c1fc4') },
      medio: { value: new Color('#8a2bf0') },
      bajo: { value: new Color('#ff5fae') },
      horizonte: { value: new Color(COLOR_HORIZONTE) },
    },
    vertexShader: 'varying float vY; void main() { vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 alto; uniform vec3 medio; uniform vec3 bajo; uniform vec3 horizonte; varying float vY;
      void main() {
        vec3 c = mix(horizonte, bajo, smoothstep(-0.02, 0.07, vY));
        c = mix(c, medio, smoothstep(0.06, 0.3, vY));
        c = mix(c, alto, smoothstep(0.28, 0.75, vY));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
}

function crearEstrellas(azar: () => number): Points {
  const puntos: number[] = [];
  for (let i = 0; i < 420; i++) {
    const a = azar() * Math.PI * 2;
    const y = 0.16 + azar() * 0.84;
    const r = Math.sqrt(1 - y * y);
    puntos.push(Math.cos(a) * r * 100, y * 100, Math.sin(a) * r * 100);
  }
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new Float32BufferAttribute(puntos, 3));
  return new Points(geometria, new PointsMaterial({ color: '#fff6e0', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false }));
}

function crearSuelo(): Mesh {
  const geometria = new PlaneGeometry(150, 150, 74, 74).rotateX(-Math.PI / 2);
  const p = geometria.getAttribute('position');
  // Nieve con manchas rosadas y celestes: un solo color plano se veía apagado.
  const [blanco, rosa, celeste, tono] = [new Color('#ffffff'), new Color('#ffc4e6'), new Color('#a8dcff'), new Color()];
  const colores: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    p.setY(i, alturaSuelo(x, z));
    tono.lerpColors(rosa, celeste, MathUtils.smoothstep(ruido(x * 0.09, z * 0.09), 0.35, 0.65)).lerp(blanco, 0.25 + 0.55 * ruido(x * 0.4 + 50, z * 0.4));
    colores.push(tono.r, tono.g, tono.b);
  }
  geometria.setAttribute('color', new Float32BufferAttribute(colores, 3));
  geometria.computeVertexNormals();
  const suelo = new Mesh(geometria, new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  suelo.receiveShadow = true;
  return suelo;
}

function crearBosque(azar: () => number): Group {
  const copa = mergeGeometries([0, 1, 2].map((k) => new ConeGeometry(1.05 - k * 0.27, 1.35, 9, 1, true).translate(0, 1.1 + k * 0.75, 0)));
  const nieve = mergeGeometries([0, 1, 2].map((k) => new ConeGeometry(0.62 - k * 0.16, 0.72, 9, 1, true).translate(0, 1.45 + k * 0.75, 0)));
  const CANTIDAD = 90;
  const verdes = new InstancedMesh(copa, new MeshStandardMaterial({ color: '#0a9a5c', roughness: 0.95 }), CANTIDAD);
  const blancos = new InstancedMesh(nieve, new MeshStandardMaterial({ color: '#f1f6ff', roughness: 0.9 }), CANTIDAD);
  const molde = new Object3D();
  for (let i = 0; i < CANTIDAD; i++) {
    const a = azar() * Math.PI * 2;
    const d = 19 + azar() * 28;
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    molde.position.set(x, alturaSuelo(x, z) - 0.25, z);
    molde.scale.setScalar(0.75 + azar() * 0.7);
    molde.rotation.y = azar() * 6;
    molde.updateMatrix();
    verdes.setMatrixAt(i, molde.matrix);
    blancos.setMatrixAt(i, molde.matrix);
  }
  const grupo = new Group();
  grupo.add(verdes, blancos);
  return grupo;
}

/**
 * Ángulo, distancia al árbol y color. A lo largo de la calle van todas del lado del
 * árbol: por fuera taparían a las fichas, porque la cámara mira desde ahí.
 */
const CASAS: readonly [number, number, string][] = [
  [-3.5, 7, '#ff2e56'], [-3, 6.8, '#ff9a14'], [-2.5, 7, '#1493ff'], [-2, 6.8, '#12c46a'], [-1.5, 6.9, '#a33dff'],
  [0.1, 13.5, '#ff2e56'], [0.6, 11.5, '#ff9a14'], [1.05, 14, '#1493ff'], [1.5, 11.8, '#12c46a'], [1.95, 14.2, '#a33dff'],
];

/** Muñecos de nieve en la orilla de afuera de la calle. */
function crearMunecos(): Group {
  const grupo = new Group();
  const nieve = new MeshStandardMaterial({ color: '#f6f9ff', roughness: 0.9 });
  const negro = new MeshStandardMaterial({ color: '#2b2140', roughness: 0.8 });
  const naranja = new MeshStandardMaterial({ color: '#f08a2c', roughness: 0.7 });
  const bola = new SphereGeometry(1, 14, 10);
  [0.12, 0.34, 0.52, 0.7].forEach((u, i) => {
    const muneco = new Group();
    for (const [radio, y] of [[0.42, 0.34], [0.29, 0.88], [0.2, 1.26]] as const) {
      const parte = new Mesh(bola, nieve);
      parte.scale.setScalar(radio);
      parte.position.y = y;
      parte.castShadow = true;
      muneco.add(parte);
    }
    muneco.add(
      new Mesh(new ConeGeometry(0.045, 0.24, 8).rotateX(Math.PI / 2).translate(0, 1.26, 0.28), naranja),
      new Mesh(new CylinderGeometry(0.14, 0.15, 0.2, 14).translate(0, 1.52, 0), negro),
      new Mesh(new CylinderGeometry(0.24, 0.24, 0.03, 16).translate(0, 1.42, 0), negro),
      new Mesh(new TorusGeometry(0.21, 0.055, 8, 18).rotateX(Math.PI / 2).translate(0, 1.07, 0), new MeshStandardMaterial({ color: COLORES_BUFANDA[i]!, roughness: 0.8 })),
    );
    const { punto, afuera } = tramo(CALLE, u);
    punto.addScaledVector(afuera, 1.75);
    muneco.position.set(punto.x, 0, punto.z);
    muneco.rotation.y = Math.atan2(punto.x, punto.z) + (i % 2 ? 0.5 : -0.5);
    grupo.add(muneco);
  });
  return grupo;
}

function crearPueblo(brillo: CanvasTexture): Group {
  const pueblo = new Group();
  const cuerpo = new BoxGeometry(1.9, 1.35, 1.6).translate(0, 0.67, 0);
  const forma = new Shape();
  forma.moveTo(-1.25, 0);
  forma.lineTo(1.25, 0);
  forma.lineTo(0, 1.05);
  const punta = new ShapeGeometry(forma).translate(0, 1.3, 0.801);
  const nieve = new MeshStandardMaterial({ color: '#f4f8ff', roughness: 0.85 });
  const ventana = new MeshBasicMaterial({ color: '#ffd27a' });
  const puerta = new MeshStandardMaterial({ color: '#5a2b1c', roughness: 0.9 });
  const charco = new MeshBasicMaterial({ map: brillo, color: '#ffb45a', transparent: true, opacity: 0.4, depthWrite: false });
  const agua = new BoxGeometry(1.62, 0.16, 2);
  const vidrio = new PlaneGeometry(0.36, 0.42);

  for (const [a, d, color] of CASAS) {
    const adentro = d < 8;
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    const casa = new Group();
    const pared = new MeshStandardMaterial({ color, roughness: 0.85 });
    const muros = new Mesh(cuerpo, pared);
    muros.castShadow = true;
    casa.add(muros, new Mesh(punta, pared));
    for (const lado of [-1, 1]) {
      const techo = new Mesh(agua, nieve);
      techo.position.set(lado * 0.62, 1.86, 0);
      techo.rotation.z = -lado * 0.7;
      techo.castShadow = true;
      const v = new Mesh(vidrio, ventana);
      v.position.set(lado * 0.58, 0.8, 0.81);
      casa.add(techo, v);
    }
    const p = new Mesh(new PlaneGeometry(0.4, 0.75), puerta);
    p.position.set(0, 0.38, 0.81);
    const chimenea = new Mesh(new BoxGeometry(0.28, 0.8, 0.28), puerta);
    chimenea.position.set(0.5, 2.15, -0.3);
    const luz = new Mesh(new CircleGeometry(1.9, 24).rotateX(-Math.PI / 2), charco);
    luz.position.set(0, 0.1, 1.5);
    casa.add(p, chimenea, luz);
    casa.position.set(x, alturaSuelo(x, z) - 0.05, z);
    // Las fachadas miran a la calle.
    casa.rotation.y = adentro ? a : a + Math.PI;
    casa.scale.setScalar(adentro ? 0.85 : 1.1);
    pueblo.add(casa);
  }
  return pueblo;
}

/** Regalos al pie del árbol. */
function crearRegalos(): Group {
  const grupo = new Group();
  const caja = new BoxGeometry(1, 1, 1);
  const cinta = new MeshStandardMaterial({ color: '#ffd45e', roughness: 0.35, metalness: 0.3 });
  ([['#ff1f4b', 0.7, 2.3, 1.9], ['#1493ff', 0.5, 2.9, 2.2], ['#a33dff', 0.6, 3.5, 1.8], ['#12c46a', 0.8, 4.4, 2], ['#ff7a14', 0.45, 5, 2.4]] as const)
    .forEach(([color, lado, a, d]) => {
      const regalo = new Group();
      const papel = new Mesh(caja, new MeshStandardMaterial({ color, roughness: 0.5 }));
      const b1 = new Mesh(caja, cinta);
      b1.scale.set(1.03, 1.03, 0.18);
      const b2 = new Mesh(caja, cinta);
      b2.scale.set(0.18, 1.03, 1.03);
      regalo.add(papel, b1, b2);
      regalo.scale.setScalar(lado);
      regalo.position.set(Math.sin(a) * d, lado / 2, Math.cos(a) * d);
      regalo.rotation.y = a * 1.7;
      papel.castShadow = true;
      grupo.add(regalo);
    });
  return grupo;
}

function crearFarol(brillo: CanvasTexture): Group {
  const grupo = new Group();
  const hierro = new MeshStandardMaterial({ color: '#2b2140', roughness: 0.6 });
  const poste = new CylinderGeometry(0.06, 0.09, 2.3, 8).translate(0, 1.15, 0);
  const foco = new SphereGeometry(0.2, 14, 10).translate(0, 2.45, 0);
  const sombrero = new ConeGeometry(0.3, 0.25, 8).translate(0, 2.72, 0);
  const luz = new MeshBasicMaterial({ color: '#ffe2a0' });
  const resplandor = new SpriteMaterial({ map: brillo, color: '#ffb52e', transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending });
  const charco = new MeshBasicMaterial({ map: brillo, color: '#ffb45a', transparent: true, opacity: 0.5, depthWrite: false });
  // A la orilla de la calle, del lado del árbol para no tapar a nadie, y dos sueltos detrás.
  const lugares = [0.02, 0.17, 0.315, 0.46, 0.61].map((u) => {
    const { punto, afuera } = tramo(CALLE, u);
    return punto.addScaledVector(afuera, -1.05);
  });
  lugares.push(new Vector3(4.2, 0, 6.1), new Vector3(7.4, 0, 0.6));
  for (const { x, z } of lugares) {
    const farol = new Group();
    const piso = new Mesh(new CircleGeometry(2.2, 24).rotateX(-Math.PI / 2), charco);
    piso.position.y = 0.06;
    const halo = new Sprite(resplandor);
    halo.position.y = 2.45;
    halo.scale.setScalar(1.4);
    farol.add(halo, new Mesh(poste, hierro), new Mesh(foco, luz), new Mesh(sombrero, hierro), piso);
    farol.position.set(x, 0, z);
    grupo.add(farol);
  }
  return grupo;
}

function crearNevada(azar: () => number) {
  const CANTIDAD = 900;
  const posiciones: number[] = [];
  const datos: number[] = [];
  for (let i = 0; i < CANTIDAD; i++) {
    posiciones.push((azar() - 0.5) * 44, azar() * 24, (azar() - 0.5) * 44);
    datos.push(0.5 + azar() * 0.9, azar() * 6.28, 0.6 + azar());
  }
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new Float32BufferAttribute(posiciones, 3));
  geometria.setAttribute('datos', new Float32BufferAttribute(datos, 3));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tiempo: { value: 0 }, alto: { value: 800 } },
    vertexShader: `
      attribute vec3 datos; uniform float tiempo; uniform float alto;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - tiempo * datos.x, 24.0);
        p.x += sin(tiempo * 0.5 + datos.y) * 0.7;
        p.z += cos(tiempo * 0.4 + datos.y) * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(datos.z * 0.09 * alto / -mv.z, 1.0, alto * 0.014);
      }`,
    fragmentShader: `
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(1.0, 1.0, 1.0, 0.85 * smoothstep(0.5, 0.15, d));
      }`,
  });
  const nieve = new Points(geometria, material);
  nieve.frustumCulled = false;
  return { nieve, material };
}

export function crearMundo(brillo: CanvasTexture) {
  const azar = azarFijo(2412);
  const grupo = new Group();
  const { nieve, material } = crearNevada(azar);
  const cielo = crearCielo();
  const fijo = new Group();
  fijo.add(crearPueblo(brillo), crearRegalos(), crearMunecos(), crearFarol(brillo));
  unir(fijo);
  // La luz del piso va antes que halos y letreros: fundida, ya no se ordena sola por distancia.
  for (const o of fijo.children) if (o instanceof Mesh && o.material.transparent) o.renderOrder = -1;
  grupo.add(cielo, crearEstrellas(azar), crearSuelo(), crearBosque(azar), fijo, nieve);
  return { grupo, nieve, uniformesNieve: material.uniforms as { tiempo: { value: number }; alto: { value: number } } };
}
