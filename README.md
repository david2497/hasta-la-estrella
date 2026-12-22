# Hasta la estrella

Juego de tablero navideño para 2 a 8 personas en una sola pantalla (TV, laptop o celular). Nada sale del navegador: no hay servidor, cuentas ni base de datos.

## Jugar en esta computadora

```powershell
npm install
npm run dev
```

## Agregar sus propias preguntas

Todo el texto está en [src/contenido.ts](src/contenido.ts). La lista `NOSOTROS` es para las anécdotas del grupo; la categoría aparece sola cuando tiene al menos una pregunta. En cada pregunta, la primera opción es la correcta.

Si cambian la cantidad de preguntas, la partida guardada se descarta.

## Comprobar

```powershell
npm test
npm run build
```

## Publicar

El juego está en https://david2497.github.io/hasta-la-estrella/. Cada cambio que llega a `main` se prueba y se publica solo ([publicar.yml](.github/workflows/publicar.yml)); si un test falla, queda en línea la versión anterior.

El repositorio y la página son públicos: cualquiera puede leer las preguntas y sus respuestas.
