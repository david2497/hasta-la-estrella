import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATEGORIAS, DINAMICAS, TEMAS_BOMBA, type CategoriaId } from './contenido.ts';
import { PERSONAJES } from './dibujos.ts';
import {
  CASILLAS, CIUDAD, crearPartida, crearSiglas, DURACION, elegirPersonaje, MAX_JUGADORES, META, reducir, repartirPremios, type Accion, type Carta, type Estado, type Fase,
} from './reglas.ts';
import { cargarAvance, guardarAvance } from './guardado.ts';
import { animosDe, roboDe } from './vista.ts';

function partida(n = 3, cambios: Partial<Estado> = {}): Estado {
  const nombres = Array.from({ length: n }, (_, i) => ({ nombre: `J${i}`, sinAlcohol: false, personaje: i }));
  return { ...crearPartida(nombres, 7), fase: { tipo: 'tirar' }, ...cambios };
}

function conCartas(e: Estado, jugador: number, ...cartas: Carta[]): Estado {
  const copia = structuredClone(e);
  copia.jugadores[jugador]!.cartas = cartas;
  return copia;
}

function esFase<T extends Fase['tipo']>(e: Estado, tipo: T): Extract<Fase, { tipo: T }> {
  assert.equal(e.fase.tipo, tipo);
  return e.fase as Extract<Fase, { tipo: T }>;
}

test('el tablero llega justo hasta la estrella y ninguna casilla se repite seguida', () => {
  assert.equal(CASILLAS.length, META - 1);
  CASILLAS.forEach((c, i) => assert.notEqual(c, CASILLAS[i + 1]));
});

test('el contenido está completo y sin opciones repetidas', () => {
  for (const { preguntas } of Object.values(CATEGORIAS)) {
    for (const { texto, opciones } of preguntas) {
      assert.ok(opciones.length >= 2, texto);
      assert.equal(new Set(opciones).size, opciones.length, texto);
    }
  }
});

test('las siglas no se repiten en el grupo', () => {
  assert.deepEqual(crearSiglas(['Marta', 'Maximiliano', 'Beto', 'Bernardo', 'A', 'B', 'J P']), ['Ma', 'Mx', 'Be', 'Br', 'A', 'B', 'JP']);
  const parecidos = crearSiglas(['Aa', 'AA a', 'Aaa', 'Aaaa', 'aaa a', 'Aaaaa', 'aaaaaa', 'aaaaaaa']);
  assert.equal(new Set(parecidos.map((s) => s.toLowerCase())).size, 8);
});

test('alcanzan los personajes y elegir uno ocupado los intercambia', () => {
  assert.equal(PERSONAJES.length, MAX_JUGADORES);
  const grupo = [{ personaje: 0 }, { personaje: 1 }, { personaje: 2 }];
  const elegidos = (i: number, personaje: number) => elegirPersonaje(grupo, i, personaje).map((p) => p.personaje);
  assert.deepEqual(elegidos(0, 5), [5, 1, 2]);
  assert.deepEqual(elegidos(0, 2), [2, 1, 0]);
  assert.deepEqual(elegidos(1, 1), [0, 1, 2]);
});

test('reducir no modifica el estado recibido', () => {
  const e = partida();
  const antes = structuredClone(e);
  assert.notEqual(reducir(e, { tipo: 'tirar' }), e);
  assert.deepEqual(e, antes);
});

test('una acción fuera de fase devuelve el mismo estado', () => {
  const e = partida();
  assert.equal(reducir(e, { tipo: 'girar' }), e);
  assert.equal(reducir(e, { tipo: 'continuar' }), e);
  const tirado = reducir(e, { tipo: 'tirar' });
  assert.equal(reducir(tirado, { tipo: 'tirar' }), tirado);
});

