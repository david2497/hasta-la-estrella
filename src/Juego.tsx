import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { Panel } from './Panel.tsx';
import { Dado, Dialogo, Ficha, IconoCasilla, sinMovimiento, sorbos, TIPOS_CASILLA, Titulo } from './piezas.tsx';
import { CARTAS, type Accion, type Estado, type TipoCasilla } from './reglas.ts';
import { Tablero } from './Tablero.tsx';

interface Props {
  estado: Estado;
  enviar: (accion: Accion) => void;
  onRevancha: () => void;
  onSalir: () => void;
}

const ESPERA_DOBLE_TOQUE = 350;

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
function useAvance({ jugadores, turnos, dado }: Estado) {
  const [visibles, setVisibles] = useState(() => jugadores.map((j) => j.posicion));
  const tirada = dado === null ? null : turnos;
  const [tiradaVista, setTiradaVista] = useState(tirada);
  const girando = tirada !== null && tirada !== tiradaVista;
  const moviendo = jugadores.some((j, i) => j.posicion !== visibles[i]);

  useEffect(() => {
    if (!girando) return;
    const reloj = setTimeout(() => setTiradaVista(tirada), sinMovimiento() ? 0 : 900);
    return () => clearTimeout(reloj);
  }, [girando, tirada]);

  useEffect(() => {
    if (girando || !moviendo) return;
    const destinos = jugadores.map((j) => j.posicion);
    const directo = sinMovimiento();
    const reloj = setTimeout(
      () => setVisibles(visibles.map((v, i) => {
        const destino = destinos[i]!;
        return directo || Math.abs(destino - v) > 6 ? destino : v + Math.sign(destino - v);
      })),
      directo ? 0 : 260,
    );
    return () => clearTimeout(reloj);
  }, [girando, moviendo, visibles, jugadores]);

  return { visibles, girando, moviendo };
}

export function Juego({ estado, enviar, onRevancha, onSalir }: Props) {
  usePantallaEncendida();
  const { visibles, girando, moviendo } = useAvance(estado);
  const [dialogo, setDialogo] = useState<'ayuda' | 'salir' | 'regla' | null>(null);
  const [aviso, setAviso] = useState('');
  const { jugadores, turno, turnos, fase, regla, dado } = estado;
  const actual = jugadores[turno]!;
  const avanzando = dado !== null && (girando || moviendo);
  const cerrar = () => setDialogo(null);

  useEffect(() => setAviso(''), [turnos]);

  // Un doble toque no debe pulsar también el botón de la pantalla siguiente.
  const ultimoCambio = useRef(0);
  useLayoutEffect(() => { ultimoCambio.current = performance.now(); }, [fase]);
  function ignorarDobleToque(evento: MouseEvent) {
    if (performance.now() - ultimoCambio.current < ESPERA_DOBLE_TOQUE) evento.stopPropagation();
  }

  return (
    <main className="mesa">
      <Tablero jugadores={jugadores} posiciones={visibles} turno={turno} />
      <div className="columna">
        <header className="barra">
          <h1>Hasta la estrella</h1>
          <button type="button" onClick={() => setDialogo('ayuda')}>Cómo se juega</button>
          <button type="button" onClick={() => setDialogo('salir')}>Terminar</button>
        </header>

        {regla && fase.tipo !== 'final' && (
          <section className="regla" aria-label="Regla vigente">
            <p><strong>Regla de {jugadores[regla.autor]!.nombre}:</strong> {regla.texto}</p>
            <button type="button" onClick={() => setDialogo('regla')}>¡La rompió!</button>
          </section>
        )}

        <section className="etiqueta" key={`${turnos}-${avanzando ? 'dado' : fase.tipo}`} onClickCapture={ignorarDobleToque}>
          {avanzando ? (
            <div className="tirada">
              <Dado valor={dado} girando={girando} />
              {girando
                ? <Titulo key="rueda">{actual.nombre} tira el dado</Titulo>
                : <Titulo key="saca">{actual.nombre} sacó {dado}</Titulo>}
            </div>
          ) : (
            <Panel estado={estado} enviar={enviar} onRevancha={onRevancha} onSalir={onSalir} />
          )}
        </section>

        <p className="aviso-regla" role="status">{aviso}</p>

        {fase.tipo !== 'final' && <ol className="marcador" aria-label="Orden de turnos">
          {jugadores.map((j) => (
            <li key={j.id} aria-current={j.id === turno ? 'true' : undefined}>
              <Ficha jugador={j} />
              <span className="marcador-nombre">{j.nombre}</span>
              <span className="marcador-datos">
                {j.sinAlcohol ? `${j.retos} ${j.retos === 1 ? 'reto' : 'retos'}` : sorbos(j.sorbos)}
                {j.cartas.length > 0 && `, ${j.cartas.length} ${j.cartas.length === 1 ? 'carta' : 'cartas'}`}
              </span>
            </li>
          ))}
        </ol>}
      </div>

      {dialogo === 'ayuda' && (
        <Dialogo titulo="Cómo se juega" onCerrar={cerrar}>
          {(cerrarDialogo) => (
            <>
              <p>Por turnos, tiren el dado y hagan lo que diga la esfera donde caigan. Gana quien llegue primero a la estrella, y reparte la última ronda.</p>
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
