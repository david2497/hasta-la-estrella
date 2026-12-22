import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Ficha } from './piezas.tsx';
import { crearSiglas, MAX_JUGADORES, MAX_NOMBRE, MIN_JUGADORES } from './reglas.ts';
import type { Vista } from './vista.ts';

export interface Participante {
  nombre: string;
  sinAlcohol: boolean;
}

interface Props {
  inicial: Participante[];
  mostrar: (vista: Vista) => void;
  onEmpezar: (grupo: Participante[]) => void;
}

export function Registro({ inicial, mostrar, onEmpezar }: Props) {
  const [grupo, setGrupo] = useState<Participante[]>(inicial);
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  const lleno = grupo.length >= MAX_JUGADORES;

  function fallar(mensaje: string) {
    setError(mensaje);
    campo.current?.focus();
  }

  function agregar(evento: FormEvent) {
    evento.preventDefault();
    const limpio = nombre.trim().slice(0, MAX_NOMBRE);
    if (!limpio) return fallar('Escribe un nombre para agregarlo.');
    if (lleno) return fallar(`Ya están los ${MAX_JUGADORES} que caben en el árbol.`);
    if (grupo.some((p) => p.nombre.toLowerCase() === limpio.toLowerCase())) {
      return fallar(`Ya hay alguien que se llama ${limpio}. Usen un apodo.`);
    }
    setGrupo([...grupo, { nombre: limpio, sinAlcohol: false }]);
    setNombre('');
    setError('');
    campo.current?.focus();
  }

  function empezar() {
    if (nombre.trim()) return fallar(`Falta agregar a ${nombre.trim()}. Pulsa «Agregar» o borra el nombre.`);
    if (grupo.length < MIN_JUGADORES) return fallar(`Agreguen al menos ${MIN_JUGADORES} personas para empezar.`);
    onEmpezar(grupo);
  }

  const siglas = crearSiglas(grupo.map((p) => p.nombre));
  const fichas = grupo.map((p, id) => ({ id, nombre: p.nombre, siglas: siglas[id]! }));

  // Cada persona que se agrega aparece al pie del árbol.
  useEffect(() => {
    const letras = crearSiglas(grupo.map((p) => p.nombre));
    mostrar({
      jugadores: grupo.map((p, id) => ({ id, nombre: p.nombre, siglas: letras[id]! })),
      posiciones: grupo.map(() => 0),
      turno: null,
      modo: 'portada',
      dado: null,
      girando: false,
      grinch: false,
    });
  }, [grupo, mostrar]);

  return (
    <main className="mesa mesa-registro">
      <div className="columna">
        <header className="portada">
          <h1>Hasta la estrella</h1>
          <p>Crucen el pueblo, suban el árbol y repartan sorbos. En una hora, gana quien junte más estrellas.</p>
        </header>
        <div className="colgante"><section className="etiqueta" aria-labelledby="titulo-registro">
          <h2 id="titulo-registro">¿Quiénes juegan?</h2>
          <form className="agregar" onSubmit={agregar} noValidate>
            <label htmlFor="nombre">Nombre o apodo</label>
            <div className="fila">
              <input
                ref={campo}
                id="nombre"
                name="nombre"
                type="text"
                value={nombre}
                maxLength={MAX_NOMBRE}
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
                aria-invalid={error !== ''}
                aria-describedby="error-nombre"
                onChange={(ev) => { setNombre(ev.target.value); setError(''); }}
              />
              <button type="submit" className="secundario">Agregar</button>
            </div>
            <p id="error-nombre" className="error" role="alert">{error}</p>
          </form>

          {grupo.length > 0 && (
            <ul className="grupo" aria-label="Jugadores">
              {grupo.map((p, i) => (
                <li key={p.nombre}>
                  <Ficha jugador={fichas[i]!} />
                  <span className="grupo-nombre">{p.nombre}</span>
                  <label className="casilla">
                    <input
                      type="checkbox"
                      checked={p.sinAlcohol}
                      onChange={(ev) => setGrupo(grupo.map((q, k) => (k === i ? { ...q, sinAlcohol: ev.target.checked } : q)))}
                    />
                    Sin alcohol<span className="oculto">: {p.nombre}</span>
                  </label>
                  <button
                    type="button"
                    className="quitar"
                    aria-label={`Quitar a ${p.nombre}`}
                    onClick={() => { setGrupo(grupo.filter((_, k) => k !== i)); setError(''); campo.current?.focus(); }}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16" /></svg>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button type="button" className="principal" onClick={empezar}>Empezar a subir</button>
          <p className="nota">Quien juegue sin alcohol cumple un reto en vez de tomar.</p>
        </section></div>
      </div>
    </main>
  );
}
