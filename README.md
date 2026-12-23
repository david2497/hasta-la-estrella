# Hasta la estrella

Juego de tablero navideño para 2 a 8 personas en una sola pantalla (TV, laptop o celular). Nada sale del navegador: no hay servidor, cuentas ni base de datos.

El camino cruza un pueblo y sube por el árbol. Cada llegada a la punta da una estrella y se vuelve a subir; a la hora de juego empieza la última subida y gana quien tenga más estrellas. Está pensado para 5 o 6 personas: con 2 o 3 a cada quien le tocan bastantes más sorbos. La duración y el tamaño del tablero están al inicio de [src/reglas.ts](src/reglas.ts).

## Jugar en esta computadora

```powershell
npm install
npm run dev
```

## Los personajes

Cada quien elige el suyo al registrarse; solo cambia la apariencia, no hay ventajas. Los nombres y colores están en [src/dibujos.ts](src/dibujos.ts), las figuras en [src/escena/fichas.ts](src/escena/fichas.ts) y las caras en [src/caras.tsx](src/caras.tsx), siempre en el mismo orden.

## El tablero en 3D

El árbol se dibuja con [Three.js](https://threejs.org) y todas las figuras están hechas con código, en [src/escena](src/escena). La calidad baja sola si el equipo no alcanza. Si el dispositivo no soporta 3D, o alguien pulsa «Ver en 2D», se usa el tablero plano. «Pausar» detiene la nieve y las luces, y el movimiento reducido del sistema se respeta desde el inicio.

## Sonido

Los efectos se generan con código en [src/sonido.ts](src/sonido.ts); no hay archivos de audio. El botón de la bocina los silencia y lo recuerda.

## Agregar sus propias preguntas

Todo el texto está en [src/contenido.ts](src/contenido.ts). La lista `NOSOTROS` es para las anécdotas del grupo; la categoría aparece sola cuando tiene al menos una pregunta. En cada pregunta, la primera opción es la correcta.

Los temas de la bomba están en `TEMAS_BOMBA`, en el mismo archivo.

Si cambian la cantidad de preguntas, la partida guardada se descarta.

## Comprobar

```powershell
npm test
npm run build
```

## Publicar

El juego está en https://david2497.github.io/hasta-la-estrella/. Cada cambio que llega a `main` se prueba y se publica solo ([publicar.yml](.github/workflows/publicar.yml)); si un test falla, queda en línea la versión anterior.

El repositorio y la página son públicos: cualquiera puede leer las preguntas y sus respuestas.