test('acertar reparte la apuesta y fallar la toma', () => {
  const inicio = partida(3, { fase: { tipo: 'categoria' } });
  const pregunta = reducir(inicio, { tipo: 'elegirCategoria', categoria: 'navidad', apuesta: 3 });
  assert.equal(esFase(pregunta, 'pregunta').opciones.length, 4);

  const acierto = reducir(reducir(pregunta, { tipo: 'responder', opcion: 0 }), { tipo: 'continuar' });
  assert.equal(esFase(acierto, 'repartir').sorbos, 3);

  const fallo = reducir(reducir(pregunta, { tipo: 'responder', opcion: 2 }), { tipo: 'continuar' });
  const { tragos } = esFase(fallo, 'beber');
  assert.deepEqual(tragos.map((t) => [t.para, t.sorbos]), [[0, 3]]);
  const despues = reducir(fallo, { tipo: 'continuar' });
  assert.equal(despues.jugadores[0]!.sorbos, 3);
  assert.equal(despues.turno, 1);
});

test('quedarse sin tiempo toma la apuesta y no cambia una respuesta ya dada', () => {
  const inicio = partida(3, { fase: { tipo: 'categoria' } });
  const pregunta = reducir(inicio, { tipo: 'elegirCategoria', categoria: 'navidad', apuesta: 2 });

  const agotada = reducir(pregunta, { tipo: 'agotarTiempo' });
  assert.equal(esFase(agotada, 'pregunta').elegida, 'tiempo');
  assert.equal(reducir(agotada, { tipo: 'responder', opcion: 0 }), agotada);
  assert.equal(agotada.jugadores[0]!.aciertos, 0);
  const { tragos } = esFase(reducir(agotada, { tipo: 'continuar' }), 'beber');
  assert.deepEqual(tragos.map((t) => [t.para, t.sorbos]), [[0, 2]]);

  const respondida = reducir(pregunta, { tipo: 'responder', opcion: 0 });
  assert.equal(reducir(respondida, { tipo: 'agotarTiempo' }), respondida);
  assert.equal(reducir(inicio, { tipo: 'agotarTiempo' }), inicio);
});

test('no se puede repartir de más, de menos, negativo ni a uno mismo', () => {
  const e = partida(3, { fase: { tipo: 'repartir', sorbos: 3, luego: 'siguiente' } });
  const invalidas: Record<number, number>[] = [{ 1: 2 }, { 1: 4 }, { 1: 4, 2: -1 }, { 0: 3 }, { 9: 3 }, { 1: 1.5, 2: 1.5 }];
  for (const cantidades of invalidas) {
    assert.equal(reducir(e, { tipo: 'repartir', cantidades }), e);
  }
  assert.equal(esFase(reducir(e, { tipo: 'repartir', cantidades: { 1: 2, 2: 1 } }), 'beber').tragos.length, 2);
});

test('el escudo anula y el espejo devuelve', () => {
  const base = partida(3, { fase: { tipo: 'repartir', sorbos: 2, luego: 'siguiente' } });
  const reparto = (e: Estado) => reducir(e, { tipo: 'repartir', cantidades: { 1: 2 } });

  const escudo = reducir(reparto(conCartas(base, 1, 'escudo')), { tipo: 'defender', trago: 0, carta: 'escudo' });
  assert.equal(esFase(escudo, 'beber').tragos.length, 0);
  assert.deepEqual(escudo.jugadores[1]!.cartas, []);

  const espejo = reducir(reparto(conCartas(base, 1, 'espejo')), { tipo: 'defender', trago: 0, carta: 'espejo' });
  assert.equal(esFase(espejo, 'beber').tragos[0]!.para, 0);
  const fin = reducir(espejo, { tipo: 'continuar' });
  assert.equal(fin.jugadores[0]!.sorbos, 2);
  assert.equal(fin.jugadores[1]!.repartidos, 2);
});

test('el espejo no sirve si nadie mandó el trago', () => {
  const e = conCartas(partida(3, { fase: { tipo: 'todos', indice: 0 } }), 1, 'espejo');
  const bebiendo = reducir(e, { tipo: 'quienesToman', jugadores: [1] });
  assert.equal(reducir(bebiendo, { tipo: 'defender', trago: 0, carta: 'espejo' }), bebiendo);
});

