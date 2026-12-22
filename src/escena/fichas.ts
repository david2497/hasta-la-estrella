import {
  BoxGeometry, CapsuleGeometry, Color, ConeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, Sprite,
  SpriteMaterial, TorusGeometry,
} from 'three';
import { COLORES_FICHA } from '../dibujos.ts';
import { texturaSiglas } from './texturas.ts';

const cuerpo = new CapsuleGeometry(0.27, 0.2, 6, 18).translate(0, 0.36, 0);
const barba = new ConeGeometry(0.23, 0.46, 16).rotateX(Math.PI).scale(1, 1, 0.55).translate(0, 0.42, 0.2);
const nariz = new SphereGeometry(0.085, 14, 10).translate(0, 0.63, 0.29);
const manga = new SphereGeometry(0.1, 12, 8);
const bota = new SphereGeometry(0.13, 12, 8).scale(1, 0.7, 1.3);
const ribete = new TorusGeometry(0.27, 0.085, 10, 24).rotateX(Math.PI / 2).translate(0, 0.72, 0);
const pompon = new SphereGeometry(0.11, 12, 10);

/** Gorro largo con la punta caída hacia un lado. */
const gorro = new ConeGeometry(0.31, 0.95, 22, 8).translate(0, 1.2, 0);
{
  const p = gorro.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const h = Math.max(0, (p.getY(i) - 0.72) / 0.95);
    p.setX(i, p.getX(i) + h * h * 0.3);
    p.setY(i, p.getY(i) - h * h * 0.1);
  }
  gorro.computeVertexNormals();
}

const blanco = new MeshStandardMaterial({ color: '#fdfbf7', roughness: 0.95 });
const piel = new MeshStandardMaterial({ color: '#f0b08a', roughness: 0.7 });
const cuero = new MeshStandardMaterial({ color: '#4a2a20', roughness: 0.8 });

export interface FichaEscena {
  grupo: Group;
  /** Lo que se aplasta y estira al saltar; el letrero queda fuera. */
  figura: Group;
  letrero: Sprite;
  posicion: number;
  siglas: string;
  enVuelo: boolean;
  enTrineo: boolean;
  /** Suelta lo propio de esta ficha; lo demás es compartido. */
  liberar: () => void;
}

export function crearFicha(id: number, siglas: string): FichaEscena {
  const color = COLORES_FICHA[id]!;
  const tela = new MeshStandardMaterial({ color, roughness: 0.75 });
  const abrigo = new MeshStandardMaterial({ color: new Color(color).multiplyScalar(0.55), roughness: 0.85 });

  const figura = new Group();
  for (const [geometria, material] of [[cuerpo, abrigo], [barba, blanco], [nariz, piel], [gorro, tela], [ribete, blanco]] as const) {
    const parte = new Mesh(geometria, material);
    parte.castShadow = true;
    figura.add(parte);
  }
  const punta = new Mesh(pompon, blanco);
  punta.position.set(0.3, 1.57, 0);
  figura.add(punta);
  for (const lado of [-1, 1]) {
    const mano = new Mesh(manga, tela);
    mano.position.set(lado * 0.3, 0.42, 0.1);
    const pie = new Mesh(bota, cuero);
    pie.position.set(lado * 0.14, 0.07, 0.08);
    figura.add(mano, pie);
  }

  const letrero = new Sprite(new SpriteMaterial({ map: texturaSiglas(siglas, color), transparent: true }));
  letrero.position.y = 2.02;
  letrero.scale.setScalar(0.62);

  const grupo = new Group();
  grupo.add(figura, letrero);
  function liberar() {
    letrero.material.map?.dispose();
    for (const material of [letrero.material, tela, abrigo]) material.dispose();
  }
  return { grupo, figura, letrero, posicion: 0, siglas, enVuelo: false, enTrineo: false, liberar };
}

/** Aro luminoso bajo quien tiene el turno. */
export function crearAro(): Mesh<TorusGeometry, MeshBasicMaterial> {
  return new Mesh(new TorusGeometry(0.52, 0.045, 8, 40).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: '#fff3c4' }));
}

/** Trineo para bajar de la estrella a la plaza; mira hacia +z, como los duendes. */
export function crearTrineo(): Group {
  const trineo = new Group();
  const rojo = new MeshStandardMaterial({ color: '#d8213f', roughness: 0.4 });
  const oro = new MeshStandardMaterial({ color: '#ffc83d', roughness: 0.3, metalness: 0.5 });
  const tabla = new Mesh(new BoxGeometry(0.62, 0.08, 1.15).translate(0, 0.02, 0), rojo);
  const frente = new Mesh(new BoxGeometry(0.62, 0.42, 0.08).rotateX(0.5).translate(0, 0.2, 0.62), rojo);
  trineo.add(tabla, frente);
  for (const lado of [-1, 1]) trineo.add(new Mesh(new BoxGeometry(0.07, 0.07, 1.4).translate(lado * 0.27, -0.09, 0.06), oro));
  return trineo;
}
