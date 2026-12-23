import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CATEGORIAS, DINAMICAS, IDEAS_REGLA, TEMAS_BOMBA, TIPOS_DINAMICA, type CategoriaId } from './contenido.ts';
import { estrellas, Ficha, sinMovimiento, sorbos, Titulo } from './piezas.tsx';
import {
  CARTAS, MAX_REGLA, META, repartirPremios, RULETA, SORBOS_BOMBA,
  type Accion, type Carta, type CartaDefensa, type Estado, type Fase, type Jugador,
} from './reglas.ts';
import { Ruleta } from './Ruleta.tsx';
import { sonar } from './sonido.ts';

interface Props {
  estado: Estado;
  enviar: (accion: Accion) => void;
  onRevancha: () => void;
  onSalir: () => void;
}

type DeFase<T extends Fase['tipo']> = Props & { fase: Extract<Fase, { tipo: T }> };

const CATEGORIAS_CON_PREGUNTAS = (Object.keys(CATEGORIAS) as CategoriaId[]).filter((c) => CATEGORIAS[c].preguntas.length > 0);

export function Panel(props: Props) {
  const { fase } = props.estado;
  switch (fase.tipo) {
    case 'sorteo': return <Sorteo {...props} fase={fase} />;
    case 'tirar': return <Tirar {...props} />;
    case 'categoria': return <ElegirCategoria {...props} />;
    case 'pregunta': return <Responder {...props} fase={fase} />;
    case 'ruleta': return <Girar {...props} fase={fase} />;
    case 'regalo': return <Regalo {...props} fase={fase} />;
    case 'grinch': return <Grinch {...props} />;
    case 'todos': return <Todos {...props} fase={fase} />;
    case 'bomba': return <Bomba {...props} fase={fase} />;
    case 'repartir': return <Repartir {...props} fase={fase} />;
    case 'beber': return <Beber {...props} fase={fase} />;
    case 'final': return <Final {...props} />;
  }
}

const deTurno = (estado: Estado) => estado.jugadores[estado.turno]!;

function BotonJugador({ jugador, ...resto }: { jugador: Jugador; onClick: () => void; 'aria-pressed'?: boolean }) {
  return (
    <button type="button" className="opcion opcion-jugador" {...resto}>
      <Ficha jugador={jugador} />
      {jugador.nombre}
    </button>
  );
}

function Sorteo({ estado, enviar, fase }: DeFase<'sorteo'>) {
  const { elegido } = fase;
  const total = estado.jugadores.length;
  // Si se recargó la página con el sorteo ya hecho, aparece directo el resultado.
  const [yaSorteado] = useState(elegido !== null);
  const [luz, setLuz] = useState(elegido);
  const [lista, setLista] = useState(yaSorteado);

  useEffect(() => {
    if (elegido === null || yaSorteado) return;
    let reloj: number;
    function terminar() {
      setLuz(elegido);
      setLista(true);
      sonar('acierto');
    }
    if (sinMovimiento()) return terminar();
    // Vueltas completas y, al final, los saltos que falten hasta la persona elegida.
    const saltos = Math.ceil(16 / total) * total + elegido;
    // Con pocas caras cada una se prendería demasiadas veces por segundo (WCAG 2.3.1: máximo tres destellos).
    const rapido = Math.max(75, 350 / total);
    function saltar(i: number) {
      setLuz(i % total);
      sonar('tic');
      reloj = i === saltos
        ? window.setTimeout(terminar, 700)
        : window.setTimeout(() => saltar(i + 1), rapido + 380 * (i / saltos) ** 3);
    }
    saltar(0);
    return () => clearTimeout(reloj);
  }, [elegido]);

  return (
    <>
      {lista
        ? <Titulo key="lista">¡Empieza {estado.jugadores[elegido!]!.nombre}!</Titulo>
        : <Titulo key={elegido === null ? 'sorteo' : 'girando'}>{elegido === null ? '¿Quién empieza?' : 'Empieza…'}</Titulo>}
      <ul className={lista ? 'sorteo sorteo-listo' : 'sorteo'}>
        {estado.jugadores.map((j) => (
          <li key={j.id} className={j.id === luz ? 'con-luz' : undefined}>
            <Ficha jugador={j} />
            {j.nombre}
          </li>
        ))}
      </ul>
      {lista
        ? <p>Que proponga el primer brindis. Después siguen en el orden en que se anotaron.</p>
        : <p>La luz salta de cara en cara. Donde se detenga, empieza el juego.</p>}
      {elegido === null && <button type="button" className="principal" onClick={() => enviar({ tipo: 'sortear' })}>Sortear</button>}
      {lista && <button type="button" className="principal" onClick={() => enviar({ tipo: 'continuar' })}>Que empiece la fiesta</button>}
    </>
  );
}

