# Orbit Slingshot

A phone-first orbital mechanics puzzle game. Pull back from the ship and let go to burn the other way. Time freezes
while you aim, and a dotted line shows where the burn will take you (it turns green when it reaches the ring). Use
gravity to reach the target with as little Δv (fuel) as you can.

Everything is in one file, `index.html`: no build step and no dependencies.

## Layout

- `index.html` — the whole game.
  - First `<script>`, between `CORE START` and `CORE END`: physics and the mission list, with no DOM code.
  - Second `<script>`: input, drawing, the HUD and the cards.
- `tests/levels.test.mjs` — loads the core block from `index.html` and brute-forces every mission to prove it can be
  won with the fuel it gives, and that par is fair. Run it with `node --test tests/levels.test.mjs`.

## Physics

- World is 1000 × 1500 units, fitted to the screen. Planets are fixed.
- Gravity is `a = gm / r²` toward each planet. Integration is semi-implicit Euler at 240 steps per second.
- A circular orbit at radius r has speed `sqrt(gm / r)`.
- Burns are instant (impulsive). Δv shows as m/s at 10× the world units.
- The drag-to-burn mapping is squared, so short drags give fine control.

## Adding a mission

1. Add an entry to `LEVELS` in the core block.
2. Run the test. It prints the cheapest winning burn for each mission.
3. Set `par` a little above that number (the test requires par ≤ 1.6 × cheapest + 10).

## Ideas for later

- Moving moons (planets on rails)
- A limited-preview mode for experts
- A level editor
- Sound and particles
- Online leaderboards
