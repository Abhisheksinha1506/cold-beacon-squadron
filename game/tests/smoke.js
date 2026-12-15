/* Headless smoke test for the Cold Beacon Squadron sim. */
global.window = {};
require("../js/data.js");
require("../js/sim.js");
const SIM = global.window.GF.SIM;
const DATA = global.window.GF.DATA;
const DT = 1 / 60;
let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; console.log("  ok -", name); }
  else { fail++; console.log("  FAIL -", name); }
}
function step(s, inp, n) { for (let i = 0; i < (n || 1); i++) SIM.step(s, inp, DT); }

console.log("cold-beacon-squadron smoke test");

// 1. boot
const s = SIM.newGame(0);
ok("newGame boots on brief screen", s.screen === "brief" && s.player.alive);

// 2. start mission -> wave spawns
SIM.startMission(s, 0);
ok("mission starts with enemies", s.screen === "play" && SIM.aliveEnemies(s).length > 0);

// 3. player flies forward
const z0 = s.player.pos.z;
step(s, { throttleSet: 100 }, 120);
ok("throttle moves ship", s.player.speed > 20 && s.player.pos.z < z0 - 50);

// 4. steering changes heading
const yaw0 = s.player.yaw;
step(s, { yaw: 1 }, 60);
ok("yaw input turns ship", Math.abs(s.player.yaw - yaw0) > 0.2);

// 5. weapons fire and damage enemies
s.player.hull = 99999; s.player.shield = 99999; s.player.armor = 99999;
s.target = SIM.aliveEnemies(s)[0];
let shots0 = s.stats.shots;
step(s, { fire1: true, throttleSet: 60 }, 300);
ok("lasers fire projectiles", s.stats.shots > shots0);

// 6. kill an enemy directly -> score
const e = SIM.aliveEnemies(s)[0];
if (s.screen !== "play") { s.screen = "play"; s.player.alive = true; }
s.player.hull = 99999; s.player.shield = 99999; s.player.armor = 99999;
// place enemy 60m dead ahead (-z at yaw 0) and weaken it
s.player.yaw = 0; s.player.pitch = 0; s.player.throttle = 0;
e.pos = { x: s.player.pos.x, y: s.player.pos.y, z: s.player.pos.z - 60 };
e.hull = 5; e.shield = 0; e.armor = 0;
let guard = 0;
while (e.alive && guard++ < 600 && s.screen === "play") step(s, { fire1: true }, 1);
ok("enemy can be destroyed for score", !e.alive && s.score > 0);

// 7. player death -> dead screen
const p2 = SIM.newGame(0);
SIM.startMission(p2, 0);
p2.player.shield = 0; p2.player.armor = 0; p2.player.hull = 5;
// spawn a hostile right on top firing — easier: damage directly via projectile sim
// use enemy fire: teleport enemy ahead aimed
const foe = SIM.aliveEnemies(p2)[0];
foe.pos = { x: p2.player.pos.x, y: p2.player.pos.y, z: p2.player.pos.z - 40 };
guard = 0;
while (p2.screen === "play" && guard++ < 3600) step(p2, {}, 1);
ok("player can die -> dead screen", p2.screen === "dead");

// 8. mission completion path: weaken all hostiles, player snipes them
const s3 = SIM.newGame(0);
SIM.startMission(s3, 0);
guard = 0;
while (s3.screen === "play" && guard++ < 60000) {
  for (const e2 of s3.enemies) if (e2.alive && e2.cls !== "rock") { e2.hull = Math.min(e2.hull, 2); e2.shield = 0; e2.armor = 0; }
  s3.player.hull = s3.player.hullMax; s3.player.shield = s3.player.shieldMax;
  s3.target = SIM.aliveEnemies(s3)[0] || null;
  // aim at target each tick
  if (s3.target) {
    const to = { x: s3.target.pos.x - s3.player.pos.x, y: s3.target.pos.y - s3.player.pos.y, z: s3.target.pos.z - s3.player.pos.z };
    const l = Math.hypot(to.x, to.y, to.z) || 1;
    s3.player.yaw = Math.atan2(to.x / l, -to.z / l);
    s3.player.pitch = Math.asin(Math.max(-1, Math.min(1, to.y / l)));
  }
  step(s3, { fire1: true, fire2: true, throttleSet: 50 }, 10);
}
ok("mission can complete -> debrief", s3.screen === "debrief" || s3.screen === "victory");

// 9. stability: long idle run on mission 3
const s4 = SIM.newGame(2);
SIM.startMission(s4, 2);
guard = 0;
while (guard++ < 7200 && s4.screen === "play") step(s4, {}, 1);
ok("7200-frame stability no crash", true);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
