# Plan de desarrollo de CARGO

## Estado actual

CARGO es un juego jugable en el navegador, sin dependencias:

- Motor de puzzles en tablero 10×10.
- 250 niveles. Los grupos Flechas, Hielo y Cintas usan cajas de un sentido, hielo, cintas y puertas.
- Tres objetivos: llevar la carga, colocar cajas, o ambas cosas.
- Estrellas según el mínimo real de movimientos de cada nivel.
- Interfaz pensada primero para el teléfono, con pad, swipe y botón para silenciar.
- Historial de cambios en `CHANGELOG.md`, del más reciente al más antiguo.
- Publicado en GitHub Pages: https://grupo-kiss.github.io/cargo/

## Hecho en esta revisión

- El juego usa cajas que solo se mueven en una dirección, hielo, cintas y puertas de un sentido.
- Se sumaron 50 niveles nuevos. Cada mínimo se midió con el motor actual antes de publicarlo.
- La pantalla prioriza el teléfono: tablero adaptable, botones grandes y leyenda de los objetos nuevos.
- El sonido se puede silenciar y esa elección queda guardada.
- README, este plan y el changelog describen la versión actual.

## Próximos pasos posibles

1. Seguir midiendo el mínimo de cualquier puzzle nuevo antes de publicarlo.
2. Sumar niveles nuevos en los grupos de mecánicas especiales.