test('intercambio, brindis y dobles', () => {
  let e = conCartas(partida(), 0, 'intercambio', 'doble', 'brindis');
  e.jugadores[1]!.posicion = 10;
  e = reducir(e, { tipo: 'jugarCarta', carta: 'intercambio', objetivo: 1 });
  assert.deepEqual(e.jugadores.map((j) => j.posicion), [10, 0, 0]);
  e = reducir(e, { tipo: 'jugarCarta', carta: 'doble' });
  e = reducir(e, { tipo: 'jugarCarta', carta: 'brindis', objetivo: 2 });
  assert.equal(esFase(e, 'beber').tragos[0]!.sorbos, 4);
  e = reducir(e, { tipo: 'continuar' });
  esFase(e, 'tirar');
  assert.equal(e.turno, 0);
  assert.deepEqual(e.jugadores[0]!.cartas, []);
});

test('no se juegan cartas que no se tienen, ni contra uno mismo', () => {
  const e = partida();
  assert.equal(reducir(e, { tipo: 'jugarCarta', carta: 'brindis', objetivo: 1 }), e);
  const con = conCartas(e, 0, 'brindis');
  assert.equal(reducir(con, { tipo: 'jugarCarta', carta: 'brindis', objetivo: 0 }), con);
  assert.equal(reducir(con, { tipo: 'jugarCarta', carta: 'brindis' }), con);
});

test('la regla del Grinch dura hasta que vuelve su autor', () => {
  let e = reducir(partida(2, { fase: { tipo: 'grinch' } }), { tipo: 'ponerRegla', texto: '  Nadie dice «no»  ' });
  assert.equal(e.regla?.texto, 'Nadie dice «no»');
  e = reducir(e, { tipo: 'romperRegla', jugador: 1 });
  assert.equal(e.jugadores[1]!.sorbos, 1);
  e = reducir({ ...e, fase: { tipo: 'beber', tragos: [], luego: 'siguiente' } }, { tipo: 'continuar' });
  assert.equal(e.turno, 0);
  assert.equal(e.regla, null);
});

test('quien juega sin alcohol recibe retos en vez de sorbos', () => {
  const e = crearPartida([{ nombre: 'A', sinAlcohol: true, personaje: 0 }, { nombre: 'B', sinAlcohol: false, personaje: 1 }], 1);
  e.fase = { tipo: 'todos', indice: 0 };
  const bebiendo = reducir(e, { tipo: 'quienesToman', jugadores: [0, 1] });
  assert.deepEqual(esFase(bebiendo, 'beber').tragos.map((t) => t.reto !== null), [true, false]);
  const fin = reducir(bebiendo, { tipo: 'continuar' });
  assert.deepEqual(fin.jugadores.map((j) => [j.sorbos, j.retos]), [[0, 1], [1, 0]]);
});

/** A un paso de la estrella: cualquier tirada llega. */
function enLaPunta(n: number, segundos: number, estrellas: number[] = []): Estado {
  const e = partida(n, { segundos });
  e.jugadores[0]!.posicion = META - 1;
  e.jugadores.forEach((j, i) => { j.estrellas = estrellas[i] ?? 0; });
  return e;
}

test('antes de la hora, quien llega gana una estrella, baja a la plaza y sigue jugando', () => {
  let e = reducir(enLaPunta(2, DURACION - 1), { tipo: 'tirar' });
  assert.deepEqual([e.jugadores[0]!.estrellas, e.jugadores[0]!.posicion, e.ganador], [1, META, null]);
  assert.equal(esFase(e, 'repartir').sorbos, 2);
  e = reducir(reducir(e, { tipo: 'repartir', cantidades: { 1: 2 } }), { tipo: 'continuar' });
  esFase(e, 'tirar');
  assert.deepEqual([e.turno, e.jugadores[0]!.posicion], [1, CIUDAD]);
});

test('cumplida la hora, quien llega cierra la partida con la ronda final', () => {
  let e = reducir(enLaPunta(2, DURACION), { tipo: 'tirar' });
  assert.equal(e.ganador, 0);
  e = reducir(reducir(e, { tipo: 'repartir', cantidades: { 1: 5 } }), { tipo: 'continuar' });
  esFase(e, 'final');
});

