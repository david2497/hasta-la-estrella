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

Las fichas reaccionan a lo que pasa (beben, festejan, vuelan con la bomba, se ríen o se enojan con un robo) y se van poniendo rojas con los sorbos. Quién hace qué se decide en `animosDe`, en [src/vista.ts](src/vista.ts); cómo se mueve, en `vivir`, en [src/escena/fichas.ts](src/escena/fichas.ts).

## El tablero en 3D

El árbol se dibuja con [Three.js](https://threejs.org) y todas las figuras están hechas con código, en [src/escena](src/escena). La calidad baja sola si el equipo no alcanza. Si el dispositivo no soporta 3D, un aviso ofrece reintentar y la partida sigue sin tablero, con el panel y el marcador. «Pausar» detiene la nieve y las luces, y el movimiento reducido del sistema se respeta desde el inicio.

## Colores

Los de las casillas y personajes están en [src/dibujos.ts](src/dibujos.ts); los de las pantallas, al inicio de [src/estilos.css](src/estilos.css) y en las reglas `data-fase` de `.etiqueta`.

## Sonido

Los efectos se generan con código en [src/sonido.ts](src/sonido.ts); no hay archivos de audio. El botón de la bocina los silencia y lo recuerda.

## Agregar sus propias preguntas

Todo el texto está en [src/contenido.ts](src/contenido.ts). La lista `NOSOTROS` es para las anécdotas del grupo; la categoría aparece sola cuando tiene al menos una pregunta. En cada pregunta, la primera opción es la correcta.

Hay 30 segundos para responder; se cambian con `SEGUNDOS_PREGUNTA`, en [src/reglas.ts](src/reglas.ts).

Los temas de la bomba están en `TEMAS_BOMBA` y las ideas de reglas del Grinch en `IDEAS_REGLA`, en el mismo archivo.

Si cambian la cantidad de preguntas, la partida guardada se descarta.

## Comprobar

```powershell
npm test
npm run build
```

## Publicar

El juego está en https://david2497.github.io/hasta-la-estrella/. Cada cambio que llega a `main` se prueba y se publica solo ([publicar.yml](.github/workflows/publicar.yml)); si un test falla, queda en línea la versión anterior.

El repositorio y la página son públicos: cualquiera puede leer las preguntas y sus respuestas.
