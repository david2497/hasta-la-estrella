import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, Sprite } from 'three';
import { unir } from './unir.ts';

const cubo = new BoxGeometry(1, 1, 1);
const pieza = (color: string, roughness = 0.5) => new Mesh(cubo, new MeshStandardMaterial({ color, roughness }));

test('unir funde lo fijo por acabado, con su lugar y su color, y respeta lo que se mueve', () => {
  const raiz = new Group();
  const fijo = new Group();
  fijo.position.x = 5;
  const [roja, azul, aspera] = [pieza('#ff0000'), pieza('#0000ff'), pieza('#00ff00', 1)];
  azul.position.y = 2;
  azul.castShadow = true;
  azul.material.userData.porVertice = { acabado: [1, 2] };
  roja.material.userData.porVertice = { acabado: [3, 4] };
  fijo.add(azul);
  const brazo = new Group();
  brazo.userData.suelto = true;
  brazo.position.z = 3;
  brazo.add(pieza('#ff0000'), pieza('#0000ff'));
  const conHalo = new Group();
  conHalo.add(new Sprite(), pieza('#ffffff', 1));
  raiz.add(roja, fijo, aspera, brazo, conHalo);
  unir(raiz);

  assert.ok(brazo.parent === raiz && brazo.position.z === 3 && brazo.children.length === 1);
  assert.ok(conHalo.parent === raiz && conHalo.children.length === 1, 'el halo se queda');
  assert.equal(fijo.parent, null);
  const mallas = raiz.children.filter((o) => o instanceof Mesh);
  assert.equal(mallas.length, 2);
  const lisa = mallas.find((m) => m.material.roughness === 0.5)!;
  assert.ok(lisa.castShadow);
  assert.equal(lisa.geometry.getAttribute('position').count, 24 * 2);
  lisa.geometry.computeBoundingBox();
  assert.deepEqual(lisa.geometry.boundingBox!.max.toArray(), [5.5, 2.5, 0.5]);
  const color = lisa.geometry.getAttribute('color');
  assert.deepEqual([color.getX(0), color.getY(0), color.getZ(0)], new Color('#ff0000').toArray());
  const acabado = lisa.geometry.getAttribute('acabado');
  assert.deepEqual([acabado.getX(0), acabado.getY(0), acabado.getX(24), acabado.getY(24)], [3, 4, 1, 2]);
  assert.equal((brazo.children[0] as typeof lisa).material, lisa.material, 'comparten material');
});
