import {
  Color, DirectionalLight, Fog, Group, HemisphereLight, InstancedMesh, Material, MathUtils, Mesh, MeshBasicMaterial, NeutralToneMapping,
  Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Scene, Sprite, SpriteMaterial, Texture, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CIUDAD, META } from '../reglas.ts';
import type { Vista } from '../vista.ts';
import { crearArbol } from './arbol.ts';
import { crearDado } from './dado.ts';
import { animoActual, CAIDA, crearAro, crearFicha, crearFichaDeEnsayo, crearTrineo, vivir, type FichaEscena } from './fichas.ts';
import { COLOR_HORIZONTE, crearMundo } from './mundo.ts';
import { anguloDe, CIMA, lugarEnParada, PARADAS, RUTA } from './ruta.ts';
import { cargarLetras, texturaBrillo } from './texturas.ts';

const FOV = 38;
/** Debe coincidir con el cambio a dos columnas de estilos.css. */
const DOS_COLUMNAS = '(min-width: 56rem)';
const DURACION_DADO = 1.35;
/** Segundos que se queda quieto para que se lea. */
const LECTURA_DADO = 0.9;
const DURACION_SALTO = 0.4;
const DURACION_TRINEO = 2.6;
/** Segundos que la cámara se queda con cada ficha que reacciona. */
const VISITA = 2.8;
/** Si reaccionan más, recorre solo las primeras: verlas todas juntas las deja diminutas. */
const MAX_VISITAS = 3;
const SORBOS_TOPE = 30;
const DURACION_HUMO = 1.9;

const enLaCima = (vista: Vista | null) => vista?.modo === 'estrella' || vista?.modo === 'final';

interface Animacion { espera: number; tiempo: number; duracion: number; paso: (t: number) => void; fin?: () => void; dueño?: object }

export type Escena = Awaited<ReturnType<typeof crearEscena>>;

