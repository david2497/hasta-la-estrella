import { useEffect, useState } from 'react';
import { cargar, guardar } from './guardado.ts';
import { Juego } from './Juego.tsx';
import { Registro, type Participante } from './Registro.tsx';
import { crearPartida, reducir, type Accion, type Estado } from './reglas.ts';

export function App() {
  const [estado, setEstado] = useState<Estado | null>(cargar);
  const [grupo, setGrupo] = useState<Participante[]>(() => estado?.jugadores ?? []);
  const [partida, setPartida] = useState(0);

  useEffect(() => guardar(estado), [estado]);

  function empezar(jugadores: Participante[]) {
    setGrupo(jugadores);
    setPartida((n) => n + 1);
    setEstado(crearPartida(
      jugadores.map(({ nombre, sinAlcohol }) => ({ nombre, sinAlcohol })),
      crypto.getRandomValues(new Int32Array(1))[0]!,
    ));
  }

  if (!estado) return <Registro inicial={grupo} onEmpezar={empezar} />;

  return (
    <Juego
      key={partida}
      estado={estado}
      enviar={(accion: Accion) => setEstado((e) => e && reducir(e, accion))}
      onRevancha={() => empezar(grupo)}
      onSalir={() => setEstado(null)}
    />
  );
}
