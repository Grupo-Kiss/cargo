# CARGO

Juego de puzzles 2D. En cada nivel hay que resolver un encargo en un tablero de 10×10: llevar una carga, acomodar cajas, o ambas cosas.

Jugalo en el navegador: [https://grupo-kiss.github.io/cargo/](https://grupo-kiss.github.io/cargo/)

El historial de cambios está en [CHANGELOG.md](CHANGELOG.md), del más reciente al más antiguo.

## Cómo jugar

Hay 250 niveles. Los primeros 200 usan las reglas clásicas. Los grupos **Flechas**, **Hielo** y **Cintas** suman objetos nuevos.

Hay tres tipos de nivel:

- **Llevar objetivo:** recogé el círculo celeste y llevalo a la meta rayada.
- **Colocar cajas:** empujá las cajas hasta las metas marcadas con X.
- **Ambos:** colocá todas las cajas, recogé el objetivo y llevalo a la meta.

Objetos:

- El punto blanco es el montacargas.
- Las cajas de contorno naranja no se pueden mover.
- Las cajas con flecha solo se empujan en esa dirección.
- En el hielo, el montacargas y las cajas se deslizan.
- Las cintas mueven lo que queda encima.
- Las puertas solo se cruzan en el sentido de la flecha.

Controles:

- En el teléfono, deslizá el dedo sobre el tablero o usá el pad.
- En escritorio, usá las flechas del teclado.
- **Deshacer** o `Ctrl+Z` / `Cmd+Z` revierte el último movimiento.
- **Reiniciar** vuelve a empezar el nivel.
- **Silenciar** corta el sonido. **Activar sonido** lo vuelve a encender.

Cada nivel tiene un mínimo de movimientos. Si lo completás en esa cantidad o menos, ganás una estrella. Ese mínimo se mide antes de publicar cada puzzle nuevo.

Algunos niveles tienen límite de tiempo. Cuando quedan 5 segundos el reloj avisa. Si se acaba, el juego lo indica y reinicia el nivel.

El progreso y las mejores marcas se guardan en el navegador.

## Cómo ejecutarlo

Abrí `index.html` en un navegador moderno, o serví la carpeta con cualquier servidor estático.

## Modo editor

Escribí `editor` en el teclado para activarlo.

- Movimiento libre a través de paredes y cajas.
- Clic en una casilla para teletransportarte.
- `Shift` + clic cambia el tipo de casilla.
- Después de armar un puzzle, medí el mínimo de movimientos antes de publicarlo.
