import { CATEGORIAS, DINAMICAS, RETOS_SIN_ALCOHOL, TEMAS_BOMBA, type CategoriaId } from './contenido.ts';

/** Las primeras 15 casillas cruzan la ciudad; la 15 es la plaza al pie del árbol. */
export const CIUDAD = 15;
export const META = 40;
/** Segundos de juego antes de la última subida. */
export const DURACION = 60 * 60;
export const MAX_CARTAS = 3;
export const MIN_JUGADORES = 2;
export const MAX_JUGADORES = 8;
export const MAX_NOMBRE = 12;
export const MAX_REGLA = 80;
export const SORBOS_ESTRELLA = 2;
export const SORBOS_FINAL = 5;
export const SORBOS_BOMBA = 2;
/** Para leer la pregunta y responderla. */
export const SEGUNDOS_PREGUNTA = 30;
/** Segundos que puede durar la mecha. */
const MECHA = { minima: 20, maxima: 45 };

export type TipoCasilla = 'pregunta' | 'ruleta' | 'regalo' | 'grinch' | 'todos' | 'bomba';

/** Casillas 1 a 39, en orden. La 0 es la salida y la 40 es la estrella. */
export const CASILLAS: readonly TipoCasilla[] = [
  // Ciudad
  'pregunta', 'regalo', 'todos', 'pregunta', 'ruleta',
  'grinch', 'bomba', 'regalo', 'ruleta', 'pregunta',
  'todos', 'pregunta', 'regalo', 'bomba', 'grinch',
  // Árbol
  'pregunta', 'regalo', 'todos', 'pregunta', 'ruleta', 'grinch',
  'pregunta', 'regalo', 'ruleta', 'bomba', 'todos', 'pregunta',
  'regalo', 'ruleta', 'bomba', 'pregunta', 'todos', 'ruleta',
  'pregunta', 'regalo', 'todos', 'pregunta', 'ruleta', 'grinch',
];

export type Carta = 'intercambio' | 'brindis' | 'doble' | 'robar' | 'escudo' | 'espejo';
export type CartaDefensa = Extract<Carta, 'escudo' | 'espejo'>;

export const CARTAS: Record<Carta, { nombre: string; descripcion: string; defensa: boolean }> = {
  intercambio: { nombre: 'Intercambio', descripcion: 'Cambia de lugar con otra persona.', defensa: false },
  brindis: { nombre: 'Va por ti', descripcion: 'Manda 2 sorbos a quien quieras.', defensa: false },
  doble: { nombre: 'Tragos dobles', descripcion: 'Todo lo que se tome en este turno vale doble, incluso lo tuyo. Si la usas al recibirla, vale para el turno siguiente.', defensa: false },
  robar: { nombre: 'Robar', descripcion: 'Le quitas a alguien la carta que quieras.', defensa: false },
  escudo: { nombre: 'Escudo', descripcion: 'Te salva cuando te toque tomar.', defensa: true },
  espejo: { nombre: 'Espejo', descripcion: 'Devuelve los sorbos a quien te los mandó.', defensa: true },
};
const NOMBRES_CARTAS = Object.keys(CARTAS) as Carta[];

type EfectoRuleta = 'tomas' | 'repartes' | 'todos' | 'retrocedes' | 'salvas' | 'avanzas' | 'vecinos' | 'carta';

export const RULETA: readonly { corto: string; texto: string; efecto: EfectoRuleta }[] = [
  { corto: 'Tomas 2', texto: 'Tomas 2 sorbos', efecto: 'tomas' },
  { corto: 'Avanzas 2', texto: 'Avanzas 2 casillas', efecto: 'avanzas' },
  { corto: 'Todos', texto: 'Todos toman 1 sorbo', efecto: 'todos' },
  { corto: 'Repartes 3', texto: 'Repartes 3 sorbos', efecto: 'repartes' },
  { corto: 'Atrás 3', texto: 'Retrocedes 3 casillas', efecto: 'retrocedes' },
  { corto: 'Carta', texto: 'Ganas una carta', efecto: 'carta' },
  { corto: 'Vecinos', texto: 'Tus vecinos de turno toman 2 sorbos', efecto: 'vecinos' },
  { corto: 'Te salvas', texto: 'Te salvas, no pasa nada', efecto: 'salvas' },
];

