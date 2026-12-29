# Plan de Desarrollo Futuro para CARGO

Este documento describe los siguientes pasos y posibles direcciones para el desarrollo del juego CARGO.

## Estado Actual

Actualmente, CARGO es un prototipo funcional con las siguientes características:
- Un motor de juego de puzzles (Sokoban) robusto.
- Estética minimalista y clara.
- Un sistema de niveles externos (`levels.js`) que permite añadir contenido fácilmente.
- Guardado de progreso y sistema de estrellas basado en movimientos óptimos.
- Un modo editor oculto para la creación y validación de niveles.

## Fase 1: Expansión de Contenido (Corto Plazo)

El siguiente paso es poblar el juego con una gran cantidad de niveles bien diseñados.

1.  **Creación de 100 Niveles Base:**
    - Utilizar el **Modo Editor** (activado con la palabra `editor`) para diseñar visualmente una base de 100 niveles.
    - Añadir los diseños al archivo `levels.js`, ajustando el `optimalMoves` para cada uno.

2.  **Curva de Dificultad:**
    - Ordenar los niveles en `levels.js` para crear una curva de dificultad suave, empezando con niveles muy fáciles y terminando con desafíos complejos.
    - Realizar pruebas de juego (playtesting) para ajustar el orden y los movimientos óptimos.

## Fase 2: Generador Procedural de Niveles (Mediano/Largo Plazo)

Esta es la característica más ambiciosa y emocionante. El objetivo es crear una cantidad casi infinita de puzzles.

### Concepto Técnico

Un generador de niveles de Sokoban no crea un nivel y luego intenta resolverlo. El enfoque más efectivo es **construir un nivel a partir de su solución**.

1.  **Punto de Partida:** Empezar con una cuadrícula vacía.
2.  **Trazar un Camino:** Generar un camino aleatorio para el jugador desde un punto A a un punto B (la futura meta).
3.  **Colocación Inversa de Cajas:** A lo largo de ese camino, colocar cajas en posiciones que *bloquearían* el camino. Luego, simular un **"empujón inverso"** para moverlas a su posición inicial. Este paso garantiza que la caja puede ser movida para despejar el camino.
4.  **Colocación de Elementos:**
    - La **Meta** se coloca en el punto final del camino del jugador.
    - El **Objetivo** se coloca en un punto accesible del camino generado.
    - El **Jugador** se coloca en el punto de inicio.
5.  **Complejidad Adicional:** Añadir paredes, cajas inamovibles y cajas adicionales que no forman parte de la solución para crear "ruido" y aumentar el desafío. Es crucial que estos elementos no rompan la solución ya garantizada.

Este método asegura por diseño que cada nivel generado tiene, al menos, una solución.

## Fase 3: Pulido y Características Adicionales

Una vez que el contenido y/o el generador estén listos, se puede mejorar la experiencia del jugador.

- **Sonido:** Añadir efectos de sonido minimalistas para el movimiento, empujar cajas, completar un nivel y ganar una estrella.
- **Mejoras de UI/UX:**
    - Animaciones más suaves para las transiciones de menú.
    - Un contador de "par" de movimientos en la pantalla de juego.
    - Posibilidad de deshacer un movimiento (Undo).
- **Power-Ups:** Implementar las ideas originales, como un power-up para mover una caja inamovible una vez.
- **Portabilidad:** Empaquetar el juego como una aplicación de escritorio (con Electron) o móvil (con CapacitorJS) para su distribución.