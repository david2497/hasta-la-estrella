/*
 * Todos los sonidos se generan con Web Audio: no hay archivos que descargar.
 * El navegador solo deja sonar después de un clic o una tecla; lo que ocurra
 * antes se descarta, en vez de acumularse y sonar de golpe.
 */

export type Sonido =
  | 'dado' | 'paso' | 'ruleta' | 'carta' | 'acierto' | 'fallo' | 'brindis'
  | 'estrella' | 'trineo' | 'ultima' | 'final' | 'tic' | 'explosion';

let contexto: AudioContext | undefined;
let salida: GainNode;
let siseo: AudioBuffer;
let silencio = false;
const VOLUMEN = 0.6;
const ultimaVez = new Map<Sonido, number>();

function despertar(): void {
  if (!contexto) {
    try {
      contexto = new AudioContext();
    } catch {
      // Sin audio en este navegador: el juego funciona igual.
      return;
    }
    salida = contexto.createGain();
    salida.gain.value = silencio ? 0 : VOLUMEN;
    // Evita que varios sonidos juntos saturen las bocinas.
    salida.connect(contexto.createDynamicsCompressor()).connect(contexto.destination);
    siseo = contexto.createBuffer(1, contexto.sampleRate * 2, contexto.sampleRate);
    const muestras = siseo.getChannelData(0);
    for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1;
  }
  // Un teléfono lo suspende al bloquear la pantalla; el siguiente toque lo reanuda.
  if (contexto.state !== 'running') contexto.resume().catch(() => {});
}
addEventListener('click', despertar, true);
addEventListener('keydown', despertar, true);
// Al volver de otra aplicación o de la pantalla bloqueada.
document.addEventListener('visibilitychange', () => { if (contexto && !document.hidden) despertar(); });

export function silenciar(valor: boolean): void {
  silencio = valor;
  if (contexto) salida.gain.setTargetAtTime(valor ? 0 : VOLUMEN, contexto.currentTime, 0.02);
}

/** Volumen que sube de golpe y se apaga solo. */
function envolvente(inicio: number, dura: number, volumen: number, ataque: number): GainNode {
  const ganancia = contexto!.createGain();
  ganancia.gain.setValueAtTime(0.0001, inicio);
  ganancia.gain.exponentialRampToValueAtTime(volumen, inicio + ataque);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + dura);
  ganancia.connect(salida);
  return ganancia;
}

interface Nota { en?: number; dura: number; vol?: number; onda?: OscillatorType; hasta?: number; ataque?: number }

function nota(hz: number, { en = 0, dura, vol = 0.2, onda = 'sine', hasta, ataque = 0.006 }: Nota): void {
  const inicio = contexto!.currentTime + en;
  const oscilador = contexto!.createOscillator();
  oscilador.type = onda;
  oscilador.frequency.setValueAtTime(hz, inicio);
  if (hasta) oscilador.frequency.exponentialRampToValueAtTime(hasta, inicio + dura);
  oscilador.connect(envolvente(inicio, dura, vol, ataque));
  oscilador.start(inicio);
  oscilador.stop(inicio + dura);
}

interface Ruido { en?: number; dura: number; vol?: number; filtro: BiquadFilterType; hz: number; hasta?: number }

function ruido({ en = 0, dura, vol = 0.2, filtro, hz, hasta }: Ruido): void {
  const inicio = contexto!.currentTime + en;
  const fuente = contexto!.createBufferSource();
  fuente.buffer = siseo;
  const paso = contexto!.createBiquadFilter();
  paso.type = filtro;
  paso.frequency.setValueAtTime(hz, inicio);
  if (hasta) paso.frequency.exponentialRampToValueAtTime(hasta, inicio + dura);
  fuente.connect(paso).connect(envolvente(inicio, dura, vol, 0.004));
  fuente.start(inicio, Math.random() * 0.4);
  fuente.stop(inicio + dura);
}

function golpe(en: number, vol: number): void {
  ruido({ en, dura: 0.05, vol, filtro: 'bandpass', hz: 1700 });
  nota(300, { en, dura: 0.07, vol: vol * 0.8, onda: 'triangle', hasta: 150 });
}

function campana(hz: number, en: number, dura: number, vol: number): void {
  nota(hz, { en, dura, vol });
  nota(hz * 2.76, { en, dura: dura * 0.6, vol: vol * 0.4 });
  nota(hz * 5.4, { en, dura: dura * 0.3, vol: vol * 0.2 });
}

