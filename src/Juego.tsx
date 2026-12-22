import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Panel } from './Panel.tsx';
import { Dado, Dialogo, estrellas, Ficha, IconoCasilla, sinMovimiento, sorbos, TIPOS_CASILLA, Titulo } from './piezas.tsx';
import {
  CARTAS, CIUDAD, DURACION, esUltimaSubida, META, SORBOS_ESTRELLA, SORBOS_FINAL,
  type Accion, type Estado, type TipoCasilla,
} from './reglas.ts';
import type { Vista } from './vista.ts';

interface Props {
  estado: Estado;
  plano: boolean;
  mostrar: (vista: Vista) => void;
  enviar: (accion: Accion) => void;
  onRevancha: () => void;
  onSalir: () => void;
}

const ESPERA_DOBLE_TOQUE = 350;
/** Cada cuántos segundos avanza el reloj. */
const TIC = 5;

/** Milisegundos que rueda el dado y que dura cada salto; en 3D van al paso de la escena. */
const TIEMPOS_2D = { rodar: 900, saltar: 260 };
const TIEMPOS_3D = { rodar: 1350, saltar: 430 };
/** Milisegundos para leer el número antes de que la ficha se mueva; sin animaciones hace falta más. */
const LECTURA = 750;
const LECTURA_SIN_MOVIMIENTO = 1400;

/** Evita que la pantalla se apague mientras se juega. */
function usePantallaEncendida() {
  useEffect(() => {
    let bloqueo: WakeLockSentinel | undefined;
    let activo = true;
    async function pedir() {
      if (document.visibilityState !== 'visible') return;
      try {
        bloqueo = await navigator.wakeLock?.request('screen');
        if (!activo) void bloqueo?.release();
      } catch {
        // El navegador puede negarlo (batería baja); el juego funciona igual.
      }
    }
    void pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      activo = false;
      document.removeEventListener('visibilitychange', pedir);
      void bloqueo?.release();
    };
  }, []);
}

/** Primero rueda el dado y luego las fichas avanzan casilla por casilla hasta su posición real. */
function useAvance({ jugadores, turnos, dado }: Estado, plano: boolean) {
  const { rodar, saltar } = plano ? TIEMPOS_2D : TIEMPOS_3D;
  const [visibles, setVisibles] = useState(() => jugadores.map((j) => j.posicion));
  const tirada = dado === null ? null : turnos;
  const [tiradaVista, setTiradaVista] = useState(tirada);
  const girando = tirada !== null && tirada !== tiradaVista;
  const [tiradaParada, setTiradaParada] = useState(tirada);
  const moviendo = jugadores.some((j, i) => j.posicion !== visibles[i]);
  // El último salto todavía está en el aire cuando la posición ya es la final.
  const [enElAire, setEnElAire] = useState(false);

  useEffect(() => {
    if (!girando) return;
    const directo = sinMovimiento();
    const parada = directo ? 0 : rodar;
    const relojes = [
      setTimeout(() => setTiradaParada(tirada), parada),
      setTimeout(() => setTiradaVista(tirada), parada + (directo ? LECTURA_SIN_MOVIMIENTO : LECTURA)),
    ];
    return () => relojes.forEach(clearTimeout);
  }, [girando, tirada, rodar]);

  useEffect(() => {
    if (girando || !moviendo) return;
    const destinos = jugadores.map((j) => j.posicion);
    const directo = sinMovimiento();
    const reloj = setTimeout(
      () => {
        setVisibles(visibles.map((v, i) => {
          const destino = destinos[i]!;
          return directo || Math.abs(destino - v) > 6 ? destino : v + Math.sign(destino - v);
        }));
        setEnElAire(!directo);
      },
      directo ? 0 : saltar,
    );
    return () => clearTimeout(reloj);
  }, [girando, moviendo, visibles, jugadores, saltar]);

  useEffect(() => {
    if (moviendo || !enElAire) return;
    const reloj = setTimeout(() => setEnElAire(false), saltar);
    return () => clearTimeout(reloj);
  }, [moviendo, enElAire, saltar]);

  return { visibles, girando, rodando: tirada !== tiradaParada, moviendo: moviendo || enElAire };
}