export async function crearEscena(contenedor: HTMLElement, onPerdida: () => void) {
  const reducido = matchMedia('(prefers-reduced-motion: reduce)');
  await cargarLetras();

  const render = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const lienzo = render.domElement;
  render.toneMapping = NeutralToneMapping;
  render.toneMappingExposure = 1;
  render.shadowMap.enabled = true;
  render.shadowMap.type = PCFShadowMap;
  render.shadowMap.autoUpdate = false;

  const escena = new Scene();
  const niebla = new Fog(COLOR_HORIZONTE, 30, 90);
  escena.fog = niebla;
  const pmrem = new PMREMGenerator(render);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.2;
  pmrem.dispose();

  const camara = new PerspectiveCamera(FOV, 1, 0.5, 240);
  const luna = new DirectionalLight('#fff0dc', 1.55);
  luna.shadow.mapSize.set(2048, 2048);
  Object.assign(luna.shadow.camera, { left: -14, right: 14, top: 14, bottom: -11, near: 1, far: 50 });
  luna.shadow.normalBias = 0.04;
  luna.shadow.radius = 5;
  const calor = new PointLight('#ffb25a', 34, 16, 1.5);
  calor.position.set(0, 1.4, 6.4);
  const luzEstrella = new PointLight('#ffb52e', 34, 13, 1.7);
  luzEstrella.position.set(0, CIMA + 1.6, 1.4);

  const brillo = texturaBrillo();
  const mundo = crearMundo(brillo);
  const arbol = crearArbol();
  const dado = crearDado();
  const trineo = crearTrineo();
  const aro = crearAro();
  aro.visible = false;
  camara.add(dado.grupo);
  escena.add(new HemisphereLight('#cfd0ff', '#ff86b8', 0.95), luna, calor, luzEstrella, mundo.grupo, arbol.grupo, aro, camara);

  const CONFETI = 170;
  const confeti = new InstancedMesh(new PlaneGeometry(0.17, 0.26), new MeshBasicMaterial({ side: 2 }), CONFETI);
  confeti.visible = false;
  confeti.frustumCulled = false;
  for (let i = 0; i < CONFETI; i++) confeti.setColorAt(i, new Color(['#ffc21a', '#ff2e5f', '#2ec4ff', '#22d160', '#c13dff'][i % 5]));
  escena.add(confeti);

  // Humo de la bomba: solo explota una ficha a la vez.
  const humo = Array.from({ length: 9 }, () => {
    const nube = new Sprite(new SpriteMaterial({ map: brillo, color: '#3a2d4a', transparent: true, depthWrite: false }));
    nube.visible = false;
    escena.add(nube);
    return nube;
  });

  let vista: Vista | null = null;
  let pausada = reducido.matches;
  let animaciones: Animacion[] = [];
  const fichas = new Map<number, FichaEscena>();

  /** Con movimiento reducido no hay trayecto: se aplica directamente el estado final. */
  function animar(duracion: number, paso: (t: number) => void, fin?: () => void, espera = 0, dueño?: object) {
    if (reducido.matches) {
      paso(1);
      fin?.();
      return;
    }
    animaciones.push({ espera, tiempo: 0, duracion, paso, fin, dueño });
  }

  function cancelar(dueño: object) {
    animaciones = animaciones.filter((a) => a.dueño !== dueño);
  }

  // ---- Fichas ----

  function destinos({ jugadores, posiciones, turno }: Vista) {
    return jugadores.map((j, i) => {
      const posicion = posiciones[i]!;
      const juntos = jugadores.map((_, k) => k).filter((k) => posiciones[k] === posicion);
      // Quien tiene el turno cambia de lugar con quien esté al frente, para que nadie lo tape.
      const activo = juntos.findIndex((k) => jugadores[k]!.id === turno);
      if (activo > 0) [juntos[0], juntos[activo]] = [juntos[activo]!, juntos[0]!];
      return { id: j.id, posicion, ...lugarEnParada(posicion, juntos.indexOf(i), juntos.length) };
    });
  }

  function mirarAfuera(ficha: FichaEscena) {
    if (ficha.posicion !== META) ficha.grupo.rotation.y = anguloDe(ficha.grupo.position);
  }

  /** Interrumpe lo que estuviera haciendo la ficha y la baja del trineo. */
  function detener(ficha: FichaEscena) {
    cancelar(ficha);
    ficha.enVuelo = false;
    ficha.enTrineo = false;
    ficha.grupo.remove(trineo);
  }

  /** De la estrella a la plaza: toda la espiral en trineo. */
  function bajarEnTrineo(ficha: FichaEscena, punto: Vector3, escala: number) {
    detener(ficha);
    const { grupo, figura } = ficha;
    const desde = grupo.position.clone();
    const inicio = RUTA.getPointAt(1);
    ficha.enVuelo = ficha.enTrineo = true;
    figura.rotation.y = 0;
    figura.scale.setScalar(1);
    grupo.add(trineo);
    animar(DURACION_TRINEO, (t) => {
      const caida = Math.min(t / 0.14, 1);
      const s = Math.max(0, (t - 0.14) / 0.86);
      const u = 1 - s * s * (3 - 2 * s);
      grupo.position.lerpVectors(desde, inicio, caida);
      if (s > 0) grupo.position.copy(RUTA.getPointAt(u));
      grupo.position.y += 0.26 * caida;
      grupo.rotation.y = anguloDe(RUTA.getTangentAt(u).negate());
    }, () => {
      detener(ficha);
      grupo.position.copy(punto);
      grupo.scale.setScalar(escala);
      mirarAfuera(ficha);
      // El turno pudo cambiar en el camino y, con él, el lugar de cada quien en la casilla.
      acomodarFichas(vista!, false);
      animar(0.7, (t) => arbol.destello(CIUDAD, t));
    }, 0, ficha);
  }

  function saltar(ficha: FichaEscena, punto: Vector3, escala: number, lejos: boolean) {
    const desde = ficha.grupo.position.clone();
    const escalaInicial = ficha.grupo.scale.x;
    const [r0, r1] = [Math.hypot(desde.x, desde.z), Math.hypot(punto.x, punto.z)];
    const a0 = anguloDe(desde);
    const a1 = r1 < 0.01 ? a0 : a0 + MathUtils.euclideanModulo(anguloDe(punto) - a0 + Math.PI, Math.PI * 2) - Math.PI;
    // Los vuelos largos rodean el árbol por fuera en vez de atravesarlo.
    const alto = lejos ? 3.2 : 0.85;
    const rodeo = lejos ? 2.6 : 0.12;
    const destino = ficha.posicion;
    // Si el equipo va lento, el salto anterior puede seguir en curso: manda el nuevo.
    detener(ficha);
    ficha.enVuelo = true;
    animar(lejos ? 1.15 : DURACION_SALTO, (t) => {
      const s = lejos ? t * t * (3 - 2 * t) : t;
      const arco = 4 * t * (1 - t);
      const angulo = MathUtils.lerp(a0, a1, s);
      const radio = MathUtils.lerp(r0, r1, s) + rodeo * arco;
      ficha.grupo.position.set(Math.sin(angulo) * radio, MathUtils.lerp(desde.y, punto.y, s) + alto * arco, Math.cos(angulo) * radio);
      ficha.grupo.scale.setScalar(MathUtils.lerp(escalaInicial, escala, s));
      // Se estira al subir y se aplasta al caer.
      const estirar = 1 + 0.22 * Math.sin(t * Math.PI) - 0.24 * Math.max(0, (t - 0.86) / 0.14);
      ficha.figura.scale.set(1 / Math.sqrt(estirar), estirar, 1 / Math.sqrt(estirar));
      ficha.figura.rotation.y = lejos ? t * Math.PI * 4 : 0;
      mirarAfuera(ficha);
    }, () => {
      ficha.enVuelo = false;
      ficha.figura.rotation.y = 0;
      acomodarFichas(vista!, false);
      animar(0.22, (t) => {
        const estirar = 1 - 0.24 * (1 - t) * Math.cos(t * 5);
        ficha.figura.scale.set(1 / Math.sqrt(estirar), estirar, 1 / Math.sqrt(estirar));
      });
      animar(0.7, (t) => arbol.destello(destino, t));
    }, 0, ficha);
  }

  function acomodarFichas(nueva: Vista, primera: boolean) {
    const vivos = new Set(nueva.jugadores.map((j) => j.id));
    for (const [id, ficha] of fichas) {
      const jugador = nueva.jugadores.find((j) => j.id === id);
      if (!vivos.has(id) || jugador?.siglas !== ficha.siglas || jugador.personaje !== ficha.personaje) {
        escena.remove(ficha.grupo);
        detener(ficha);
        ficha.liberar();
        fichas.delete(id);
      }
    }
    for (const { id, posicion, punto, escala } of destinos(nueva)) {
      let ficha = fichas.get(id);
      if (!ficha) {
        const { personaje, siglas } = nueva.jugadores.find((j) => j.id === id)!;
        const creada = crearFicha(personaje, siglas);
        ficha = creada;
        fichas.set(id, creada);
        creada.posicion = posicion;
        creada.grupo.position.copy(punto);
        creada.grupo.scale.setScalar(escala);
        mirarAfuera(creada);
        escena.add(creada.grupo);
        // Aparece de un brinco, con un pequeño rebote.
        if (!primera) animar(0.45, (t) => creada.figura.scale.setScalar(1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2));
        continue;
      }
      const lejos = Math.abs(posicion - ficha.posicion) > 1;
      const cambia = posicion !== ficha.posicion;
      const baja = ficha.posicion === META && posicion === CIUDAD;
      ficha.posicion = posicion;
      if (baja) {
        bajarEnTrineo(ficha, punto, escala);
      } else if (cambia) {
        saltar(ficha, punto, escala, lejos);
      } else if (!ficha.enVuelo && (ficha.grupo.position.distanceToSquared(punto) > 1e-4 || ficha.grupo.scale.x !== escala)) {
        // Alguien llegó o se fue: hace lugar.
        const { grupo } = ficha;
        const desde = grupo.position.clone();
        const escalaInicial = grupo.scale.x;
        cancelar(ficha);
        animar(0.3, (t) => {
          grupo.position.lerpVectors(desde, punto, t);
          grupo.scale.setScalar(MathUtils.lerp(escalaInicial, escala, t));
        }, undefined, 0, ficha);
      }
    }
  }

  // ---- Reacciones ----

  /** Las fichas que la cámara recorre, en orden; se queda con la última. */
  let visitas: FichaEscena[] = [];
  let relojVisitas = 0;
  let roboActuado: string | null = null;

  function reaccionar({ jugadores, animos, robo, turno, modo }: Vista) {
    const otroRobo = robo !== null && robo !== roboActuado;
    roboActuado = robo;
    const nuevas = new Set<FichaEscena>();
    jugadores.forEach((j, i) => {
      const ficha = fichas.get(j.id)!;
      const animo = animos[i] ?? null;
      ficha.ebriedad = Math.min(j.sorbos / SORBOS_TOPE, 1);
      if (modo === 'portada') ficha.hollin = ficha.mareo = 0;
      if (animo === ficha.animo && !(animo && otroRobo)) {
        ficha.cayendo = false;
      } else if (!animo && modo !== 'portada' && ficha.animo === 'explota' && ficha.relojAnimo >= 0 && ficha.relojAnimo < CAIDA) {
        ficha.cayendo = true;
      } else {
        if (animo) nuevas.add(ficha);
        ficha.animo = animo;
        ficha.relojAnimo = 0;
        ficha.cayendo = false;
      }
    });
    // Un escudo o un espejo pueden sacar a alguien a mitad del recorrido.
    visitas = visitas.filter((f) => f.animo && !f.cayendo && !nuevas.has(f));
    if (!nuevas.size) return;
    const actuan = [...fichas].filter(([, f]) => nuevas.has(f));
    // Primero la bomba o a quien robaron; después quien tiene el turno y los demás.
    const orden = ([id, { animo }]: [number, FichaEscena]) => (animo === 'explota' || animo === 'robado' ? 0 : id === turno ? 1 : 2);
    const enOrden = actuan.sort((a, b) => orden(a) - orden(b)).map(([, f]) => f);
    const explotada = enOrden.find((f) => f.animo === 'explota');
    const enCurso = visitas.length;
    if (explotada) visitas = [explotada];
    else visitas = [...visitas, ...enOrden].slice(0, MAX_VISITAS);
    if (!enCurso || explotada) relojVisitas = 0;
    for (const ficha of enOrden) {
      const lugar = Math.max(visitas.indexOf(ficha), 0);
      const cerca = modo !== 'seguir' || (lugar === 0 && ficha === fichas.get(turno!));
      // La cámara tarda un momento en llegar.
      ficha.relojAnimo = cerca ? 0 : Math.min(0, relojVisitas - lugar * VISITA - 0.6);
    }
    if (explotada) soltarHumo(explotada);
  }

  function soltarHumo(ficha: FichaEscena) {
    cancelar(humo);
    if (pausada || reducido.matches || ficha.relojAnimo >= DURACION_HUMO) return;
    const { position: centro, scale: { x: escala } } = ficha.grupo;
    animar(DURACION_HUMO, (t) => {
      humo.forEach((nube, i) => {
        const angulo = i * 2.4;
        const lejos = (0.25 + 0.75 * Math.sqrt(t)) * (0.6 + (i % 3) * 0.3) * escala;
        nube.visible = true;
        nube.position.set(centro.x + Math.sin(angulo) * lejos, centro.y + (0.4 + t * (0.9 + (i % 4) * 0.35)) * escala, centro.z + Math.cos(angulo) * lejos);
        nube.scale.setScalar((0.9 + 1.9 * t) * escala);
        nube.material.opacity = 0.95 * (1 - t) ** 1.4;
      });
    }, () => { for (const nube of humo) nube.visible = false; }, -Math.min(ficha.relojAnimo, 0), humo);
    // Al reanudar tras una pausa, sigue por donde va la explosión.
    animaciones.at(-1)!.tiempo = Math.max(ficha.relojAnimo, 0);
  }

  /** A quién miran la cámara y las demás fichas. */
  function seguida(): FichaEscena | undefined {
    const visita = visitas[Math.min(Math.floor(relojVisitas / VISITA), visitas.length - 1)];
    if (visita && !pausada && !reducido.matches && vista?.modo === 'seguir') return visita;
    return vista?.turno == null ? undefined : fichas.get(vista.turno);
  }

  /** Cuánto debe girar la ficha para mirar a la otra, sin torcerse demasiado. */
  function giroHacia(ficha: FichaEscena, otra: FichaEscena | undefined): number {
    if (!otra || otra === ficha || ficha.enTrineo) return 0;
    const angulo = anguloDe(otra.grupo.position.clone().sub(ficha.grupo.position)) - ficha.grupo.rotation.y;
    return MathUtils.clamp(MathUtils.euclideanModulo(angulo + Math.PI, Math.PI * 2) - Math.PI, -0.65, 0.65);
  }

  function lanzarConfeti() {
    if (pausada) return;
    cancelar(confeti);
    const semillas = Array.from({ length: CONFETI }, () => [Math.random() * 6.28, 0.5 + Math.random() * 5.5, Math.random() * 7, 1.6 + Math.random() * 1.6, Math.random() * 6]);
    const molde = new Object3D();
    confeti.visible = true;
    animar(8, (t) => {
      semillas.forEach(([angulo, radio, alto, caida, fase], i) => {
        const s = t * 8;
        molde.position.set(Math.sin(angulo! + s * 0.12) * radio!, CIMA + 5 + alto! - caida! * s, Math.cos(angulo! + s * 0.12) * radio!);
        molde.rotation.set(s * 2 + fase!, s * 1.3 + fase!, fase!);
        molde.updateMatrix();
        confeti.setMatrixAt(i, molde.matrix);
      });
      confeti.instanceMatrix.needsUpdate = true;
    }, () => { confeti.visible = false; }, 0, confeti);
  }

  // ---- Cámara ----

  /** En la portada la cámara se mece sin perder de vista la salida, donde aparecen las fichas. */
  const LADO_SALIDA = anguloDe(PARADAS[0]!) + 0.35;
  const mira = new Vector3(0, 5, 0);
  const orbita = { angulo: 0, elevacion: 0.2, distancia: 24 };
  const libre = { ancho: 1, alto: 1, centro: 1, pantalla: 1 };
  let paseo = 0;
  let giroManual = 0;
  let camaraColocada = false;

  /** Distancia a la que un rectángulo de ese tamaño cabe en la zona que los paneles dejan libre. */
  const distanciaPara = (ancho: number, alto: number) =>
    (Math.max(alto / libre.alto, ancho / libre.ancho) * libre.pantalla) / (2 * Math.tan(MathUtils.degToRad(FOV / 2)));

  function moverCamara(dt: number): boolean {
    if (!vista) return false;
    const { modo } = vista;
    const activa = seguida();
    let distancia: number;
    let elevacion: number;
    let angulo: number;
    const objetivo = new Vector3();

    const enCiudad = activa !== undefined && activa.posicion < CIUDAD;
    const conTrineo = [...fichas.values()].some((f) => f.enTrineo);

    if (conTrineo && modo !== 'final') {
      // Se ve la bajada completa antes de pasar al turno siguiente.
      objetivo.set(0, 5.35, 0);
      giroManual = 0;
      angulo = orbita.angulo;
      elevacion = 0.24;
      distancia = distanciaPara(11.6, 15.4);
    } else if (enLaCima(vista)) {
      objetivo.set(0, CIMA + 1.1, 0);
      angulo = paseo;
      elevacion = 0.06;
      distancia = distanciaPara(7.5, 8.6);
    } else if (modo === 'seguir' && activa) {
      const p = activa.grupo.position;
      angulo = anguloDe(p) + 0.22;
      if (enCiudad) {
        // Más alta: las casas de afuera quedan debajo de la mirada.
        objetivo.set(p.x * 0.94, 0.9, p.z * 0.94);
        elevacion = 0.7;
        distancia = distanciaPara(8.4, 7.4);
      } else {
        objetivo.set(p.x * 0.82, p.y + 0.75, p.z * 0.82);
        elevacion = 0.36;
        distancia = distanciaPara(6.4, 5.4);
      }
    } else if (activa && !enCiudad) {
      objetivo.set(0, 5.35, 0);
      angulo = anguloDe(activa.grupo.position);
      elevacion = 0.2;
      distancia = distanciaPara(11.6, 15.4);
    } else {
      // Ciudad y árbol enteros.
      const p = activa?.grupo.position ?? PARADAS[0]!;
      objetivo.set(p.x * 0.35, 3.9, p.z * 0.35);
      angulo = activa ? anguloDe(p) : LADO_SALIDA + 0.6 * Math.sin(paseo);
      elevacion = 0.48;
      distancia = distanciaPara(17.5, 19.5);
    }
    angulo += giroManual;

    const k = camaraColocada && !reducido.matches ? 1 - Math.exp(-(modo === 'seguir' ? 3.4 : 2) * dt) : 1;
    camaraColocada = true;
    const falta = MathUtils.euclideanModulo(angulo - orbita.angulo + Math.PI, Math.PI * 2) - Math.PI;
    const antes = camara.position.clone();
    mira.lerp(objetivo, k);
    orbita.angulo += falta * k;
    orbita.elevacion += (elevacion - orbita.elevacion) * k;
    orbita.distancia += (distancia - orbita.distancia) * k;
    const plano = Math.cos(orbita.elevacion) * orbita.distancia;
    camara.position.set(
      mira.x + Math.sin(orbita.angulo) * plano,
      mira.y + Math.sin(orbita.elevacion) * orbita.distancia,
      mira.z + Math.cos(orbita.angulo) * plano,
    );
    camara.lookAt(mira);
    // La luna acompaña a la cámara: así ningún lado del árbol queda a oscuras.
    const giroLuna = orbita.angulo + 0.65;
    luna.position.set(Math.sin(giroLuna) * 14, 16, Math.cos(giroLuna) * 14);
    // En la cima, quien gana mira siempre al público.
    if (enLaCima(vista) && activa?.posicion === META) activa.grupo.rotation.y = orbita.angulo;
    niebla.near = orbita.distancia + 18;
    niebla.far = orbita.distancia + 95;
    return antes.distanceToSquared(camara.position) > 1e-7;
  }

  // ---- Calidad: baja sola si el dispositivo no alcanza ----

  let calidad = matchMedia('(pointer: coarse)').matches ? 1 : 2;
  let muestras = 0;
  let acumulado = 0;

  function medidas() {
    const { clientWidth: w, clientHeight: h } = contenedor;
    if (!w || !h) return;
    render.setPixelRatio(Math.min(devicePixelRatio, [0.8, 1.35, 2][calidad]!));
    render.setSize(w, h);
    camara.aspect = w / h;
    libre.pantalla = h;
    if (matchMedia(DOS_COLUMNAS).matches) {
      libre.ancho = w * 0.52;
      libre.alto = h;
      libre.centro = h / 2;
    } else {
      libre.ancho = w;
      // Entre los botones de arriba y la etiqueta.
      libre.alto = h * 0.35;
      libre.centro = h * 0.245;
    }
    // Desplaza el encuadre para que la acción quede centrada en la zona libre.
    camara.setViewOffset(w, h, (w - libre.ancho) / 2, h / 2 - libre.centro, w, h);
    dado.alejar(distanciaPara(4.2, 4.2));
    mundo.uniformesNieve.alto.value = h * render.getPixelRatio();
    pintarPendiente = true;
  }

  function aplicarCalidad() {
    luna.castShadow = calidad > 0;
    lienzo.dataset.calidad = String(calidad);
    medidas();
  }

  function vigilarCalidad(segundos: number) {
    // Los cuadros larguísimos son pestañas en segundo plano, no lentitud.
    if (calidad === 0 || segundos > 0.4) return;
    acumulado += segundos;
    muestras += 1;
    if (muestras < 50) return;
    if (acumulado / muestras > 1 / 34) {
      calidad -= 1;
      aplicarCalidad();
    }
    muestras = 0;
    acumulado = 0;
  }

  // ---- Bucle ----

  let pintarPendiente = true;
  let cuadro = 0;
  let previo = 0;
  let tiempo = 0;
  let sombraAlDia = false;

  function ciclo(ahora: number) {
    cuadro = requestAnimationFrame(ciclo);
    const segundos = (ahora - previo) / 1000;
    previo = ahora;
    const dt = Math.min(segundos, 0.05);

    const enCurso = animaciones;
    animaciones = [];
    for (const a of enCurso) {
      if (a.espera > 0) {
        a.espera -= dt;
        animaciones.push(a);
        continue;
      }
      a.tiempo += dt;
      const t = Math.min(a.tiempo / a.duracion, 1);
      a.paso(t);
      if (t < 1) animaciones.push(a);
      else a.fin?.();
    }

    if (!pausada) {
      tiempo += dt;
      relojVisitas += dt;
      if (vista?.modo === 'portada' || enLaCima(vista)) paseo += dt * 0.12;
    }
    const camaraMovida = moverCamara(dt);
    // En pausa y sin nada en movimiento no se vuelve a pintar: ahorra batería.
    if (pausada && !camaraMovida && enCurso.length === 0 && !pintarPendiente) return;
    pintarPendiente = false;

    const activa = vista?.turno == null ? undefined : fichas.get(vista.turno);
    aro.visible = activa !== undefined && !activa.enVuelo && !enLaCima(vista);
    if (activa) {
      aro.position.copy(activa.grupo.position);
      aro.position.y += 0.05;
      aro.scale.setScalar(activa.grupo.scale.x * (1 + 0.06 * Math.sin(tiempo * 3)));
    }
    // Quien tiene el turno repite su gesto; los demás miran a quien esté jugando o reaccionando.
    const centroAtencion = seguida();
    for (const ficha of fichas.values()) {
      ficha.reloj = ficha === activa && !ficha.enVuelo && !pausada && !animoActual(ficha) ? ficha.reloj + dt : 0;
      ficha.gesto(ficha.reloj);
      vivir(ficha, dt, tiempo, giroHacia(ficha, centroAtencion), pausada || reducido.matches);
    }
    mundo.uniformesNieve.tiempo.value = tiempo;
    arbol.actualizar(dt, tiempo, vista?.grinch ?? false, enLaCima(vista), reducido.matches || pausada);
    // Las sombras se rehacen un cuadro sí y otro no: un sesentavo de atraso no se ve. En pausa no hay cuadro siguiente.
    sombraAlDia = pausada || !sombraAlDia;
    render.shadowMap.needsUpdate = sombraAlDia;
    render.render(escena, camara);
    if (!document.hidden) vigilarCalidad(segundos);
  }

  // ---- Arrastrar para rodear el árbol ----

  let arrastre: { id: number; x: number } | null = null;
  function alBajar(e: PointerEvent) {
    arrastre = { id: e.pointerId, x: e.clientX };
    lienzo.setPointerCapture(e.pointerId);
  }
  function alMover(e: PointerEvent) {
    if (arrastre?.id !== e.pointerId) return;
    giroManual -= ((e.clientX - arrastre.x) / lienzo.clientWidth) * 5;
    arrastre.x = e.clientX;
  }
  function alSoltar() {
    arrastre = null;
  }
  lienzo.addEventListener('pointerdown', alBajar);
  lienzo.addEventListener('pointermove', alMover);
  lienzo.addEventListener('pointerup', alSoltar);
  lienzo.addEventListener('pointercancel', alSoltar);
  lienzo.addEventListener('webglcontextlost', onPerdida);
  const observador = new ResizeObserver(medidas);
  observador.observe(contenedor);
  aplicarCalidad();

  // Los sombreadores se preparan antes de mostrar nada: a media partida congelarían la pantalla.
  const fichaDeEnsayo = crearFichaDeEnsayo();
  const ensayo = new Group();
  ensayo.add(trineo, fichaDeEnsayo.grupo);
  await Promise.race([
    Promise.all([render.compileAsync(escena, camara), render.compileAsync(ensayo, camara, escena)]),
    // Si se pierde el contexto, three se queda esperando para siempre; y si el equipo tarda demasiado, mejor mostrar ya.
    new Promise<void>((seguir) => {
      lienzo.addEventListener('webglcontextlost', () => seguir(), { once: true });
      setTimeout(seguir, 4000);
    }),
  ]);
  contenedor.append(lienzo);

  return {
    mostrar(nueva: Vista) {
      const anterior = vista;
      vista = nueva;
      if (anterior && (anterior.modo !== nueva.modo || anterior.turno !== nueva.turno)) giroManual = 0;
      if (nueva.modo === 'portada' && anterior?.modo !== 'portada') paseo = 0;
      if (enLaCima(nueva) && !enLaCima(anterior)) paseo = orbita.angulo;
      acomodarFichas(nueva, anterior === null);
      reaccionar(nueva);
      if (nueva.girando && !anterior?.girando) {
        const valor = nueva.dado!;
        animar(DURACION_DADO, (t) => dado.rodar(valor, t), () => {
          // Sin movimiento no se encoge: se queda grande hasta que la ficha llega.
          if (!reducido.matches) animar(0.45, dado.apartar, undefined, LECTURA_DADO, dado);
        }, 0, dado);
      } else if (nueva.dado === null && anterior?.dado != null) {
        // Tras un rato en segundo plano, el dado puede seguir rodando en la cola.
        cancelar(dado);
        dado.ocultar();
      }
      if (enLaCima(nueva) && anterior && anterior.modo !== nueva.modo) lanzarConfeti();
      pintarPendiente = true;
      if (!cuadro) {
        previo = performance.now();
        cuadro = requestAnimationFrame(ciclo);
      }
    },
    pausar(valor: boolean) {
      const reanuda = pausada && !valor;
      pausada = valor;
      const explotada = reanuda ? [...fichas.values()].find((f) => f.animo === 'explota') : undefined;
      if (explotada) soltarHumo(explotada);
      if (valor) {
        cancelar(confeti);
        confeti.visible = false;
        cancelar(humo);
        for (const nube of humo) nube.visible = false;
      }
      pintarPendiente = true;
    },
    /** Gira el árbol un sexto de vuelta: la alternativa a arrastrarlo. */
    girar() {
      giroManual += Math.PI / 3;
      pintarPendiente = true;
    },
    destruir() {
      cancelAnimationFrame(cuadro);
      observador.disconnect();
      lienzo.removeEventListener('webglcontextlost', onPerdida);
      escena.traverse((o) => {
        if (!('material' in o)) return;
        if (o instanceof Mesh) o.geometry.dispose();
        for (const m of [o.material].flat() as Material[]) {
          const { map } = m as SpriteMaterial;
          if (map instanceof Texture) map.dispose();
          m.dispose();
        }
      });
      fichaDeEnsayo.liberar();
      escena.environment?.dispose();
      render.dispose();
      render.forceContextLoss();
      lienzo.remove();
    },
  };
}