test('gana quien tenga más estrellas y los empates los rompe quien cierra', () => {
  const cerrar = (estrellas: number[], posiciones: number[] = []) => {
    const e = enLaPunta(3, DURACION, estrellas);
    posiciones.forEach((p, i) => { e.jugadores[i + 1]!.posicion = p; });
    return reducir(e, { tipo: 'tirar' }).ganador;
  };
  assert.equal(cerrar([0, 2, 0]), 1);
  assert.equal(cerrar([1, 2, 0]), 0);
  assert.equal(cerrar([0, 2, 2], [5, 30]), 2);
  assert.equal(cerrar([0, 2, 2], [30, 5]), 1);
  assert.equal(cerrar([0, 2, 2], [15, 15]), 1);
});

test('el reloj suma sin tocar la fase y se detiene al final', () => {
  const e = partida();
  const despues = reducir(e, { tipo: 'reloj', segundos: 5 });
  assert.equal(despues.segundos, 5);
  assert.equal(despues.fase, e.fase);
  const fin = partida(3, { fase: { tipo: 'final' } });
  assert.equal(reducir(fin, { tipo: 'reloj', segundos: 5 }), fin);
});

test('el sorteo decide quién empieza y no gasta reloj', () => {
  const empiezan = new Set<number>();
  for (let semilla = 1; semilla <= 60; semilla++) {
    const inicio = crearPartida(partida(4).jugadores, semilla);
    assert.equal(reducir(inicio, { tipo: 'continuar' }), inicio);
    assert.equal(reducir(inicio, { tipo: 'reloj', segundos: 5 }), inicio);
    const sorteado = reducir(inicio, { tipo: 'sortear' });
    const { elegido } = esFase(sorteado, 'sorteo');
    assert.equal(reducir(sorteado, { tipo: 'sortear' }), sorteado);
    const e = reducir(sorteado, { tipo: 'continuar' });
    esFase(e, 'tirar');
    assert.equal(e.turno, elegido);
    empiezan.add(e.turno);
  }
  assert.deepEqual([...empiezan].sort(), [0, 1, 2, 3]);
});

test('la bomba arde un rato al azar y castiga a quien le explota', () => {
  const casilla = CASILLAS.indexOf('bomba') + 1;
  const mechas = new Set<number>();
  for (let semilla = 1; semilla <= 300; semilla++) {
    const inicio = partida(3, { semilla });
    // Desde la casilla anterior, solo un 1 cae en la bomba.
    inicio.jugadores[0]!.posicion = casilla - 1;
    const e = reducir(inicio, { tipo: 'tirar' });
    if (e.dado !== 1) continue;
    const { mecha, tema } = esFase(e, 'bomba');
    assert.ok(mecha >= 20 && mecha <= 45 && TEMAS_BOMBA[tema]);
    mechas.add(mecha);
  }
  assert.ok(mechas.size > 10);

  const encendida = partida(3, { fase: { tipo: 'bomba', tema: 0, mecha: 20 } });
  for (const [jugador, fuera] of [[9, []], [2, [2]], [2, [0, 0]], [null, [1]], [null, [0, 1, 2]]] as const) {
    assert.equal(reducir(encendida, { tipo: 'explotar', jugador, fuera: [...fuera] }), encendida);
  }
  const e = reducir(encendida, { tipo: 'explotar', jugador: 2, fuera: [] });
  assert.deepEqual(esFase(e, 'beber').tragos.map((t) => [t.para, t.sorbos, t.de]), [[2, 2, null]]);
  assert.equal(e.jugadores[2]!.bombas, 1);

  // Quien quedó fuera también toma, pero la bomba solo le explotó a una persona.
  const varios = reducir(encendida, { tipo: 'explotar', jugador: 2, fuera: [0] });
  assert.deepEqual(esFase(varios, 'beber').tragos.map((t) => t.para), [0, 2]);
  assert.deepEqual(varios.jugadores.map((j) => j.bombas), [0, 0, 1]);

  const sobreviviente = reducir(encendida, { tipo: 'explotar', jugador: null, fuera: [0, 1] });
  assert.deepEqual(esFase(sobreviviente, 'beber').tragos.map((t) => t.para), [0, 1]);
  assert.deepEqual(sobreviviente.jugadores.map((j) => j.bombas), [0, 0, 0]);
});

