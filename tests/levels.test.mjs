// Checks every mission can be won with the fuel it gives, and that par is fair.
// Loads the physics straight out of index.html (between "CORE START" and "CORE END"), so the test always runs the
// same code the game does. Run with:  node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const core = html.slice(html.indexOf("// CORE START"), html.indexOf("// CORE END"));
const api = new Function(`${core}; return { LEVELS, startState, step, outcome, predict, burnSize, starsFor, MAX_BURN, FLIGHT_LIMIT };`)();
const { LEVELS, startState, step, outcome, predict, burnSize, starsFor, MAX_BURN, FLIGHT_LIMIT } = api;

/**
 * Cheapest single burn that reaches the target: try every direction (1°) and size (2-unit steps), optionally after
 * coasting `wait` seconds first (orbit missions depend on when you burn). Only flights that arrive within maxT
 * seconds count: par is judged against a burn a player would actually try, not a 28-second drift.
 */
function cheapestBurn(level, waits = [0], maxT = FLIGHT_LIMIT) {
  let best = null;
  for (const wait of waits) {
    const s = startState(level);
    if (!s.docked) for (let t = 0; t < wait; t += 1 / 120) step(s, level.planets, 1 / 120);
    for (let dv = 2; dv <= Math.min(level.fuel, MAX_BURN); dv += 2) {
      if (best && dv >= best.dv) break;
      for (let deg = 0; deg < 360; deg += 1) {
        const a = (deg * Math.PI) / 180;
        const r = predict(level, { ...s, vx: s.vx + Math.cos(a) * dv, vy: s.vy + Math.sin(a) * dv }, maxT);
        if (r.end?.type === "target") { best = { dv, deg, wait, t: r.t }; break; }
      }
    }
  }
  return best;
}

for (const [i, level] of LEVELS.entries()) {
  test(`mission ${i + 1} "${level.name}" is winnable and par is fair`, () => {
    const orbit = Boolean(level.start.orbit);
    const best = cheapestBurn(level, orbit ? [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4] : [0], orbit ? 22 : 15);
    assert.ok(best, "no single burn reaches the target");
    console.log(`  #${i + 1} ${level.name}: cheapest ${best.dv} (par ${level.par}, fuel ${level.fuel}) at ${best.deg}°${orbit ? ` after ${best.wait}s` : ""}, arrives in ${best.t.toFixed(1)}s`);
    assert.ok(best.dv <= level.fuel, "needs more fuel than the mission gives");
    // Par should be reachable but not free: within 1.6x of the best single burn, and at least the best.
    assert.ok(level.par >= best.dv, `par ${level.par} is below the cheapest possible ${best.dv}`);
    assert.ok(level.par <= best.dv * 1.6 + 10, `par ${level.par} is too generous (cheapest ${best.dv})`);
  });
}

test("a docked ship stays put, an orbiting one keeps its orbit", () => {
  const l3 = LEVELS[2];
  const s = startState(l3);
  const p = l3.planets[0];
  const r0 = Math.hypot(s.x - p.x, s.y - p.y);
  for (let t = 0; t < 20; t += 1 / 240) step(s, l3.planets, 1 / 240);
  const r1 = Math.hypot(s.x - p.x, s.y - p.y);
  assert.ok(Math.abs(r1 - r0) / r0 < 0.02, `orbit drifted from ${r0} to ${r1}`);
  assert.equal(outcome(s, l3), null);
});

test("burn size is fine near zero and capped", () => {
  assert.equal(burnSize(4), 0);
  assert.ok(burnSize(40) < 12);
  assert.equal(burnSize(500), MAX_BURN);
  assert.deepEqual([starsFor(40, 50), starsFor(70, 50), starsFor(90, 50)], [3, 2, 1]);
});