/** `dura` son los segundos de la animación que acompañan, en los que la tienen. */
const RECETAS: Record<Sonido, (dura: number) => void> = {
  dado(dura) {
    // Los rebotes se van juntando hasta el golpe final.
    const rebotes = dura < 0.5 ? 0 : 6;
    for (let i = 0; i < rebotes; i++) golpe(dura * (1 - (1 - i / rebotes) ** 1.6), 0.16 + i * 0.02);
    golpe(dura, 0.42);
  },
  paso() {
    nota(420, { dura: 0.11, vol: 0.16, onda: 'triangle', hasta: 760 });
  },
  ruleta(dura) {
    // Un chasquido por gajo, cada vez más separados, hasta que el disco casi se detiene.
    const gajos = dura < 0.5 ? 1 : 36;
    for (let i = 1; i <= gajos; i++) {
      ruido({ en: dura * 0.72 * (1 - (1 - i / gajos) ** (1 / 3)), dura: 0.03, vol: 0.32, filtro: 'bandpass', hz: 2600 });
    }
  },
  carta() {
    [784, 988, 1175, 1568].forEach((hz, i) => campana(hz, 0.4 + i * 0.07, 0.5, 0.1));
  },
  acierto() {
    [659, 880, 1319].forEach((hz, i) => nota(hz, { en: i * 0.09, dura: 0.32, vol: 0.17, onda: 'triangle' }));
  },
  fallo() {
    nota(220, { dura: 0.28, vol: 0.2, onda: 'triangle', hasta: 185 });
    nota(165, { en: 0.24, dura: 0.55, vol: 0.22, onda: 'triangle', hasta: 98 });
  },
  brindis() {
    campana(1960, 0.4, 0.9, 0.11);
    campana(2217, 0.43, 0.8, 0.09);
  },
  estrella() {
    [523, 659, 784, 1047].forEach((hz, i) => nota(hz, { en: i * 0.11, dura: 0.3, vol: 0.2, onda: 'triangle' }));
    for (const hz of [523, 784, 1047, 1319]) nota(hz, { en: 0.46, dura: 1.3, vol: 0.13, onda: 'triangle' });
    [2093, 2637, 3136].forEach((hz, i) => campana(hz, 0.55 + i * 0.12, 0.8, 0.05));
  },
  trineo(dura) {
    for (let en = 0; en < dura; en += 0.2) {
      ruido({ en, dura: 0.12, vol: 0.09, filtro: 'highpass', hz: 6500 });
      nota(3300, { en, dura: 0.12, vol: 0.03 });
    }
    nota(880, { dura, vol: 0.07, hasta: 262, ataque: 0.3 });
  },
  ultima() {
    for (const en of [0, 0.75, 1.5]) campana(392, en, 1.4, 0.24);
  },
  final() {
    [392, 523, 659, 784, 659, 784].forEach((hz, i) => nota(hz, { en: i * 0.13, dura: 0.28, vol: 0.2, onda: 'triangle' }));
    for (const hz of [523, 659, 784, 1047]) nota(hz, { en: 0.82, dura: 2, vol: 0.14, onda: 'triangle' });
    [1047, 1319, 1568, 2093, 2637].forEach((hz, i) => campana(hz, 0.95 + i * 0.13, 1, 0.06));
  },
  tic(dura) {
    ruido({ dura: 0.035, vol: 0.2, filtro: 'bandpass', hz: 2200 });
    nota(1000, { dura: 0.04, vol: 0.08, onda: 'triangle' });
    // La mecha además sisea entre un tictac y otro.
    if (dura) ruido({ dura, vol: 0.02, filtro: 'highpass', hz: 5000 });
  },
  explosion() {
    ruido({ dura: 1.5, vol: 0.9, filtro: 'lowpass', hz: 1800, hasta: 60 });
    nota(130, { dura: 0.9, vol: 0.7, hasta: 32 });
    ruido({ dura: 0.09, vol: 0.5, filtro: 'highpass', hz: 1500 });
  },
};

export function sonar(sonido: Sonido, dura = 0): void {
  if (!contexto || contexto.state !== 'running' || silencio) return;
  // Dos avisos casi a la vez del mismo suceso suenan una sola vez.
  if (contexto.currentTime - (ultimaVez.get(sonido) ?? -1) < 0.06) return;
  ultimaVez.set(sonido, contexto.currentTime);
  try {
    RECETAS[sonido](dura);
  } catch (error) {
    // Un sonido que falle no debe tumbar la partida.
    console.warn('No se pudo reproducir el sonido.', error);
  }
}
