import {
  Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, type BufferGeometry, type MeshBasicMaterial, type MeshStandardMaterial, type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Pintura = MeshBasicMaterial | MeshStandardMaterial;

/** Dos materiales con la misma clave se ven igual salvo por el color, que pasa a los vértices. */
function claveDe(m: Pintura): string {
  const { roughness, metalness, emissive, emissiveIntensity }: Partial<MeshStandardMaterial> = 'roughness' in m ? m : {};
  return [
    m.type, roughness, metalness, emissive?.getHex(), emissiveIntensity, m.opacity, m.transparent, m.depthWrite, m.side, m.map?.uuid, m.customProgramCacheKey(),
  ].join();
}

/** Pasa a los vértices lo que distingue a esta pieza de las que comparten su material: el color y lo que traiga `userData.porVertice`. */
function hornear(pieza: Mesh<BufferGeometry, Pintura>, matriz: Matrix4): BufferGeometry {
  const geometria = pieza.geometry.clone().applyMatrix4(matriz);
  const { count } = geometria.getAttribute('position');
  if (!pieza.material.map) geometria.deleteAttribute('uv');
  if (!geometria.index) geometria.setIndex(Array.from({ length: count }, (_, i) => i));
  const datos: Record<string, readonly number[]> = { color: pieza.material.color.toArray(), ...pieza.material.userData.porVertice };
  for (const [nombre, valores] of Object.entries(datos)) {
    geometria.setAttribute(nombre, new Float32BufferAttribute(Array.from({ length: count }, () => valores).flat(), valores.length));
  }
  return geometria;
}

/**
 * Funde las piezas de `raiz` que nunca se mueven por separado en una malla por acabado:
 * a la tarjeta gráfica le cuesta más recibir muchas piezas que dibujarlas. Los grupos con
 * `userData.suelto` se siguen moviendo solos; por dentro también se funden. No conserva
 * `receiveShadow` ni `visible`: ninguna pieza fija los cambia.
 */
export function unir(raiz: Object3D, pinturas = new Map<string, Pintura>()): void {
  const lotes = new Map<Pintura, { piezas: BufferGeometry[]; sombra: boolean }>();

  function recoger(padre: Object3D, hastaRaiz: Matrix4) {
    for (const hijo of [...padre.children]) {
      if (hijo.userData.suelto) {
        unir(hijo, pinturas);
        continue;
      }
      hijo.updateMatrix();
      const matriz = hastaRaiz.clone().multiply(hijo.matrix);
      recoger(hijo, matriz);
      if (hijo instanceof Mesh && !(hijo instanceof InstancedMesh)) {
        const original = hijo.material as Pintura;
        const clave = claveDe(original);
        let pintura = pinturas.get(clave);
        if (!pintura) {
          pintura = original.clone();
          pintura.color.set('#ffffff');
          pintura.vertexColors = true;
          // `clone` no copia los sombreadores propios.
          pintura.onBeforeCompile = original.onBeforeCompile;
          pintura.customProgramCacheKey = original.customProgramCacheKey;
          pinturas.set(clave, pintura);
        }
        const lote = lotes.get(pintura) ?? { piezas: [], sombra: false };
        lotes.set(pintura, lote);
        lote.piezas.push(hornear(hijo, matriz));
        lote.sombra ||= hijo.castShadow;
        padre.remove(hijo);
      } else if (hijo instanceof Group && !hijo.children.length) {
        padre.remove(hijo);
      }
    }
  }
  recoger(raiz, new Matrix4());

  for (const [pintura, { piezas, sombra }] of lotes) {
    const malla = new Mesh(mergeGeometries(piezas), pintura);
    malla.castShadow = sombra;
    raiz.add(malla);
  }
}