test('cada ficha actúa lo que le pasa a su dueño', () => {
  const bomba = partida(4, { fase: { tipo: 'bomba', tema: 0, mecha: 20 } });
  bomba.jugadores[1]!.sinAlcohol = true;
  assert.deepEqual(animosDe(bomba), [null, null, null, null]);
  // Quien cumple un reto no bebe, pero a cualquiera le puede explotar.
  assert.deepEqual(animosDe(reducir(bomba, { tipo: 'explotar', jugador: 2, fuera: [0, 1] })), ['bebe', null, 'explota', null]);
  assert.deepEqual(animosDe(reducir(bomba, { tipo: 'explotar', jugador: 1, fuera: [] })), [null, 'explota', null, null]);
  assert.deepEqual(animosDe(reducir(bomba, { tipo: 'explotar', jugador: null, fuera: [0, 1, 2] })), ['bebe', null, 'bebe', null]);

  const robo = reducir(conCartas(conCartas(partida(), 0, 'robar'), 1, 'escudo'), { tipo: 'jugarCarta', carta: 'robar', objetivo: 1, robada: 'escudo' });
  assert.deepEqual(animosDe(robo), ['roba', 'robado', null]);
  // Robar un «Robar» y usarlo enseguida con la misma persona es otro robo, y se actúa de nuevo.
  const recibida = partida(3, { fase: { tipo: 'regalo', carta: 'robar' } });
  const primero = reducir(conCartas(conCartas(recibida, 0, 'robar'), 1, 'robar', 'escudo'), { tipo: 'jugarCarta', carta: 'robar', objetivo: 1, robada: 'robar' });
  const segundo = reducir(primero, { tipo: 'jugarCarta', carta: 'robar', objetivo: 1, robada: 'escudo' });
  assert.deepEqual([roboDe(recibida), roboDe(primero), roboDe(segundo)], [null, '1-1', '1-0']);

  const pregunta = (elegida: number | 'tiempo' | null) =>
    animosDe(partida(2, { fase: { tipo: 'pregunta', categoria: 'navidad', indice: 0, opciones: [0, 1], apuesta: 1, elegida } }));
  assert.deepEqual([pregunta(null), pregunta(1), pregunta('tiempo'), pregunta(0)], [[null, null], [null, null], [null, null], ['festeja', null]]);
});

test('el avance de una fase solo se retoma en ese mismo momento de la partida', () => {
  const datos = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => datos.set(k, v), removeItem: (k: string) => datos.delete(k) },
  });
  guardarAvance('a', { falta: 12, fuera: [1] });
  assert.equal(cargarAvance('a')?.falta, 12);
  assert.deepEqual(cargarAvance('a')?.fuera, [1]);
  assert.equal(cargarAvance('b'), null);
  for (const roto of ['{', 'null', '{"marca":"a"}', '{"marca":"a","falta":"9"}', '{"marca":"a","falta":9,"fuera":1}']) {
    datos.set([...datos.keys()][0]!, roto);
    assert.equal(cargarAvance('a'), null);
  }
  guardarAvance('a', null);
  assert.equal(datos.size, 0);
});

test('una carta recién recibida se puede usar al momento y el turno pasa', () => {
  const recibir = (carta: Carta) => conCartas(partida(3, { fase: { tipo: 'regalo', carta } }), 0, carta);

  const doble = reducir(recibir('doble'), { tipo: 'jugarCarta', carta: 'doble' });
  assert.deepEqual([doble.turno, doble.doble, doble.dobleSiguiente, doble.jugadores[0]!.cartas.length], [1, true, false, 0]);
  const despues = reducir({ ...doble, fase: { tipo: 'beber', tragos: [], luego: 'siguiente' } }, { tipo: 'continuar' });
  assert.deepEqual([despues.turno, despues.doble], [2, false]);

  const intercambio = recibir('intercambio');
  intercambio.jugadores[1]!.posicion = 9;
  const cambiado = reducir(intercambio, { tipo: 'jugarCarta', carta: 'intercambio', objetivo: 1 });
  assert.deepEqual([cambiado.turno, cambiado.jugadores[0]!.posicion, cambiado.jugadores[1]!.posicion], [1, 9, 0]);

  const brindis = reducir(reducir(recibir('brindis'), { tipo: 'jugarCarta', carta: 'brindis', objetivo: 2 }), { tipo: 'continuar' });
  assert.deepEqual([brindis.turno, brindis.jugadores[2]!.sorbos], [1, 2]);

  // Solo la que se acaba de recibir, y nunca una defensa.
  const otra = conCartas(recibir('escudo'), 0, 'escudo', 'doble');
  assert.equal(reducir(otra, { tipo: 'jugarCarta', carta: 'doble' }), otra);
  assert.equal(reducir(otra, { tipo: 'jugarCarta', carta: 'escudo' }), otra);
});

