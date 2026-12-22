import { useEffect, useRef, useState } from 'react';
import type { Escena } from './escena/escena.ts';
import { guardarPreferencia, leerPreferencia } from './guardado.ts';
import { sinMovimiento } from './piezas.tsx';
import { describirTablero, Tablero } from './Tablero.tsx';
import type { Vista } from './vista.ts';

interface Props {
  vista: Vista | null;
  plano: boolean;
  onPlano: (plano: boolean) => void;
}

/** El árbol de fondo. En 3D si el dispositivo puede; si no, o si lo prefieren, el tablero plano. */
export function Escenario({ vista, plano, onPlano }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const escena = useRef<Escena>(null);
  const vistaActual = useRef(vista);
  const [pausada, setPausada] = useState(() => leerPreferencia('pausa') ?? sinMovimiento());
  const pausaActual = useRef(pausada);
  const [falla, setFalla] = useState(false);

  useEffect(() => {
    if (plano) return;
    let vigente = true;
    let creada: Escena | undefined;
    function respaldo() {
      if (!vigente) return;
      setFalla(true);
      onPlano(true);
    }
    // Three.js pesa más que el resto del juego: se descarga aparte para que la portada abra rápido.
    import('./escena/escena.ts')
      .then(({ crearEscena }) => (vigente ? crearEscena(contenedor.current!, respaldo) : undefined))
      .then((nueva) => {
        if (!nueva) return;
        if (!vigente) return nueva.destruir();
        creada = nueva;
        escena.current = nueva;
        nueva.pausar(pausaActual.current);
        if (vistaActual.current) nueva.mostrar(vistaActual.current);
      })
      .catch((error: unknown) => {
        console.warn('No se pudo abrir el tablero en 3D; se usa el plano.', error);
        respaldo();
      });
    return () => {
      vigente = false;
      escena.current = null;
      creada?.destruir();
    };
  }, [plano, onPlano]);

  useEffect(() => {
    vistaActual.current = vista;
    if (!vista) return;
    try {
      escena.current?.mostrar(vista);
    } catch (error) {
      // Un fallo del dibujo no debe tumbar la partida.
      console.warn('El tablero en 3D falló; se usa el plano.', error);
      onPlano(true);
    }
  }, [vista, onPlano]);

  useEffect(() => {
    pausaActual.current = pausada;
    escena.current?.pausar(pausada);
  }, [pausada]);

  function cambiarPausa() {
    setPausada(!pausada);
    guardarPreferencia('pausa', !pausada);
  }

  function cambiarPlano() {
    onPlano(!plano);
    guardarPreferencia('plano', !plano);
  }

  return (
    <>
      <div className="escenario">
        {plano
          ? vista && <Tablero {...vista} />
          : <div ref={contenedor} className="lienzo" role="img" aria-label={vista ? describirTablero(vista) : 'Árbol de Navidad'} />}
      </div>
      <div className="escenario-botones">
        {!plano && <button type="button" onClick={() => escena.current?.girar()} aria-label="Girar árbol">Girar</button>}
        {!plano && (
          <button type="button" onClick={cambiarPausa} aria-label={pausada ? 'Reanudar animación' : 'Pausar animación'}>
            {pausada ? 'Reanudar' : 'Pausar'}
          </button>
        )}
        {!falla && <button type="button" onClick={cambiarPlano}>{plano ? 'Ver en 3D' : 'Ver en 2D'}</button>}
      </div>
    </>
  );
}