export function Juego({ estado, plano, mostrar, enviar, onRevancha, onSalir }: Props) {
  usePantallaEncendida();
  const { visibles, girando, rodando, moviendo } = useAvance(estado, plano);
  const [dialogo, setDialogo] = useState<'ayuda' | 'salir' | 'regla' | null>(null);
  const [aviso, setAviso] = useState('');
  const { jugadores, turno, turnos, fase, regla, dado } = estado;
  const actual = jugadores[turno]!;
  const avanzando = dado !== null && (girando || moviendo);
  const cerrar = () => setDialogo(null);

  useEffect(() => setAviso(''), [turnos]);

  const terminada = fase.tipo === 'final';
  const ultimaSubida = esUltimaSubida(estado) && !terminada;
  const minutos = Math.ceil((DURACION - estado.segundos) / 60);
  useEffect(() => {
    if (terminada) return;
    const reloj = setInterval(() => {
      // Con la página oculta no corre; así una pestaña olvidada tampoco pisa la partida guardada de otra.
      if (!document.hidden) enviar({ tipo: 'reloj', segundos: TIC });
    }, TIC * 1000);
    return () => clearInterval(reloj);
  }, [terminada, enviar]);

  // La estrella recién ganada no se anota hasta que la ficha llega: si no, delataría el dado.
  const ganadas = jugadores.map((j) => j.estrellas - (avanzando && j.id === turno && j.posicion === META ? 1 : 0));
  const protagonista = terminada ? estado.ganador! : turno;
  // Al final, quien ganó sube a la estrella aunque la partida la haya cerrado otra persona.
  const posiciones = useMemo(
    () => (terminada ? visibles.map((v, i) => (i === protagonista ? META : v === META ? CIUDAD : v)) : visibles),
    [terminada, visibles, protagonista],
  );
  const modo = terminada
    ? 'final'
    : visibles[turno] === META && !avanzando ? 'estrella' : fase.tipo === 'tirar' ? 'turno' : 'seguir';
  const dadoVisible = avanzando ? dado : null;
  const grinch = regla !== null;
  useEffect(() => {
    mostrar({ jugadores, posiciones, turno: protagonista, modo, dado: dadoVisible, girando, grinch });
  }, [mostrar, jugadores, posiciones, protagonista, modo, dadoVisible, girando, grinch]);

  // Un doble toque no debe pulsar también el botón de la pantalla siguiente.
  const ultimoCambio = useRef(0);
  useLayoutEffect(() => { ultimoCambio.current = performance.now(); }, [fase]);
  function ignorarDobleToque(evento: MouseEvent) {
    if (performance.now() - ultimoCambio.current < ESPERA_DOBLE_TOQUE) evento.stopPropagation();
  }

  return (
    <main className="mesa">
      <div className="columna">
        <header className="barra">
          <div className="barra-titulo">
            <h1>Hasta la estrella</h1>
            {!terminada && (
              <p className={ultimaSubida ? 'reloj reloj-ultima' : 'reloj'}>
                <span role="status">{ultimaSubida && '¡Última subida!'}</span>
                {!ultimaSubida && (minutos === 1 ? 'Queda 1 min' : `Quedan ${minutos} min`)}
              </p>
            )}
          </div>
          <button type="button" onClick={() => setDialogo('ayuda')}>Cómo se juega</button>
          <button type="button" onClick={() => setDialogo('salir')}>Terminar</button>
        </header>

        {ultimaSubida && fase.tipo === 'tirar' && (
          <p className="ultima-subida"><strong>¡Última subida!</strong> Quien llegue a la estrella cierra la partida.</p>
        )}

        {regla && !terminada && (
          <section className="regla" aria-label="Regla vigente">
            <p><strong>Regla de {jugadores[regla.autor]!.nombre}:</strong> {regla.texto}</p>
            <button type="button" onClick={() => setDialogo('regla')}>¡La rompió!</button>
          </section>
        )}

        <div className="colgante" key={`${turnos}-${avanzando ? 'dado' : fase.tipo}`} onClickCapture={ignorarDobleToque}>
          <section className="etiqueta">
          {avanzando ? (
            <div className="tirada">
              {plano && <Dado valor={dado} girando={rodando} />}
              {rodando
                ? <Titulo key="rueda">{actual.nombre} tira el dado</Titulo>
                : <Titulo key="saca">{actual.nombre} sacó <span className="numero-dado">{dado}</span></Titulo>}
            </div>
          ) : (
            <Panel estado={estado} enviar={enviar} onRevancha={onRevancha} onSalir={onSalir} />
          )}
          </section>
        </div>

        <p className="aviso-regla" role="status">{aviso}</p>

        {!terminada && <ol className="marcador" aria-label="Orden de turnos">
          {jugadores.map((j, i) => (
            <li key={j.id} aria-current={j.id === turno ? 'true' : undefined}>
              <Ficha jugador={j} />
              <span className="marcador-nombre">
                {j.nombre}
                {ganadas[i]! > 0 && <span className="marcador-estrellas" role="img" aria-label={estrellas(ganadas[i]!)}>{'★'.repeat(ganadas[i]!)}</span>}
              </span>
              <span className="marcador-datos">
                {j.sinAlcohol ? `${j.retos} ${j.retos === 1 ? 'reto' : 'retos'}` : sorbos(j.sorbos)}
                {j.cartas.length > 0 && `, ${j.cartas.length} ${j.cartas.length === 1 ? 'carta' : 'cartas'}`}
              </span>
              <span className="marcador-camino">
                <span className="barra-camino" aria-hidden="true"><span style={{ scale: `${visibles[i]! / META} 1` }} /></span>
                {visibles[i] === META ? 'En la estrella' : visibles[i] === META - 1 ? 'Falta 1' : `Faltan ${META - visibles[i]!}`}
              </span>
            </li>
          ))}
        </ol>}
      </div>

      {dialogo === 'ayuda' && (
        <Dialogo titulo="Cómo se juega" onCerrar={cerrar}>
          {(cerrarDialogo) => (
            <>
              <p>Por turnos, tiren el dado y hagan lo que diga la casilla donde caigan. El camino cruza el pueblo y sube por el árbol.</p>
              <p>Quien llega a la punta gana una estrella, reparte {SORBOS_ESTRELLA} sorbos y baja en trineo a la plaza para volver a subir.</p>
              <p>Al cumplirse una hora empieza la última subida: quien llegue a la estrella cierra la partida y reparte {SORBOS_FINAL} sorbos. Gana quien tenga más estrellas. En un empate gana quien cerró; si no está entre los empatados, quien vaya más arriba.</p>
              <ul className="ayuda">
                {(Object.keys(TIPOS_CASILLA) as TipoCasilla[]).map((tipo) => (
                  <li key={tipo}>
                    <IconoCasilla tipo={tipo} />
                    <p><strong>{TIPOS_CASILLA[tipo].nombre}.</strong> {TIPOS_CASILLA[tipo].explicacion}</p>
                  </li>
                ))}
              </ul>
              <h2>Cartas</h2>
              <ul className="ayuda">
                {Object.values(CARTAS).map(({ nombre, descripcion }) => (
                  <li key={nombre}><p><strong>{nombre}.</strong> {descripcion}</p></li>
                ))}
              </ul>
              <p>Son sorbos, no shots. Tengan agua en la mesa, y que nadie maneje después de tomar.</p>
              <button type="button" className="principal" onClick={cerrarDialogo}>Entendido</button>
            </>
          )}
        </Dialogo>
      )}

      {dialogo === 'regla' && regla && (
        <Dialogo titulo="¿Quién rompió la regla?" onCerrar={cerrar}>
          {(cerrarDialogo) => (
            <>
              <p>{regla.texto}</p>
              <div className="opciones">
                {jugadores.map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    className="opcion opcion-jugador"
                    onClick={() => {
                      enviar({ tipo: 'romperRegla', jugador: j.id });
                      const texto = `${j.nombre} rompió la regla: ${j.sinAlcohol ? 'cumple un reto' : `toma ${sorbos(estado.doble ? 2 : 1)}`}.`;
                      // Si el texto no cambiara, el lector de pantalla no lo volvería a anunciar.
                      setAviso((previo) => (previo === texto ? `${texto} Otra vez.` : texto));
                      cerrarDialogo();
                    }}
                  >
                    <Ficha jugador={j} />
                    {j.nombre}
                  </button>
                ))}
              </div>
              <button type="button" className="secundario" onClick={cerrarDialogo}>Falsa alarma</button>
            </>
          )}
        </Dialogo>
      )}

      {dialogo === 'salir' && (
        <Dialogo titulo="¿Terminar la partida?" onCerrar={cerrar}>
          {(cerrarDialogo) => (
            <>
              <p>Se pierde el avance de todos. Los nombres quedan listos para empezar otra.</p>
              <div className="fila">
                <button type="button" className="principal" onClick={cerrarDialogo}>Seguir jugando</button>
                <button type="button" className="secundario" onClick={onSalir}>Terminar la partida</button>
              </div>
            </>
          )}
        </Dialogo>
      )}
    </main>
  );
}