test('robar quita una carta y sigue el turno donde iba', () => {
  const base = conCartas(conCartas(partida(), 0, 'robar'), 1, 'doble', 'escudo');
  // Hay que decir cuál, y esa persona la tiene que tener.
  assert.equal(reducir(base, { tipo: 'jugarCarta', carta: 'robar', objetivo: 1 }), base);
  assert.equal(reducir(base, { tipo: 'jugarCarta', carta: 'robar', objetivo: 1, robada: 'espejo' }), base);
  assert.equal(reducir(base, { tipo: 'jugarCarta', carta: 'robar', objetivo: 2, robada: 'escudo' }), base);

  const robada = reducir(base, { tipo: 'jugarCarta', carta: 'robar', objetivo: 1, robada: 'escudo' });
  assert.deepEqual([esFase(robada, 'regalo').carta, esFase(robada, 'regalo').de], ['escudo', 1]);
  assert.deepEqual(robada.jugadores.map((j) => j.cartas), [['escudo'], ['doble'], []]);
  const sigue = reducir(robada, { tipo: 'continuar' });
  esFase(sigue, 'tirar');
  assert.equal(sigue.turno, 0);

  // Al recibirla, se roba y lo robado también se puede usar al momento.
  const recibida = conCartas(conCartas(partida(3, { fase: { tipo: 'regalo', carta: 'robar' } }), 0, 'robar'), 1, 'doble');
  const conDoble = reducir(recibida, { tipo: 'jugarCarta', carta: 'robar', objetivo: 1, robada: 'doble' });
  const usada = reducir(conDoble, { tipo: 'jugarCarta', carta: 'doble' });
  assert.deepEqual([usada.turno, usada.doble], [1, true]);
  assert.equal(reducir(conDoble, { tipo: 'continuar' }).turno, 1);
});

test('los premios se comparten entre dos y no salen con más empates ni en cero', () => {
  const { jugadores } = partida(4);
  assert.deepEqual(repartirPremios(jugadores), []);
  jugadores[1]!.sorbos = 9;
  jugadores[0]!.bombas = jugadores[2]!.bombas = 1;
  for (const i of [0, 1, 2]) jugadores[i]!.aciertos = 3;
  assert.deepEqual(
    repartirPremios(jugadores).map((p) => [p.titulo, p.motivo, p.ganadores.map((j) => j.id)]),
    [['La esponja', '9 sorbos', [1]], ['Mecha corta', '1 bomba', [0, 2]]],
  );
});

test('las preguntas no se repiten hasta agotar la categoría', () => {
  let e = partida(3, { fase: { tipo: 'categoria' } });
  const vistas = new Set<number>();
  const total = CATEGORIAS.navidad.preguntas.length;
  for (let i = 0; i <= total; i++) {
    e = reducir({ ...e, fase: { tipo: 'categoria' } }, { tipo: 'elegirCategoria', categoria: 'navidad', apuesta: 1 });
    if (i < total) vistas.add(esFase(e, 'pregunta').indice);
  }
  assert.equal(vistas.size, total);
});

