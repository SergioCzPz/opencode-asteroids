# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales y tipos de asteroides únicos como la estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción                                            |
| --------- | ------------------------------------------------- |
| `←` `→`   | Rotar nave (en el menú de skins, cambiar de skin) |
| `↑`       | Propulsar                                         |
| `Espacio` | Disparar (en el menú, confirmar skin y empezar)   |

## Puntuación

| Asteroide      | Puntos |
| -------------- | ------ |
| Grande         | 20     |
| Mediano        | 50     |
| Pequeño        | 100    |
| Estrella fugaz | 150    |

La skin **Morada** otorga el doble de puntos por cada asteroide destruido con las balas (incluida la estrella fugaz).

## Power-ups

| Power-up       | Efecto                                                | Duración | Cómo obtenerlo                      |
| -------------- | ----------------------------------------------------- | -------- | ----------------------------------- |
| Velocidad      | Empuje de la nave ×2                                  | 5 s      | Recoger el ítem al pasar por encima |
| Triple disparo | Dispara 3 balas en paralelo                           | 5 s      | Recoger el ítem al pasar por encima |
| Escudo         | Inmunidad a impactos; absorbe asteroides (sin puntos) | 8 s      | Recoger el ítem al pasar por encima |

El ítem de power-up aparece al azar en el campo, dura 10 s y se recoge pasando la nave por encima (las balas lo ignoran). Al activarse, el HUD muestra una línea con el nombre del power-up, los segundos restantes y una barra que se vacía con el tiempo. Recoger otro ítem mientras está activo reinicia el contador; morir lo cancela.

El **escudo** se dibuja como un anillo cian giratorio alrededor de la nave. Mientras está activo, la nave no muere al colisionar con asteroides: el asteroide que la alcanza se destruye sin otorgar puntos y el anillo destella en blanco. Está pensado para que futuros proyectiles enemigos también consulten `ship.shield` antes de dañar a la nave.

Los power-ups se definen de forma declarativa en `POWERUP_DEFS` dentro de `game.js`, con su disparador, duración y modificadores. Agregar uno nuevo no requiere tocar la lógica principal del juego; si su disparador es `pickupCollected`, aparecerá automáticamente como ítem recogible.

## Skins

Todas las skins están disponibles desde el inicio. Por regla general solo cambian la apariencia de la nave; la excepción es **Morada**, que además es del doble de tamaño (visual y de colisión) y otorga puntos dobles. Al abrir el juego (y al volver al menú tras un game over) se muestra el menú de selección: se elige con `←` `→` y se confirma con `Espacio` para comenzar la partida. La skin elegida se recuerda entre sesiones mediante `localStorage` y el HUD muestra la skin equipada.

| Skin     | Apariencia                         |
| -------- | ---------------------------------- |
| Clásica  | Triángulo blanco                   |
| Neón     | Contorno cian con brillo           |
| Retro    | Triángulo naranja/rojo con detalle |
| Fantasma | Contorno punteado                  |
| Morada   | Nave morada 2× (tamaño, colisión y puntos ×2) |

Las skins se definen de forma declarativa en `SKIN_DEFS` dentro de `game.js`: agregar una nueva solo requiere añadir su entrada con `label` y `draw(ctx, ship)`. Opcionalmente acepta `scale` (escala visual y de colisión, por defecto 1) y `scoreMultiplier` (multiplicador de puntos, por defecto 1).

## Características

- Menú de skins al inicio: 5 apariencias de nave seleccionables con `←` `→` y `Espacio`
- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Estrella fugaz: aparece cada 12–20 s (la primera a los ~8 s), cruza el campo y desaparece si no se destruye
- Ítem de power-up: aparece al azar cada 12–20 s (el primero a los ~8 s), permanece 10 s en el campo y se recoge pasando por encima
- Power-up **velocidad**: al recoger el ítem, la nave propulsa al doble durante 5 s con temporizador y barra en el HUD
- Power-up **triple disparo**: al recoger el ítem, cada disparo emite 3 balas paralelas durante 5 s con temporizador y barra en el HUD
- Power-up **escudo**: al recoger el ítem, la nave queda protegida 8 s contra impactos; absorbe asteroides sin puntos y muestra un anillo cian a su alrededor
- Sistema de power-ups extensible: se agregan como entradas declarativas en `POWERUP_DEFS`
- Sistema de skins extensible: se agregan como entradas declarativas en `SKIN_DEFS`
