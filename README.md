# CARGO

Juego de puzzles 2D. En cada nivel hay que resolver un encargo en un tablero de 10×10: llevar una carga, acomodar cajas, o ambas cosas.

Jugalo en el navegador: [https://grupo-kiss.github.io/cargo/](https://grupo-kiss.github.io/cargo/)

## Cómo jugar

Hay 200 niveles en diez grupos, ordenados de menor a mayor dificultad: Aprendiz, Deposito, Carga pesada, Turno largo, Patio, Muelle, Bodega, Contrarreloj, Turno noche y Cierre.

Hay tres tipos de nivel:

- **Llevar objetivo:** recogé el círculo celeste y llevalo a la meta rayada.
- **Colocar cajas:** empujá las cajas de contorno amarillo hasta las metas marcadas con X.
- **Ambos:** colocá todas las cajas, recogé el objetivo y llevalo a la meta.

El punto blanco es el montacargas. Las cajas de contorno naranja no se pueden mover.

Controles:

- En escritorio, usá las **flechas del teclado**.
- En el teléfono, deslizá el dedo sobre el tablero o usá el pad de dirección.
- **Deshacer** o `Ctrl+Z` / `Cmd+Z` revierte el último movimiento.
- **Reiniciar** vuelve a empezar el nivel.
- **Sonido** activa o silencia los efectos.

Cada nivel tiene un número de movimientos óptimos. Si lo completás en esa cantidad o menos, ganás una estrella. Ese mínimo se midió de nuevo antes de publicar cada puzzle.

Los niveles de **Contrarreloj**, **Turno noche** y **Cierre** tienen un límite de tiempo. Cuando quedan 5 segundos el reloj avisa. Si se acaba, el juego lo indica y reinicia el nivel.

El progreso y las mejores marcas se guardan en el navegador.

## Cómo ejecutarlo

Abrí `index.html` en un navegador moderno, o serví la carpeta con cualquier servidor estático.

## Modo editor

Escribí `editor` en el teclado para activarlo.

- Movimiento libre a través de paredes y cajas.
- Clic en una casilla para teletransportarte.
- `Shift` + clic cambia el tipo de casilla.
- Después de armar un puzzle, medí el mínimo de movimientos antes de publicarlo.
