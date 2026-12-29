# Plan de desarrollo de CARGO

## Estado actual

CARGO es un juego jugable en el navegador, sin dependencias:

- Motor de puzzles en tablero 10×10, con empuje de cajas al estilo Sokoban.
- 200 niveles en diez grupos: Aprendiz, Deposito, Carga pesada, Turno largo, Patio, Muelle, Bodega, Contrarreloj, Turno noche y Cierre.
- Tres objetivos: llevar la carga, colocar cajas, o ambas cosas.
- Estrellas según el mínimo real de movimientos de cada nivel.
- Guardado de progreso, deshacer, swipe y pad táctil.
- Sonido mínimo, animación de movimiento y aviso cuando se acaba el tiempo.
- Modo editor oculto para diseñar y probar niveles.
- Publicado en GitHub Pages: https://grupo-kiss.github.io/cargo/

## Hecho en esta revisión

- Se sumaron 100 puzzles nuevos. Cada mínimo se midió antes de publicarlo.
- Los 200 niveles quedaron reordenados por dificultad creciente.
- Los relojes de los niveles con tiempo alcanzan para el recorrido mínimo.
- Si un nivel ya estaba completado, el siguiente queda desbloqueado al cargar el juego.

## Próximos pasos posibles

1. Sumar cajas que solo se mueven en una dirección y otros objetos de dificultad.
2. Seguir midiendo el mínimo de cualquier puzzle nuevo antes de publicarlo.
