import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { COLORES_CASILLA, TRAZOS } from '../dibujos.ts';
import type { TipoCasilla } from '../reglas.ts';

function pintar(ancho: number, alto: number, dibujar: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  dibujar(lienzo.getContext('2d')!);
  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  textura.anisotropy = 8;
  return textura;
}

/** Las texturas con letras necesitan la tipografía cargada antes de dibujarse. */
export const cargarLetras = () => Promise.all([
  document.fonts.load('31px Chango', '?'),
  document.fonts.load("750 40px 'Bricolage Grotesque Variable'", 'Ab'),
]);

export function texturaCasilla(tipo: TipoCasilla): CanvasTexture {
  return pintar(256, 256, (c) => {
    c.fillStyle = COLORES_CASILLA[tipo];
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = 'rgb(255 255 255 / 0.55)';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(128, 128, 111, 0, Math.PI * 2);
    c.stroke();
    c.translate(128, 128);
    c.scale(5.4, 5.4);
    c.fillStyle = c.strokeStyle = '#fff';
    if (tipo === 'pregunta') {
      c.font = '34px Chango';
      c.textAlign = 'center';
      c.fillText('?', 0, 12);
    } else {
      c.lineWidth = 3.4;
      c.lineCap = c.lineJoin = 'round';
      c.stroke(new Path2D(TRAZOS[tipo]));
    }
  });
}

export function texturaSiglas(siglas: string, color: string): CanvasTexture {
  return pintar(128, 128, (c) => {
    c.beginPath();
    c.arc(64, 64, 56, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.lineWidth = 9;
    c.strokeStyle = '#360a1b';
    c.stroke();
    c.fillStyle = '#360a1b';
    c.font = "750 54px 'Bricolage Grotesque Variable', sans-serif";
    c.textAlign = 'center';
    c.fillText(siglas, 64, 83);
  });
}

export function texturaDado(valor: number): CanvasTexture {
  const puntos: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [[-1, -1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  };
  return pintar(256, 256, (c) => {
    c.fillStyle = '#fffafa';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#c3163a';
    for (const [x, y] of puntos[valor]!) {
      c.beginPath();
      c.arc(128 + x * 62, 128 + y * 62, valor === 1 ? 34 : 25, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** Rayas de bastón de caramelo para los bordes de la ruta. */
export function texturaCaramelo(repeticiones: number): CanvasTexture {
  const textura = pintar(64, 64, (c) => {
    c.fillStyle = '#fffafa';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#d8213f';
    for (const x of [-64, 0, 64]) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 32, 0);
      c.lineTo(x + 96, 64);
      c.lineTo(x + 64, 64);
      c.fill();
    }
  });
  textura.wrapS = textura.wrapT = RepeatWrapping;
  textura.repeat.set(repeticiones, 1);
  return textura;
}

export function texturaBrillo(): CanvasTexture {
  return pintar(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgb(255 255 255 / 1)');
    g.addColorStop(0.25, 'rgb(255 255 255 / 0.45)');
    g.addColorStop(1, 'rgb(255 255 255 / 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
}
