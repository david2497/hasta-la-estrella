import { Dialogo, IconoCasilla, TIPOS_CASILLA } from './piezas.tsx';
import { CARTAS, SORBOS_ESTRELLA, SORBOS_FINAL, type TipoCasilla } from './reglas.ts';

/** Las reglas del juego; se abre desde la pantalla de inicio y durante la partida. */
export function Ayuda({ onCerrar }: { onCerrar: () => void }) {
  return (
    <Dialogo titulo="Cómo se juega" onCerrar={onCerrar}>
      {(cerrarDialogo) => (
        <>
          <p>Un sorteo decide quién empieza. Por turnos, tiren el dado y hagan lo que diga la casilla donde caigan. El camino cruza el pueblo y sube por el árbol.</p>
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
  );
}
