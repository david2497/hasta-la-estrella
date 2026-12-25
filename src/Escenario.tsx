import { useEffect, useRef, useState } from 'react';
import type { Escena } from './escena/escena.ts';
import { guardarPreferencia, leerPreferencia } from './guardado.ts';
import { sinMovimiento, TIPOS_CASILLA } from './piezas.tsx';
import { CASILLAS, CIUDAD, META } from './reglas.ts';
import { silenciar } from './sonido.ts';
import type { Vista } from './vista.ts';

function describirLugar(posicion: number): string {
  if (posicion === 0) return 'en la salida';
  if (posicion === META) return 'en la estrella';
  return `en la casilla ${posicion}, ${posicion <= CIUDAD ? 'en la ciudad' : 'en el árbol'}, ${TIPOS_CASILLA[CASILLAS[posicion - 1]!].nombre.toLowerCase()}`;
}

function describirTablero({ jugadores, posiciones }: Vista): string {
  const detalle = jugadores.map((j, i) => `${j.nombre} ${describirLugar(posiciones[i]!)}`).join('; ');
  return `Tablero de ${CASILLAS.length} casillas que cruza una ciudad nevada y sube por un árbol de Navidad hasta la estrella. ${detalle}`;
}

/** El árbol de fondo. Si el equipo no puede con el 3D, avisa y la partida sigue con el panel y el marcador. */
export function Escenario({ vista }: { vista: Vista | null }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const escena = useRef<Escena>(null);
  const vistaActual = useRef(vista);
  const [pausada, setPausada] = useState(() => leerPreferencia('pausa') ?? sinMovimiento());
  const pausaActual = useRef(pausada);
  const [mudo, setMudo] = useState(() => leerPreferencia('silencio') ?? false);
  const [falla, setFalla] = useState(false);

  useEffect(() => {
    if (falla) return;
    let vigente = true;
    let creada: Escena | undefined;
    // Three.js pesa más que el resto del juego: se descarga aparte para que la portada abra rápido.
    import('./escena/escena.ts')
      .then(({ crearEscena }) => (vigente ? crearEscena(contenedor.current!, () => { if (vigente) setFalla(true); }) : undefined))
      .then((nueva) => {
        if (!nueva) return;
        if (!vigente) return nueva.destruir();
        creada = nueva;
        escena.current = nueva;
        nueva.pausar(pausaActual.current);
        if (vistaActual.current) nueva.mostrar(vistaActual.current);
      })
      .catch((error: unknown) => {
        console.warn('No se pudo abrir el tablero.', error);
        if (vigente) setFalla(true);
      });
    return () => {
      vigente = false;
      escena.current = null;
      creada?.destruir();
    };
  }, [falla]);

  useEffect(() => {
    vistaActual.current = vista;
    if (!vista) return;
    try {
      escena.current?.mostrar(vista);
    } catch (error) {
      // Un fallo del dibujo no debe tumbar la partida.
      console.warn('El tablero falló.', error);
      setFalla(true);
    }
  }, [vista]);

  useEffect(() => {
    pausaActual.current = pausada;
    escena.current?.pausar(pausada);
  }, [pausada]);

  useEffect(() => silenciar(mudo), [mudo]);

  function cambiarSonido() {
    setMudo(!mudo);
    guardarPreferencia('silencio', !mudo);
  }

  function cambiarPausa() {
    setPausada(!pausada);
    guardarPreferencia('pausa', !pausada);
  }

  return (
    <>
      <div className="escenario">
        {!falla && <div ref={contenedor} className="lienzo" role="img" aria-label={vista ? describirTablero(vista) : 'Árbol de Navidad'} />}
        <p className="sin-tablero" role="status">
          {falla && 'Este equipo no pudo mostrar el tablero. Pueden seguir jugando: el marcador dice cuánto le falta a cada quien.'}
        </p>
      </div>
      <div className="escenario-botones">
        {/* Recargar es el reintento seguro: el navegador puede recordar una descarga fallida, y la partida está guardada. */}
        {falla ? <button type="button" onClick={() => location.reload()}>Reintentar</button> : (
          <>
            <button type="button" onClick={() => escena.current?.girar()} aria-label="Girar árbol">Girar</button>
            <button type="button" onClick={cambiarPausa} aria-label={pausada ? 'Reanudar animación' : 'Pausar animación'}>
              {pausada ? 'Reanudar' : 'Pausar'}
            </button>
          </>
        )}
        <button type="button" className="boton-sonido" onClick={cambiarSonido} aria-label={mudo ? 'Activar el sonido' : 'Silenciar'}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path className="bocina" d="M3 9H7L12 4.5V19.5L7 15H3Z" />
            <path d={mudo ? 'M16 9 22 15M22 9 16 15' : 'M15.5 9A4.5 4.5 0 0 1 15.5 15M18.5 6A9 9 0 0 1 18.5 18'} />
          </svg>
        </button>
      </div>
    </>
  );
}