export interface Jugador {
  id: number;
  nombre: string;
  /** Dos letras para la ficha, distintas en todo el grupo. */
  siglas: string;
  /** Índice en `PERSONAJES`; nadie lo repite. Solo cambia cómo se ve. */
  personaje: number;
  sinAlcohol: boolean;
  posicion: number;
  estrellas: number;
  cartas: Carta[];
  sorbos: number;
  retos: number;
  repartidos: number;
  aciertos: number;
  reglasRotas: number;
  bombas: number;
}

export interface Trago {
  id: number;
  para: number;
  sorbos: number;
  /** Quién lo mandó; null si salió del azar o de fallar. Solo se refleja lo que alguien mandó. */
  de: number | null;
  /** Reto que lo reemplaza si la persona juega sin alcohol. */
  reto: string | null;
}

type Luego = 'tirar' | 'siguiente' | 'final';

export type Fase =
  | { tipo: 'sorteo'; elegido: number | null }
  | { tipo: 'tirar' }
  | { tipo: 'categoria' }
  | { tipo: 'pregunta'; categoria: CategoriaId; indice: number; opciones: number[]; apuesta: number; elegida: number | 'tiempo' | null }
  | { tipo: 'ruleta'; resultado: number | null }
  /** `de`: a quién se la robaron, si no salió de un regalo. `antesDeTirar`: robada al empezar el turno, que sigue. */
  | { tipo: 'regalo'; carta: Carta; de?: number; antesDeTirar?: boolean }
  | { tipo: 'grinch' }
  | { tipo: 'todos'; indice: number }
  | { tipo: 'bomba'; tema: number; mecha: number }
  | { tipo: 'repartir'; sorbos: number; luego: Luego }
  /** `bomba`: a quién le explotó, si los tragos vienen de ahí. */
  | { tipo: 'beber'; tragos: Trago[]; luego: Luego; bomba?: number }
  | { tipo: 'final' };

export interface Estado {
  jugadores: Jugador[];
  turno: number;
  turnos: number;
  /** Tiempo jugado con la página abierta. */
  segundos: number;
  dado: number | null;
  fase: Fase;
  doble: boolean;
  /** Alguien usó «Tragos dobles» al recibirla: su turno ya terminaba. */
  dobleSiguiente: boolean;
  regla: { texto: string; autor: number } | null;
  ganador: number | null;
  usadas: Record<string, number[]>;
  semilla: number;
}

export type Accion =
  | { tipo: 'sortear' }
  | { tipo: 'tirar' }
  | { tipo: 'jugarCarta'; carta: Carta; objetivo?: number; /** Con «robar»: cuál se lleva. */ robada?: Carta }
  | { tipo: 'elegirCategoria'; categoria: CategoriaId; apuesta: number }
  | { tipo: 'responder'; opcion: number }
  | { tipo: 'agotarTiempo' }
  | { tipo: 'girar' }
  | { tipo: 'ponerRegla'; texto: string }
  | { tipo: 'romperRegla'; jugador: number }
  | { tipo: 'quienesToman'; jugadores: number[] }
  /** `jugador`: a quién le explotó; null si solo quedó una persona sin perder. */
  | { tipo: 'explotar'; jugador: number | null; fuera: number[] }
  | { tipo: 'repartir'; cantidades: Record<number, number> }
  | { tipo: 'defender'; trago: number; carta: CartaDefensa }
  | { tipo: 'continuar' }
  | { tipo: 'reloj'; segundos: number };

/** Dos letras por nombre. Si chocan (Marta y Maximiliano), prueba con las letras siguientes. */
export function crearSiglas(nombres: string[]): string[] {
  const usadas = new Set<string>();
  return nombres.map((nombre, i) => {
    const [primera = '', ...resto] = nombre.replaceAll(' ', '');
    const opciones = [...(resto.length ? resto : ['']), String(i + 1)].map((letra) => primera + letra);
    const siglas = opciones.find((o) => !usadas.has(o.toLowerCase())) ?? primera + (i + 1);
    usadas.add(siglas.toLowerCase());
    return siglas;
  });
}

/** Si otra persona ya tiene ese personaje, los intercambian. */
export function elegirPersonaje<T extends { personaje: number }>(grupo: T[], indice: number, personaje: number): T[] {
  const previo = grupo[indice]!.personaje;
  return grupo.map((p, i) => {
    if (i === indice) return { ...p, personaje };
    return p.personaje === personaje ? { ...p, personaje: previo } : p;
  });
}