function Tirar({ estado, enviar }: Props) {
  const actual = deTurno(estado);
  const [eligiendo, setEligiendo] = useState<Carta | null>(null);

  if (eligiendo) {
    return (
      <>
        <Titulo key="objetivo">{CARTAS[eligiendo].nombre}: ¿a quién?</Titulo>
        <p>{CARTAS[eligiendo].descripcion}</p>
        <div className="opciones">
          {estado.jugadores.filter((j) => j.id !== actual.id).map((j) => (
            <BotonJugador
              key={j.id}
              jugador={j}
              onClick={() => { enviar({ tipo: 'jugarCarta', carta: eligiendo, objetivo: j.id }); setEligiendo(null); }}
            />
          ))}
        </div>
        <button type="button" className="secundario" onClick={() => setEligiendo(null)}>Mejor no</button>
      </>
    );
  }

  const faltan = META - actual.posicion;
  return (
    <>
      <Titulo key={`turno-${actual.cartas.length}`}>Le toca a {actual.nombre}</Titulo>
      <p>{faltan === 1 ? 'Falta 1 casilla' : `Faltan ${faltan} casillas`} para la estrella.</p>
      {estado.doble && <p className="aviso">Este turno todo vale doble.</p>}
      <button type="button" className="principal" onClick={() => enviar({ tipo: 'tirar' })}>Tirar el dado</button>
      {actual.cartas.length > 0 && (
        <section className="mano" aria-labelledby="titulo-mano">
          <h3 id="titulo-mano">Cartas de {actual.nombre}</h3>
          <ul>
            {actual.cartas.map((carta, i) => {
              const { nombre, descripcion, defensa } = CARTAS[carta];
              const inutil = defensa || (carta === 'doble' && estado.doble);
              return (
                <li key={i}>
                  <div>
                    <strong>{nombre}</strong>
                    <p>{descripcion}</p>
                  </div>
                  {!inutil && (
                    <button
                      type="button"
                      className="secundario"
                      aria-label={`Usar ${nombre}`}
                      onClick={() => (carta === 'doble' ? enviar({ tipo: 'jugarCarta', carta }) : setEligiendo(carta))}
                    >
                      Usar
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function ElegirCategoria({ estado, enviar }: Props) {
  const [apuesta, setApuesta] = useState(1);
  return (
    <>
      <Titulo>Pregunta para {deTurno(estado).nombre}</Titulo>
      <fieldset className="apuesta">
        <legend>¿Cuántos sorbos apuestas?</legend>
        {[1, 2, 3].map((n) => (
          <label key={n}>
            <input type="radio" name="apuesta" value={n} checked={apuesta === n} onChange={() => setApuesta(n)} />
            <span>{n}</span>
          </label>
        ))}
      </fieldset>
      <h3>Elige la categoría</h3>
      <div className="opciones">
        {CATEGORIAS_CON_PREGUNTAS.map((categoria) => (
          <button key={categoria} type="button" className="opcion" onClick={() => enviar({ tipo: 'elegirCategoria', categoria, apuesta })}>
            {CATEGORIAS[categoria].nombre}
          </button>
        ))}
      </div>
    </>
  );
}

function Responder({ estado, enviar, fase }: DeFase<'pregunta'>) {
  const { texto, opciones } = CATEGORIAS[fase.categoria].preguntas[fase.indice]!;
  const { nombre } = deTurno(estado);

  if (fase.elegida !== null) {
    const acierto = fase.elegida === 0;
    return (
      <>
        <Titulo key="resultado">{acierto ? '¡Correcto!' : 'No era esa'}</Titulo>
        <p className="enunciado">{texto}</p>
        <p className={acierto ? 'respuesta respuesta-bien' : 'respuesta respuesta-mal'}>{opciones[0]}</p>
        <button type="button" className="principal" onClick={() => enviar({ tipo: 'continuar' })}>
          {acierto ? `Repartir ${sorbos(fase.apuesta)}` : 'Aceptar el castigo'}
        </button>
      </>
    );
  }
  return (
    <>
      <Titulo key="pregunta">{texto}</Titulo>
      <p>{nombre} apostó {sorbos(fase.apuesta)}. Solo responde {nombre}.</p>
      <div className="opciones">
        {fase.opciones.map((opcion) => (
          <button key={opcion} type="button" className="opcion" onClick={() => { sonar(opcion === 0 ? 'acierto' : 'fallo'); enviar({ tipo: 'responder', opcion }); }}>
            {opciones[opcion]}
          </button>
        ))}
      </div>
    </>
  );
}

function Girar({ estado, enviar, fase }: DeFase<'ruleta'>) {
  const [lista, setLista] = useState(false);
  return (
    <>
      {lista && fase.resultado !== null
        ? <Titulo key="resultado">{RULETA[fase.resultado]!.texto}</Titulo>
        : <Titulo key="ruleta">{deTurno(estado).nombre} gira la ruleta</Titulo>}
      <Ruleta resultado={fase.resultado} lista={lista} onLista={() => setLista(true)} />
      {fase.resultado === null && <button type="button" className="principal" onClick={() => enviar({ tipo: 'girar' })}>Girar</button>}
      {lista && <button type="button" className="principal" onClick={() => enviar({ tipo: 'continuar' })}>Continuar</button>}
    </>
  );
}

function Regalo({ estado, enviar, fase }: DeFase<'regalo'>) {
  const { nombre, descripcion, defensa } = CARTAS[fase.carta];
  useEffect(() => sonar('carta'), []);
  return (
    <>
      <Titulo>Regalo para {deTurno(estado).nombre}</Titulo>
      <div className="caja" aria-hidden="true"><span className="caja-fondo" /><span className="caja-tapa" /></div>
      <div className="carta carta-sale">
        <strong>{nombre}</strong>
        <p>{descripcion}</p>
      </div>
      <p>{defensa ? 'Úsala cuando te toque tomar.' : 'Úsala al empezar tu turno, antes de tirar.'}</p>
      <button type="button" className="principal" onClick={() => enviar({ tipo: 'continuar' })}>Guardar la carta</button>
    </>
  );
}

function Grinch({ estado, enviar }: Props) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');

  function sugerir() {
    const otras = IDEAS_REGLA.filter((idea) => idea !== texto);
    setTexto(otras[Math.floor(Math.random() * otras.length)]!);
    setError('');
  }

  function poner(evento: FormEvent) {
    evento.preventDefault();
    if (!texto.trim()) return setError('Escribe la regla o pide una idea.');
    enviar({ tipo: 'ponerRegla', texto });
  }

  return (
    <>
      <Titulo>{deTurno(estado).nombre} es el Grinch</Titulo>
      <p>Inventa una regla. Dura hasta tu próximo turno, o hasta que otro Grinch ponga la suya. Quien la rompa toma 1 sorbo.</p>
      <form className="agregar" onSubmit={poner} noValidate>
        <label htmlFor="regla">La regla</label>
        <input
          id="regla"
          name="regla"
          type="text"
          value={texto}
          maxLength={MAX_REGLA}
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={error !== ''}
          aria-describedby="error-regla"
          onChange={(ev) => { setTexto(ev.target.value); setError(''); }}
        />
        <p id="error-regla" className="error" role="alert">{error}</p>
        <div className="fila">
          <button type="submit" className="principal">Imponer la regla</button>
          <button type="button" className="secundario" onClick={sugerir}>Dame una idea</button>
        </div>
      </form>
    </>
  );
}

function Todos({ estado, enviar, fase }: DeFase<'todos'>) {
  const [elegidos, setElegidos] = useState<number[]>([]);
  const dinamica = DINAMICAS[fase.indice]!;
  const { titulo, quien } = TIPOS_DINAMICA[dinamica.tipo];
  return (
    <>
      <Titulo>{titulo}</Titulo>
      <p className="enunciado">{dinamica.texto}</p>
      <p>{quien} {dinamica.sorbos === 1 ? 'Es' : 'Son'} {sorbos(dinamica.sorbos)}. Tiró {deTurno(estado).nombre}.</p>
      <div className="opciones" role="group" aria-label="¿Quién toma?">
        {estado.jugadores.map((j) => (
          <BotonJugador
            key={j.id}
            jugador={j}
            aria-pressed={elegidos.includes(j.id)}
            onClick={() => setElegidos(elegidos.includes(j.id) ? elegidos.filter((id) => id !== j.id) : [...elegidos, j.id])}
          />
        ))}
      </div>
      <button type="button" className="principal" onClick={() => enviar({ tipo: 'quienesToman', jugadores: elegidos })}>
        {elegidos.length === 0 ? 'Nadie toma' : elegidos.length === 1 ? 'Que tome' : `Que tomen los ${elegidos.length}`}
      </button>
    </>
  );
}

function DibujoBomba({ momento }: { momento: 'lista' | 'encendida' | 'explotada' }) {
  if (momento === 'explotada') {
    return (
      <svg className="bomba bomba-explotada" viewBox="-70 -62 140 124" aria-hidden="true">
        <polygon className="estallido" points={ESTALLIDO} />
        <text textAnchor="middle" y="7">¡Boom!</text>
      </svg>
    );
  }
  return (
    <svg className={`bomba bomba-${momento}`} viewBox="-70 -62 140 124" aria-hidden="true">
      <g className="bomba-cuerpo">
        <path className="mecha" d="M20-18C28-36 44-38 48-22" />
        <circle cy="18" r="38" />
        <path d="M10-27 30-14 24-4 4-17Z" />
        <path className="bomba-brillo" d="M-25 12A27 27 0 0 1-10-6" />
        <circle className="bomba-ojo" cx="-11" cy="18" r="7" />
        <circle className="bomba-ojo" cx="13" cy="18" r="7" />
        <circle cx="-9" cy="19" r="3.4" />
        <circle cx="11" cy="19" r="3.4" />
        <path className="bomba-brillo" d="M-8 37Q1 31 10 37" />
        {momento === 'encendida' && <path className="chispa" d="M48-36 51-26 61-28 54-20 61-12 51-14 48-4 45-14 35-12 42-20 35-28 45-26Z" />}
      </g>
    </svg>
  );
}

const ESTALLIDO = Array.from({ length: 28 }, (_, i) => {
  const angulo = (i * Math.PI) / 14;
  const radio = i % 2 ? 0.72 : i % 4 ? 0.9 : 1;
  return `${(Math.sin(angulo) * 68 * radio).toFixed(1)},${(Math.cos(angulo) * 60 * radio).toFixed(1)}`;
}).join(' ');

const TICTAC = 500;
/** Quien señalaba la pantalla al explotar no debe elegir a alguien sin querer. */
const ESPERA_EXPLOSION = 700;

function Bomba({ estado, enviar, fase }: DeFase<'bomba'>) {
  const [momento, setMomento] = useState<'lista' | 'encendida' | 'explotada'>('lista');
  const explotoEn = useRef(0);
  const tema = TEMAS_BOMBA[fase.tema % TEMAS_BOMBA.length]!;
  const { nombre } = deTurno(estado);

  // La mecha no da pistas de cuánto le falta: el tictac siempre va al mismo ritmo.
  useEffect(() => {
    if (momento !== 'encendida') return;
    sonar('tic', 0.4);
    let falta = fase.mecha * 1000;
    const reloj = setInterval(() => {
      // Con una ventana abierta o la página oculta la mecha espera: nadie vería la explosión.
      if (document.hidden || document.querySelector('dialog[open]')) return;
      falta -= TICTAC;
      if (falta > 0) return sonar('tic', 0.4);
      sonar('explosion');
      explotoEn.current = performance.now();
      setMomento('explotada');
    }, TICTAC);
    return () => clearInterval(reloj);
  }, [momento, fase.mecha]);

  if (momento === 'explotada') {
    return (
      <>
        <DibujoBomba momento={momento} />
        <Titulo key="explotada">¿A quién le explotó?</Titulo>
        <p>Toma {sorbos(SORBOS_BOMBA * (estado.doble ? 2 : 1))}{estado.jugadores.some((j) => j.sinAlcohol) && ' o cumple un reto'}. El tema era: {tema}.</p>
        <div className="opciones">
          {estado.jugadores.map((j) => (
            <BotonJugador
              key={j.id}
              jugador={j}
              onClick={() => {
                if (performance.now() - explotoEn.current > ESPERA_EXPLOSION) enviar({ tipo: 'explotar', jugador: j.id });
              }}
            />
          ))}
        </div>
      </>
    );
  }
  if (momento === 'encendida') {
    return (
      <>
        <DibujoBomba momento={momento} />
        <Titulo key="encendida">{tema}</Titulo>
        <p>Empieza {nombre} y siguen en orden de turnos. Quien se trabe no pasa la bomba hasta decir algo nuevo.</p>
      </>
    );
  }
  return (
    <>
      <Titulo key="lista">Bomba para todos</Titulo>
      <DibujoBomba momento={momento} />
      <p className="enunciado">Tema: {tema}</p>
      <p>Por turnos, cada quien dice en voz alta algo del tema, sin repetir. Empieza {nombre}. Nadie sabe cuándo explota.</p>
      <button type="button" className="principal" onClick={() => setMomento('encendida')}>Encender la mecha</button>
    </>
  );
}

function Repartir({ estado, enviar, fase }: DeFase<'repartir'>) {
  const actual = deTurno(estado);
  const enEstrella = actual.posicion === META;
  const [cantidades, setCantidades] = useState<Record<number, number>>({});
  const faltan = fase.sorbos - Object.values(cantidades).reduce((total, n) => total + n, 0);
  // Con aria-disabled en vez de disabled, el botón conserva el foco del teclado al llegar al tope.
  function cambiar(id: number, delta: 1 | -1) {
    const n = (cantidades[id] ?? 0) + delta;
    if (n >= 0 && faltan - delta >= 0) setCantidades({ ...cantidades, [id]: n });
  }

  return (
    <>
      <Titulo>
        {enEstrella ? `¡${actual.nombre} llegó a la estrella!` : `${actual.nombre} reparte ${sorbos(fase.sorbos)}`}
      </Titulo>
      {enEstrella && (
        <p>
          Ya tiene {estrellas(actual.estrellas)}. {fase.luego === 'final'
            ? `Cierra la partida y reparte la última ronda: ${sorbos(fase.sorbos)}.`
            : `Reparte ${sorbos(fase.sorbos)} y baja en trineo a la plaza.`}
        </p>
      )}
      {estado.doble && <p className="aviso">Cada sorbo vale doble.</p>}
      <ul className="reparto">
        {estado.jugadores.filter((j) => j.id !== actual.id).map((j) => {
          const n = cantidades[j.id] ?? 0;
          return (
            <li key={j.id}>
              <Ficha jugador={j} />
              <span className="grupo-nombre">{j.nombre}</span>
              <button type="button" className="paso" aria-label={`Quitar un sorbo a ${j.nombre}`} aria-disabled={n === 0} onClick={() => cambiar(j.id, -1)}>−</button>
              <output aria-label={`Sorbos para ${j.nombre}`}>{n}</output>
              <button type="button" className="paso" aria-label={`Dar un sorbo a ${j.nombre}`} aria-disabled={faltan === 0} onClick={() => cambiar(j.id, 1)}>+</button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="principal" disabled={faltan !== 0} onClick={() => enviar({ tipo: 'repartir', cantidades })}>
        {faltan === 0 ? '¡Salud!' : `Falta repartir ${sorbos(faltan)}`}
      </button>
    </>
  );
}

function Copas() {
  return (
    <svg className="copas" viewBox="-60 -34 120 66" aria-hidden="true">
      <g className="copa copa-izquierda"><path d="M-40-24h26l-3 26a10 10 0 0 1-20 0ZM-27 12v14M-37 28h20" /></g>
      <g className="copa copa-derecha"><path d="M14-24h26l-3 26a10 10 0 0 1-20 0ZM27 12v14M17 28h20" /></g>
      <path className="chispas" d="M0-20v-10M-8-18l-6-8M8-18l6-8" />
    </svg>
  );
}

function Beber({ estado, enviar, fase }: DeFase<'beber'>) {
  useEffect(() => { if (fase.tragos.length > 0) sonar('brindis'); }, []);
  return (
    <>
      <Titulo key={fase.tragos.map((t) => t.para).join()}>{fase.tragos.length === 0 ? 'Esta vez nadie toma' : '¡A tomar!'}</Titulo>
      {fase.tragos.length > 0 && <Copas />}
      {fase.tragos.length > 0 && (
        <ul className="tragos">
          {fase.tragos.map((t) => {
            const jugador = estado.jugadores[t.para]!;
            const defensas = (['escudo', 'espejo'] as CartaDefensa[]).filter(
              (carta) => jugador.cartas.includes(carta) && (carta === 'escudo' || t.de !== null),
            );
            return (
              <li key={t.id}>
                <Ficha jugador={jugador} />
                <p>
                  <strong>{jugador.nombre}</strong>
                  <span>{t.reto ?? sorbos(t.sorbos)}</span>
                </p>
                {defensas.map((carta) => (
                  <button
                    key={carta}
                    type="button"
                    className="secundario"
                    aria-label={`${jugador.nombre} usa ${CARTAS[carta].nombre}`}
                    onClick={() => enviar({ tipo: 'defender', trago: t.id, carta })}
                  >
                    {CARTAS[carta].nombre}
                  </button>
                ))}
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" className="principal" onClick={() => enviar({ tipo: 'continuar' })}>
        {fase.tragos.length === 0 ? 'Seguir' : 'Listo, cumplido'}
      </button>
    </>
  );
}

function Final({ estado, onRevancha, onSalir }: Props) {
  const ganador = estado.jugadores[estado.ganador!]!;
  const primero = (j: Jugador) => Number(j === ganador);
  const orden = estado.jugadores.toSorted((a, b) => primero(b) - primero(a) || b.estrellas - a.estrellas || b.posicion - a.posicion);
  const [, segundo] = orden;
  const empate = segundo!.estrellas === ganador.estrellas;
  const premios = repartirPremios(estado.jugadores);
  return (
    <>
      <Titulo>Ganó {ganador.nombre}</Titulo>
      {empate && (
        <p>
          Hubo empate a {estrellas(ganador.estrellas)}. {ganador.id === estado.turno
            ? `Gana ${ganador.nombre} por cerrar la partida.`
            : `Gana ${ganador.nombre} por ${segundo!.posicion === ganador.posicion ? 'orden de turno' : 'ir más arriba en el camino'}.`}
        </p>
      )}
      <table>
        <thead>
          <tr><th scope="col">Jugador</th><th scope="col">Estrellas</th><th scope="col">Tomó</th><th scope="col">Repartió</th><th scope="col">Retos</th></tr>
        </thead>
        <tbody>
          {orden.map((j) => (
            <tr key={j.id}>
              <th scope="row"><Ficha jugador={j} /> {j.nombre}</th>
              <td>{j.estrellas}</td>
              <td>{j.sorbos}</td>
              <td>{j.repartidos}</td>
              <td>{j.retos}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {premios.length > 0 && (
        <section className="premios" aria-labelledby="titulo-premios">
          <h3 id="titulo-premios">Premios de la noche</h3>
          <ul>
            {premios.map(({ titulo, motivo, ganadores }) => (
              <li key={titulo}>
                <span className="premio-caras">{ganadores.map((j) => <Ficha key={j.id} jugador={j} />)}</span>
                <p><strong>{titulo}</strong> {ganadores.map((j) => j.nombre).join(' y ')}: {motivo}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="fila">
        <button type="button" className="principal" onClick={onRevancha}>Revancha</button>
        <button type="button" className="secundario" onClick={onSalir}>Cambiar jugadores</button>
      </div>
    </>
  );
}