/** Juega al azar, como un grupo que acierta más o menos la mitad de las preguntas. */
function jugarSola(n: number, semilla: number): Estado {
  let e = crearPartida(Array.from({ length: n }, (_, i) => ({ nombre: `J${i}`, sinAlcohol: i === 0, personaje: i })), semilla);
  let s = semilla;
  const al = (max: number) => (s = (s * 48271) % 2147483647) % max;
  const categorias = (Object.keys(CATEGORIAS) as CategoriaId[]).filter((c) => CATEGORIAS[c].preguntas.length);

  for (let paso = 0; paso < 9000; paso++) {
    const { fase, turno } = e;
    const otro = (turno + 1 + al(n - 1)) % n;
    let accion: Accion = { tipo: 'continuar' };
    switch (fase.tipo) {
      case 'final': return e;
      case 'sorteo': if (fase.elegido === null) accion = { tipo: 'sortear' }; break;
      case 'tirar': {
        const carta = e.jugadores[turno]!.cartas.find((c) => c === 'brindis' || c === 'intercambio' || (c === 'doble' && !e.doble) || (c === 'robar' && e.jugadores[otro]!.cartas.length > 0));
        if (!carta) e = reducir(e, { tipo: 'reloj', segundos: 48 });
        accion = carta ? { tipo: 'jugarCarta', carta, objetivo: otro, robada: e.jugadores[otro]!.cartas[0] } : { tipo: 'tirar' };
        break;
      }
      case 'categoria': accion = { tipo: 'elegirCategoria', categoria: categorias[al(categorias.length)]!, apuesta: 1 + al(3) }; break;
      case 'pregunta': if (fase.elegida === null) accion = { tipo: 'responder', opcion: al(2) }; break;
      case 'ruleta': if (fase.resultado === null) accion = { tipo: 'girar' }; break;
      case 'grinch': accion = { tipo: 'ponerRegla', texto: 'x' }; break;
      case 'todos': accion = { tipo: 'quienesToman', jugadores: DINAMICAS[fase.indice]!.tipo === 'nunca' ? [turno, otro] : [otro] }; break;
      case 'regalo': {
        const usable = ['brindis', 'intercambio', 'doble'].includes(fase.carta) || (fase.carta === 'robar' && e.jugadores[otro]!.cartas.length > 0);
        if (usable && !fase.antesDeTirar && al(2)) accion = { tipo: 'jugarCarta', carta: fase.carta, objetivo: otro, robada: e.jugadores[otro]!.cartas[0] };
        break;
      }
      case 'bomba': {
        // Más o menos uno de cada tres queda fuera antes de la explosión.
        const jugador = al(n);
        accion = { tipo: 'explotar', jugador, fuera: e.jugadores.map((j) => j.id).filter((id) => id !== jugador && al(3) === 0) };
        break;
      }
      case 'repartir': accion = { tipo: 'repartir', cantidades: { [otro]: fase.sorbos } }; break;
    }
    const siguiente = reducir(e, accion);
    assert.notEqual(siguiente, e, `atascada en ${fase.tipo}`);
    for (const j of siguiente.jugadores) {
      assert.ok(j.posicion >= 0 && j.posicion <= META && Number.isInteger(j.posicion));
      assert.ok(j.cartas.length <= 3 && Number.isInteger(j.sorbos));
    }
    e = siguiente;
  }
  assert.fail('la partida no terminó');
}

test('60 partidas al azar por cada tamaño de grupo terminan con el reloj', (t) => {
  for (let n = 2; n <= 8; n++) {
    let turnos = 0;
    let sorbos = 0;
    let maximo = 0;
    for (let s = 1; s <= 60; s++) {
      const e = jugarSola(n, s * 7919);
      turnos += e.turnos;
      sorbos += e.jugadores.reduce((total, j) => total + j.sorbos, 0) / (n - 1);
      maximo = Math.max(maximo, ...e.jugadores.map((j) => j.sorbos));
    }
    t.diagnostic(`${n} jugadores: ${(turnos / 60).toFixed(0)} turnos, ${(sorbos / 60).toFixed(1)} sorbos por persona, máximo ${maximo}`);
    // A 48 segundos por turno, la hora son 75 turnos y luego falta la última subida.
    assert.ok(turnos / 60 >= 70 && turnos / 60 < 120);
  }
});