export function crearPartida(jugadores: Pick<Jugador, 'nombre' | 'sinAlcohol' | 'personaje'>[], semilla: number): Estado {
  if (jugadores.length < MIN_JUGADORES || jugadores.length > MAX_JUGADORES) {
    throw new RangeError(`Se necesitan entre ${MIN_JUGADORES} y ${MAX_JUGADORES} jugadores`);
  }
  const siglas = crearSiglas(jugadores.map((j) => j.nombre));
  return {
    jugadores: jugadores.map((j, id) => ({
      ...j, id, siglas: siglas[id]!, posicion: 0, estrellas: 0, cartas: [], sorbos: 0, retos: 0, repartidos: 0,
      aciertos: 0, reglasRotas: 0, bombas: 0,
    })),
    turno: 0,
    turnos: 0,
    segundos: 0,
    dado: null,
    fase: { tipo: 'sorteo', elegido: null },
    doble: false,
    dobleSiguiente: false,
    regla: null,
    ganador: null,
    usadas: {},
    semilla,
  };
}

/**
 * Entero entre 0 y n - 1 (mulberry32). La semilla vive en el estado para que
 * `reducir` sea pura: mismo estado y misma acción dan siempre el mismo resultado.
 */
function azar(e: Estado, n: number): number {
  e.semilla = (e.semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(e.semilla ^ (e.semilla >>> 15), 1 | e.semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
}

/** Saca un índice sin repetir hasta agotar la lista. */
function sacar(e: Estado, clave: string, total: number): number {
  let usadas = e.usadas[clave] ?? [];
  if (usadas.length >= total) usadas = [];
  const libres = Array.from({ length: total }, (_, i) => i).filter((i) => !usadas.includes(i));
  const elegido = libres[azar(e, libres.length)]!;
  e.usadas[clave] = [...usadas, elegido];
  return elegido;
}

function barajar(e: Estado, n: number): number[] {
  const lista = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = azar(e, i + 1);
    [lista[i], lista[j]] = [lista[j]!, lista[i]!];
  }
  return lista;
}

function retoPara(e: Estado, id: number): string | null {
  if (!e.jugadores[id]!.sinAlcohol) return null;
  return RETOS_SIN_ALCOHOL[sacar(e, 'sinAlcohol', RETOS_SIN_ALCOHOL.length)]!;
}

function beber(e: Estado, tragos: { para: number; sorbos: number; de?: number }[], luego: Luego = 'siguiente'): Extract<Fase, { tipo: 'beber' }> {
  return {
    tipo: 'beber',
    luego,
    tragos: tragos.map((t, id) => ({
      id,
      para: t.para,
      sorbos: t.sorbos * (e.doble ? 2 : 1),
      de: t.de ?? null,
      reto: retoPara(e, t.para),
    })),
  };
}

function pasarA(e: Estado, luego: Luego): void {
  if (luego !== 'siguiente') {
    e.fase = { tipo: luego };
    return;
  }
  const actual = e.jugadores[e.turno]!;
  if (actual.posicion === META) actual.posicion = CIUDAD;
  e.turno = (e.turno + 1) % e.jugadores.length;
  e.turnos += 1;
  e.dado = null;
  e.doble = e.dobleSiguiente;
  e.dobleSiguiente = false;
  if (e.regla?.autor === e.turno) e.regla = null;
  e.fase = { tipo: 'tirar' };
}

/** Con la mano llena, el regalo se convierte en sorbos para repartir. */
function darCarta(e: Estado, jugador: Jugador): Fase {
  if (jugador.cartas.length >= MAX_CARTAS) return { tipo: 'repartir', sorbos: 2, luego: 'siguiente' };
  const carta = NOMBRES_CARTAS[azar(e, NOMBRES_CARTAS.length)]!;
  jugador.cartas.push(carta);
  return { tipo: 'regalo', carta };
}

function faseDeCasilla(e: Estado, jugador: Jugador): Fase {
  switch (CASILLAS[jugador.posicion - 1]!) {
    case 'pregunta': return { tipo: 'categoria' };
    case 'ruleta': return { tipo: 'ruleta', resultado: null };
    case 'regalo': return darCarta(e, jugador);
    case 'grinch': return { tipo: 'grinch' };
    case 'todos': return { tipo: 'todos', indice: sacar(e, 'dinamicas', DINAMICAS.length) };
    case 'bomba': return {
      tipo: 'bomba',
      tema: sacar(e, 'bomba', TEMAS_BOMBA.length),
      mecha: MECHA.minima + azar(e, MECHA.maxima - MECHA.minima + 1),
    };
  }
}

function aplicarRuleta(e: Estado, jugador: Jugador, efecto: EfectoRuleta): void {
  const n = e.jugadores.length;
  switch (efecto) {
    case 'tomas':
      e.fase = beber(e, [{ para: jugador.id, sorbos: 2 }]);
      return;
    case 'todos':
      e.fase = beber(e, e.jugadores.map((j) => ({ para: j.id, sorbos: 1 })));
      return;
    case 'vecinos': {
      const vecinos = new Set([(jugador.id + n - 1) % n, (jugador.id + 1) % n]);
      e.fase = beber(e, [...vecinos].map((para) => ({ para, sorbos: 2 })));
      return;
    }
    case 'repartes':
      e.fase = { tipo: 'repartir', sorbos: 3, luego: 'siguiente' };
      return;
    case 'carta':
      e.fase = darCarta(e, jugador);
      return;
    case 'avanzas':
      // A la estrella solo se llega con el dado.
      jugador.posicion = Math.min(jugador.posicion + 2, META - 1);
      break;
    case 'retrocedes':
      jugador.posicion = Math.max(jugador.posicion - 3, 0);
      break;
    case 'salvas':
      break;
  }
  pasarA(e, 'siguiente');
}

function quitarCarta(jugador: Jugador, carta: Carta): boolean {
  const i = jugador.cartas.indexOf(carta);
  if (i === -1) return false;
  jugador.cartas.splice(i, 1);
  return true;
}

function anotar(jugador: Jugador, sorbos: number): void {
  if (jugador.sinAlcohol) jugador.retos += 1;
  else jugador.sorbos += sorbos;
}

/** Aplica una acción. Si no es válida en la fase actual (p. ej. un doble clic), devuelve el mismo estado. */
export function reducir(estado: Estado, accion: Accion): Estado {
  if (accion.tipo === 'reloj') {
    // Sin clonar: la fase sigue siendo la misma y la pantalla no se reinicia en cada tic.
    return estado.fase.tipo === 'final' || estado.fase.tipo === 'sorteo' ? estado : { ...estado, segundos: estado.segundos + accion.segundos };
  }
  const e = structuredClone(estado);
  return aplicar(e, accion) ? e : estado;
}

export const esUltimaSubida = (e: Estado) => e.segundos >= DURACION;

/** Más estrellas; si hay empate, quien cerró la partida; si no está entre los empatados, quien vaya más arriba, y luego el orden de turno. */
function elegirGanador(e: Estado, cierra: Jugador): Jugador {
  const maximo = Math.max(...e.jugadores.map((j) => j.estrellas));
  if (cierra.estrellas === maximo) return cierra;
  return e.jugadores.filter((j) => j.estrellas === maximo).reduce((a, b) => (b.posicion > a.posicion ? b : a));
}

export interface Premio {
  titulo: string;
  motivo: string;
  ganadores: Jugador[];
}

const PREMIOS: { titulo: string; dato: 'sorbos' | 'repartidos' | 'aciertos' | 'reglasRotas' | 'bombas' | 'retos'; uno: string; varios: string }[] = [
  { titulo: 'La esponja', dato: 'sorbos', uno: 'sorbo', varios: 'sorbos' },
  { titulo: 'Mano suelta', dato: 'repartidos', uno: 'sorbo repartido', varios: 'sorbos repartidos' },
  { titulo: 'Cerebrito', dato: 'aciertos', uno: 'respuesta correcta', varios: 'respuestas correctas' },
  { titulo: 'Rompe reglas', dato: 'reglasRotas', uno: 'regla rota', varios: 'reglas rotas' },
  { titulo: 'Mecha corta', dato: 'bombas', uno: 'bomba', varios: 'bombas' },
  { titulo: 'Alma de la fiesta', dato: 'retos', uno: 'reto cumplido', varios: 'retos cumplidos' },
];

/** Dos empatados comparten el premio; con más empates, o si nadie sumó, no se entrega. */
export function repartirPremios(jugadores: Jugador[]): Premio[] {
  return PREMIOS.flatMap(({ titulo, dato, uno, varios }) => {
    const maximo = Math.max(...jugadores.map((j) => j[dato]));
    const ganadores = jugadores.filter((j) => j[dato] === maximo);
    if (maximo === 0 || ganadores.length > 2) return [];
    return [{ titulo, motivo: `${maximo} ${maximo === 1 ? uno : varios}`, ganadores }];
  });
}

function aplicar(e: Estado, accion: Exclude<Accion, { tipo: 'reloj' }>): boolean {
  const actual = e.jugadores[e.turno]!;
  const { fase } = e;

  switch (accion.tipo) {
    case 'sortear':
      if (fase.tipo !== 'sorteo' || fase.elegido !== null) return false;
      fase.elegido = azar(e, e.jugadores.length);
      return true;

    case 'tirar': {
      if (fase.tipo !== 'tirar') return false;
      e.dado = azar(e, 6) + 1;
      actual.posicion = Math.min(actual.posicion + e.dado, META);
      if (actual.posicion === META) {
        actual.estrellas += 1;
        if (esUltimaSubida(e)) {
          e.ganador = elegirGanador(e, actual).id;
          e.fase = { tipo: 'repartir', sorbos: SORBOS_FINAL, luego: 'final' };
        } else {
          e.fase = { tipo: 'repartir', sorbos: SORBOS_ESTRELLA, luego: 'siguiente' };
        }
      } else {
        e.fase = faseDeCasilla(e, actual);
      }
      return true;
    }

    case 'jugarCarta': {
      const recibida = fase.tipo === 'regalo' && !fase.antesDeTirar && fase.carta === accion.carta;
      if ((fase.tipo !== 'tirar' && !recibida) || CARTAS[accion.carta].defensa) return false;
      // La casilla del regalo cierra el turno: lo que se use ahí ya no vuelve a tirar.
      const luego = recibida ? 'siguiente' : 'tirar';
      if (accion.carta === 'doble') {
        if ((!recibida && e.doble) || !quitarCarta(actual, 'doble')) return false;
        if (recibida) {
          e.dobleSiguiente = true;
          pasarA(e, luego);
        } else {
          e.doble = true;
        }
        return true;
      }
      const objetivo = accion.objetivo === undefined ? undefined : e.jugadores[accion.objetivo];
      if (!objetivo || objetivo.id === actual.id) return false;
      const { robada } = accion;
      if (accion.carta === 'robar' && (!robada || !objetivo.cartas.includes(robada))) return false;
      if (!quitarCarta(actual, accion.carta)) return false;
      if (accion.carta === 'intercambio') {
        [actual.posicion, objetivo.posicion] = [objetivo.posicion, actual.posicion];
        if (recibida) pasarA(e, luego);
      } else if (accion.carta === 'robar') {
        quitarCarta(objetivo, robada!);
        actual.cartas.push(robada!);
        e.fase = { tipo: 'regalo', carta: robada!, de: objetivo.id, antesDeTirar: !recibida };
      } else {
        e.fase = beber(e, [{ para: objetivo.id, sorbos: 2, de: actual.id }], luego);
      }
      return true;
    }

    case 'elegirCategoria': {
      const preguntas = CATEGORIAS[accion.categoria]?.preguntas;
      if (fase.tipo !== 'categoria' || !preguntas?.length || ![1, 2, 3].includes(accion.apuesta)) return false;
      const indice = sacar(e, accion.categoria, preguntas.length);
      e.fase = {
        tipo: 'pregunta',
        categoria: accion.categoria,
        indice,
        opciones: barajar(e, preguntas[indice]!.opciones.length),
        apuesta: accion.apuesta,
        elegida: null,
      };
      return true;
    }

    case 'responder':
      if (fase.tipo !== 'pregunta' || fase.elegida !== null || !fase.opciones.includes(accion.opcion)) return false;
      fase.elegida = accion.opcion;
      if (accion.opcion === 0) actual.aciertos += 1;
      return true;

    case 'agotarTiempo':
      if (fase.tipo !== 'pregunta' || fase.elegida !== null) return false;
      fase.elegida = 'tiempo';
      return true;

    case 'girar':
      if (fase.tipo !== 'ruleta' || fase.resultado !== null) return false;
      fase.resultado = azar(e, RULETA.length);
      return true;

    case 'ponerRegla': {
      const texto = accion.texto.trim().slice(0, MAX_REGLA);
      if (fase.tipo !== 'grinch' || !texto) return false;
      e.regla = { texto, autor: actual.id };
      pasarA(e, 'siguiente');
      return true;
    }

    case 'romperRegla': {
      const culpable = e.jugadores[accion.jugador];
      if (!e.regla || !culpable || fase.tipo === 'final') return false;
      anotar(culpable, e.doble ? 2 : 1);
      culpable.reglasRotas += 1;
      return true;
    }

    case 'quienesToman': {
      if (fase.tipo !== 'todos') return false;
      const ids = [...new Set(accion.jugadores)];
      if (!ids.every((id) => e.jugadores[id])) return false;
      const { sorbos } = DINAMICAS[fase.indice]!;
      e.fase = beber(e, ids.map((para) => ({ para, sorbos })));
      return true;
    }

    case 'explotar': {
      const { jugador, fuera } = accion;
      if (fase.tipo !== 'bomba') return false;
      const pierden = jugador === null ? fuera : [...fuera, jugador];
      const validos = pierden.every((id) => e.jugadores[id]) && new Set(pierden).size === pierden.length;
      // Sin explosión, tiene que haber quedado exactamente una persona.
      if (!validos || (jugador === null && fuera.length !== e.jugadores.length - 1)) return false;
      e.fase = beber(e, pierden.map((para) => ({ para, sorbos: SORBOS_BOMBA })));
      if (jugador !== null) {
        e.jugadores[jugador]!.bombas += 1;
        e.fase.bomba = jugador;
      }
      return true;
    }

    case 'repartir': {
      if (fase.tipo !== 'repartir') return false;
      const partes = Object.entries(accion.cantidades).map(([id, sorbos]) => ({ para: Number(id), sorbos }));
      const validas = partes.every(
        ({ para, sorbos }) => e.jugadores[para] && para !== actual.id && Number.isInteger(sorbos) && sorbos >= 0,
      );
      if (!validas || partes.reduce((total, p) => total + p.sorbos, 0) !== fase.sorbos) return false;
      e.fase = beber(e, partes.filter((p) => p.sorbos > 0).map((p) => ({ ...p, de: actual.id })), fase.luego);
      return true;
    }

    case 'defender': {
      if (fase.tipo !== 'beber') return false;
      const trago = fase.tragos.find((t) => t.id === accion.trago);
      if (!trago || (accion.carta === 'espejo' && trago.de === null)) return false;
      if (!quitarCarta(e.jugadores[trago.para]!, accion.carta)) return false;
      if (accion.carta === 'escudo') {
        fase.tragos = fase.tragos.filter((t) => t !== trago);
      } else {
        [trago.para, trago.de] = [trago.de!, trago.para];
        trago.reto = retoPara(e, trago.para);
      }
      return true;
    }

    case 'continuar':
      return continuar(e, actual);
  }
}

function continuar(e: Estado, actual: Jugador): boolean {
  const { fase } = e;
  switch (fase.tipo) {
    case 'sorteo':
      if (fase.elegido === null) return false;
      e.turno = fase.elegido;
      e.fase = { tipo: 'tirar' };
      return true;
    case 'pregunta':
      if (fase.elegida === null) return false;
      // En contenido.ts la primera opción siempre es la correcta.
      e.fase = fase.elegida === 0
        ? { tipo: 'repartir', sorbos: fase.apuesta, luego: 'siguiente' }
        : beber(e, [{ para: actual.id, sorbos: fase.apuesta }]);
      return true;
    case 'ruleta':
      if (fase.resultado === null) return false;
      aplicarRuleta(e, actual, RULETA[fase.resultado]!.efecto);
      return true;
    case 'regalo':
      pasarA(e, fase.antesDeTirar ? 'tirar' : 'siguiente');
      return true;
    case 'beber':
      for (const t of fase.tragos) {
        anotar(e.jugadores[t.para]!, t.sorbos);
        if (t.de !== null) e.jugadores[t.de]!.repartidos += t.sorbos;
      }
      pasarA(e, fase.luego);
      return true;
    default:
      return false;
  }
}
