# Plan de desarrollo de CARGO

## Estado actual

CARGO es un juego jugable en el navegador, sin dependencias:

- Motor de puzzles en tablero 10×10, con empuje de cajas al estilo Sokoban.
- 30 niveles en tres grupos: Area Inicial, Area MOROGAME y El tiempo corre...
- Tres objetivos: llevar la carga, colocar cajas, o ambas cosas.
- Estrellas según el mínimo real de movimientos de cada nivel.
- Guardado de progreso, deshacer, swipe y pad táctil.
- Modo editor oculto para diseñar y probar niveles.

## Hecho en esta revisión

- `optimalMoves` quedó igual al mínimo de cada nivel.
- Los niveles AMBOS exigen recoger el objetivo y llevarlo a la meta.
- CGO24 tiene 40 segundos: el recorrido mínimo es de 25 movimientos.
- README, título de la página y este plan describen el juego actual.

## Próximos pasos posibles

1. **Más niveles.** Sumar puzzles nuevos con el editor y volver a medir el mínimo antes de publicarlos.
2. **Curva de dificultad.** Reordenar niveles si el salto entre grupos se siente brusco.
3. **Pulido.** Sonido mínimo, animación de movimiento y aviso cuando se acaba el tiempo.
4. **Publicación web.** Servir el juego como sitio estático, por ejemplo en GitHub Pages.
