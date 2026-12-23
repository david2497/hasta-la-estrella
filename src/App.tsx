import { useCallback, useEffect, useState } from 'react';
import { Escenario } from './Escenario.tsx';
import { cargar, guardar, leerPreferencia } from './guardado.ts';
import { Juego } from './Juego.tsx';
import { Registro, type Participante } from './Registro.tsx';
import { crearPartida, reducir, type Accion, type Estado } from './reglas.ts';
import type { Vista } from './vista.ts';

export function App() {
  const [estado, setEstado] = useState<Estado | null>(cargar);
  const [grupo, setGrupo] = useState<Participante[]>(() => estado?.jugadores ?? []);
  const [partida, setPartida] = useState(0);
  const [vista, setVista] = useState<Vista | null>(null);
  const [plano, setPlano] = useState(() => leerPreferencia('plano') ?? false);

  useEffect(() => guardar(estado), [estado]);

  // Estable, para que el reloj de la partida no se reinicie en cada cambio.
  const enviar = useCallback((accion: Accion) => setEstado((e) => e && reducir(e, accion)), []);

  function empezar(jugadores: Participante[]) {
    setGrupo(jugadores);
    setPartida((n) => n + 1);
    setEstado(crearPartida(
      jugadores.map(({ nombre, sinAlcohol, personaje }) => ({ nombre, sinAlcohol, personaje })),
      crypto.getRandomValues(new Int32Array(1))[0]!,
    ));
  }

  return (
    <>
      <Escenario vista={vista} plano={plano} onPlano={setPlano} />
      {estado ? (
        <Juego
          key={partida}
          estado={estado}
          plano={plano}
          mostrar={setVista}
          enviar={enviar}
          onRevancha={() => empezar(grupo)}
          onSalir={() => setEstado(null)}
        />
      ) : (
        <Registro inicial={grupo} mostrar={setVista} onEmpezar={empezar} />
      )}
    </>
  );
}
