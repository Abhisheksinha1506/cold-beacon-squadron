/* Cold Beacon Squadron — canvas renderer.
   Pseudo-3D: world -> camera space (yaw/pitch/roll) -> perspective.
   Upgraded: nebula backdrop, glowing starfield, detailed capital
   ships / fighters / asteroids, engine plumes, bolt projectiles,
   and a glass-cockpit HUD. */
(function () {
  const GF = (window.GF = window.GF || {});
  const DATA = GF.DATA;
  const SIM = GF.SIM;
  const V3 = SIM.V3;
  const FWD = SIM.forward;
  const FX = window.FX;

  const W = 960, H = 540, FOCAL = 520;

  function project(cam, pos) {
    const f = FWD(cam.yaw, cam.pitch);
    const r = V3.norm({ x: -f.z, y: 0, z: f.x });
    const u = { x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x };
    const d = V3.sub(pos, cam.pos);
    const z = V3.dot(d, f);
    if (z < 1) return null;
    const x = V3.dot(d, r);
    const y = V3.dot(d, u);
    return { x: W / 2 + (x / z) * FOCAL, y: H / 2 - (y / z) * FOCAL, z, sx: x, sy: y };
  }

  // ---------- ship sprites (canvas-space, nose = -y) ----------
  function drawShip(ctx, p, ship, isPlayer, time) {
    const cls = ship.cls;
    const size = cls === "capital" ? 30 : cls === "rock" ? 22 : 14;
    const scale = FOCAL / Math.max(30, p.z);
    const s = Math.max(3, size * scale * 0.085);
    ctx.save();
    ctx.translate(p.x, p.y);
    if (isPlayer) ctx.rotate(ship.roll * 0.4);
    else ctx.rotate(Math.atan2(p.sx, -p.sy) * 0.15 + (ship.yaw || 0) * 0.1);
    const col = ship.faction === "player" ? "#4db2ff" : ship.cls === "rock" ? "#8a7a5a" : "#ff5a4d";
    const dim = Math.min(1, 300 / p.z);

    if (cls === "rock") {
      // asteroid: jagged rock with craters and rim light
      ctx.fillStyle = `rgba(60,50,35,${0.9 * dim})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + (ship.yaw || 0);
        const rr = s * (0.72 + 0.28 * Math.sin(i * 3.7 + (ship.yaw || 0) * 5));
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr * 0.85;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = col; ctx.globalAlpha = dim; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1;
      // craters
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.1, s * 0.22, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.25, s * 0.2, s * 0.15, 0, 7); ctx.fill();
      // rim light
      ctx.strokeStyle = "rgba(255,240,200,0.5)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.8, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
    } else if (cls === "capital") {
      // destroyer: layered hull, superstructure, turrets, engine row
      ctx.fillStyle = col + "2e";
      ctx.strokeStyle = col; ctx.globalAlpha = dim; ctx.lineWidth = 1.5;
      // hull
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.7); ctx.lineTo(s * 0.55, s * 0.35); ctx.lineTo(s * 1.0, s * 1.15);
      ctx.lineTo(s * 0.4, s * 0.95); ctx.lineTo(-s * 0.4, s * 0.95); ctx.lineTo(-s * 1.0, s * 1.15);
      ctx.lineTo(-s * 0.55, s * 0.35); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // deck line
      ctx.strokeStyle = col + "88"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-s * 0.8, s * 0.6); ctx.lineTo(s * 0.8, s * 0.6); ctx.stroke();
      // superstructure tower
      ctx.fillStyle = col + "55";
      ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.lineTo(s * 0.2, s * 0.9); ctx.lineTo(-s * 0.2, s * 0.9); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // turrets
      ctx.fillStyle = col + "aa";
      for (const tx of [-0.55, 0.55]) {
        ctx.beginPath(); ctx.arc(tx * s, s * 0.45, s * 0.12, 0, 7); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // running lights
      const bl = 0.5 + 0.5 * Math.sin(time * 6 + p.x);
      ctx.fillStyle = `rgba(255,80,60,${bl * dim})`;
      ctx.beginPath(); ctx.arc(-s * 0.95, s * 1.05, 1.6, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(80,255,120,${(1 - bl) * dim})`;
      ctx.beginPath(); ctx.arc(s * 0.95, s * 1.05, 1.6, 0, 7); ctx.fill();
    } else {
      // fighter/drone dart with wing accents
      ctx.fillStyle = col + "2e";
      ctx.strokeStyle = col; ctx.globalAlpha = dim; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.8); ctx.lineTo(s * 0.6, s * 0.6); ctx.lineTo(0, s * 0.3);
      ctx.lineTo(-s * 0.6, s * 0.6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // wing sweep detail
      ctx.strokeStyle = col + "77"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, -s * 0.9); ctx.lineTo(s * 0.45, s * 0.45); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.9); ctx.lineTo(-s * 0.45, s * 0.45); ctx.stroke();
      // cockpit dot
      ctx.fillStyle = "#bfe9ff"; ctx.globalAlpha = dim;
      ctx.beginPath(); ctx.arc(0, -s * 0.55, s * 0.1, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // engine glow / plume when thrusting
    if (ship.speed > 15 && cls !== "rock") {
      const fl = ship.afterburn ? 7 : 4;
      const eg = ctx.createRadialGradient(p.x, p.y + s * 1.3, 0, p.x, p.y + s * 1.3, fl + 4);
      eg.addColorStop(0, ship.afterburn ? "rgba(120,230,255,0.9)" : "rgba(255,150,60,0.8)");
      eg.addColorStop(1, "rgba(255,80,30,0)");
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(p.x, p.y + s * 1.3, fl + 4, 0, 7); ctx.fill();
    }
  }

  function bar(ctx, x, y, w, h, frac, color, label) {
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = "rgba(4,10,18,0.75)"; ctx.fill();
    const f = Math.max(0, Math.min(1, frac));
    if (f > 0) {
      roundRect(ctx, x, y, Math.max(h, w * f), h, h / 2);
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, lighten(color, 40)); g.addColorStop(1, color);
      ctx.fillStyle = g; ctx.fill();
    }
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace"; ctx.textAlign = "left";
    ctx.fillText(label, x + 5, y + h - 2);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function lighten(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, (n >> 16) + amt), g = Math.min(255, ((n >> 8) & 255) + amt), b = Math.min(255, (n & 255) + amt);
    return `rgb(${r},${g},${b})`;
  }

  function render(s, ctx) {
    const time = s.time || 0;
    if (s.screen !== "play" && s.screen !== "dead" && s.screen !== "victory" && s.screen !== "debrief") {
      drawMenu(s, ctx, time);
      return;
    }

    const cam = s.player;
    const shake = s.shake * 6;
    const ox = (Math.random() - 0.5) * shake, oy = (Math.random() - 0.5) * shake;

    // deep-space backdrop: nebula wash + vignette
    const neb = ctx.createRadialGradient(W * 0.3, H * 0.25, 60, W * 0.3, H * 0.25, W * 0.9);
    neb.addColorStop(0, "#0a1230"); neb.addColorStop(0.5, "#060a18"); neb.addColorStop(1, "#02040a");
    ctx.fillStyle = neb; ctx.fillRect(0, 0, W, H);
    // nebula tint blobs
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      const nx = W * (0.2 + i * 0.3), ny = H * (0.2 + (i % 2) * 0.5);
      const ng = ctx.createRadialGradient(nx, ny, 10, nx, ny, 220);
      ng.addColorStop(0, i === 1 ? "rgba(90,40,140,0.12)" : "rgba(30,80,140,0.12)");
      ng.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    // stars — twinkling, colored
    for (const st of s.stars) {
      const p = project(cam, st);
      if (!p) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 2 + (st.x || 0));
      ctx.globalAlpha = Math.min(1, 220 / p.z) * tw;
      ctx.fillStyle = st.c || "#cfe0ff";
      const sz = st.s * Math.min(2, 1 + 120 / p.z);
      ctx.fillRect(p.x + ox, p.y + oy, sz, sz);
      if (p.z < 300 && st.s > 1.4) { // bright star cross
        ctx.globalAlpha *= 0.4;
        ctx.fillRect(p.x + ox - sz * 2, p.y + oy, sz * 5, 1);
        ctx.fillRect(p.x + ox, p.y + oy - sz * 2, 1, sz * 5);
      }
    }
    ctx.globalAlpha = 1;

    // distant planet (fixed bearing — decorative)
    const planetDir = { x: 0.35, y: 0.2, z: -0.9 };
    const pd = V3.norm(planetDir);
    const ppos = V3.add(cam.pos, V3.scale(pd, 4000));
    const pp = project(cam, ppos);
    if (pp) {
      const pr = Math.min(90, FOCAL * 900 / pp.z);
      const pg = ctx.createRadialGradient(pp.x - pr * 0.4, pp.y - pr * 0.4, pr * 0.2, pp.x, pp.y, pr);
      pg.addColorStop(0, "#8fb8d8"); pg.addColorStop(0.6, "#4a6a94"); pg.addColorStop(1, "#1a2a44");
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(pp.x, pp.y, pr, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(160,200,240,0.4)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(pp.x, pp.y, pr * 1.5, pr * 0.35, -0.4, 0, 7); ctx.stroke();
    }

    // projectiles — glowing bolts with halo
    for (const pr of s.projectiles) {
      const p = project(cam, pr.pos);
      if (!p) continue;
      const tail = project(cam, V3.sub(pr.pos, V3.scale(V3.norm(pr.vel), 10)));
      const ex = tail ? tail.x : p.x, ey = tail ? tail.y : p.y - 8;
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 3; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.moveTo(p.x + ox, p.y + oy); ctx.lineTo(ex + ox, ey + oy); ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(p.x + ox, p.y + oy); ctx.lineTo(ex + ox, ey + oy); ctx.stroke();
      FX && FX.glow && FX.glow(ctx, p.x + ox, p.y + oy, 6, pr.color, 0.5);
    }

    // enemies sorted far->near
    const drawList = s.enemies.filter(e => e.alive)
      .map(e => ({ e, p: project(cam, e.pos) }))
      .filter(x => x.p)
      .sort((a, b) => b.p.z - a.p.z);
    for (const { e, p } of drawList) drawShip(ctx, p, e, false, time);

    // particles — additive glow
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const pt of s.particles) {
      const p = project(cam, pt.pos);
      if (!p) continue;
      const a = 1 - pt.t / pt.life;
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, pt.size * Math.min(3, 1 + 60 / p.z), 0, 7); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    drawPlayerFrame(ctx, s, time);
    drawHUD(s, ctx);
    drawOverlay(s, ctx);
  }

  function drawPlayerFrame(ctx, s, time) {
    // cockpit nose + roll indicator
    const cx = W / 2, cy = H / 2;
    ctx.strokeStyle = "rgba(77,178,255,0.5)"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 30); ctx.lineTo(cx, cy + 14); ctx.lineTo(cx + 16, cy + 30);
    ctx.stroke();
    // subtle canopy reflection arc
    ctx.strokeStyle = "rgba(77,178,255,0.2)";
    ctx.beginPath(); ctx.arc(cx, cy + 40, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.save();
    ctx.translate(cx, cy + 44); ctx.rotate(-s.player.roll * 0.5);
    ctx.strokeStyle = "#4db2ff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.stroke();
    ctx.fillStyle = "#4db2ff";
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(4, 2); ctx.lineTo(-4, 2); ctx.closePath(); ctx.fill();
    ctx.restore();
    // throttle shimmer at screen bottom when afterburning
    if (s.player.afterburn) {
      ctx.fillStyle = `rgba(102,224,255,${0.05 + 0.03 * Math.sin(time * 20)})`;
      ctx.fillRect(0, H - 60, W, 60);
    }
  }

  function drawHUD(s, ctx) {
    const p = s.player;
    // crosshair
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.5;
    ctx.strokeRect(W / 2 - 10, H / 2 - 10, 20, 20);
    ctx.beginPath();
    ctx.moveTo(W / 2 - 17, H / 2); ctx.lineTo(W / 2 - 10, H / 2);
    ctx.moveTo(W / 2 + 10, H / 2); ctx.lineTo(W / 2 + 17, H / 2);
    ctx.moveTo(W / 2, H / 2 - 17); ctx.lineTo(W / 2, H / 2 - 10);
    ctx.moveTo(W / 2, H / 2 + 10); ctx.lineTo(W / 2, H / 2 + 17);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 1.6, 0, 7); ctx.fill();

    // left column: hull/shield/armor/throttle
    const bx = 18, bw = 180;
    bar(ctx, bx, H - 128, bw, 13, p.hull / p.hullMax, "#ff5040", `HULL ${Math.ceil(p.hull)}`);
    bar(ctx, bx, H - 111, bw, 13, p.armor / p.armorMax, "#ffb040", `ARMOR ${Math.ceil(p.armor)}`);
    bar(ctx, bx, H - 94, bw, 13, p.shield / p.shieldMax, "#40c0ff", `SHIELD ${Math.ceil(p.shield)}`);
    bar(ctx, bx, H - 72, bw, 11, p.throttle / 100, p.afterburn ? "#66e0ff" : "#40ff90", `THR ${Math.round(p.throttle)}${p.afterburn ? " AB" : ""}`);

    // right column: weapons + target
    const wx = W - 200;
    const wi = p.wpnIdx % p.weapons.length;
    const wname = DATA.weapons[p.weapons[wi]].name;
    ctx.fillStyle = "#fff"; ctx.font = "bold 12px monospace";
    ctx.fillText("WPN-A: " + wname, wx, 40);
    ctx.fillStyle = "#9cf"; ctx.font = "11px monospace";
    ctx.fillText("WPN-B: " + DATA.weapons[p.weapons[(wi + 1) % p.weapons.length]].name, wx, 56);
    const ammo = p.ammo[p.weapons[(wi + 1) % p.weapons.length]];
    if (ammo !== undefined) ctx.fillText("MISSILES: " + ammo, wx, 72);
    if (s.target && s.target.alive) {
      const tp = project(cam, s.target.pos);
      ctx.fillStyle = "#ffd040"; ctx.font = "bold 12px monospace";
      ctx.fillText(`TARGET: ${s.target.name}`, wx, 98);
      if (tp) {
        ctx.strokeStyle = "#ffd040"; ctx.lineWidth = 1.5;
        roundRect(ctx, tp.x - 16, tp.y - 12, 32, 24, 4); ctx.stroke();
        const d = V3.dist(p.pos, s.target.pos);
        ctx.font = "10px monospace";
        ctx.fillText(`${Math.round(d)}m`, tp.x - 16, tp.y - 16);
      }
    } else {
      ctx.fillStyle = "#667"; ctx.font = "11px monospace";
      ctx.fillText("TARGET: none (T)", wx, 98);
    }

    // top center: mission strip
    ctx.fillStyle = "rgba(4,10,18,0.6)"; roundRect(ctx, W / 2 - 220, 10, 440, 40, 8); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 15px monospace"; ctx.textAlign = "center";
    ctx.fillText(`SCORE ${s.score}`, W / 2, 28);
    ctx.fillStyle = "#9cf"; ctx.font = "11px monospace";
    ctx.fillText(`${s.mission.name} — wave ${s.waveIdx + 1}/${s.mission.waves.length} — hostiles ${SIM.aliveEnemies(s).length}`, W / 2, 46);
    ctx.textAlign = "left";

    // speed readout bottom-right
    ctx.fillStyle = "#fff"; ctx.font = "bold 24px monospace"; ctx.textAlign = "right";
    ctx.fillText(`${Math.round(p.speed * 3.6)}`, W - 22, H - 34);
    ctx.font = "10px monospace"; ctx.fillStyle = "#9cf";
    ctx.fillText("km/h", W - 22, H - 18);
    ctx.textAlign = "left";

    // message line
    if (s.msg) {
      ctx.fillStyle = "#ffe9a0"; ctx.font = "bold 12px monospace"; ctx.textAlign = "center";
      ctx.fillText(s.msg, W / 2, H - 12);
      ctx.textAlign = "left";
    }

    // hit marker
    if (s.stats.hits > (s._lastHits || 0)) {
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 7, H / 2 - 7); ctx.lineTo(W / 2 + 7, H / 2 + 7);
      ctx.moveTo(W / 2 + 7, H / 2 - 7); ctx.lineTo(W / 2 - 7, H / 2 + 7);
      ctx.stroke();
    }
    s._lastHits = s.stats.hits;
  }

  function drawOverlay(s, ctx) {
    if (!["dead", "victory", "debrief"].includes(s.screen)) return;
    ctx.fillStyle = "rgba(2,4,10,0.7)"; ctx.fillRect(0, 0, W, H);
    const col = s.screen === "dead" ? "#ff5040" : "#7fd4ff";
    ctx.fillStyle = col; ctx.font = "bold 36px monospace"; ctx.textAlign = "center";
    ctx.fillText(s.screen === "dead" ? "SHIP DESTROYED" : s.screen === "victory" ? "VICTORY" : "MISSION COMPLETE", W / 2, H / 2 - 60);
    // panel
    roundRect(ctx, W / 2 - 260, H / 2 - 44, 520, 140, 12);
    ctx.fillStyle = "rgba(8,14,26,0.9)"; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "15px monospace";
    ctx.fillText(s.msg, W / 2, H / 2 - 16);
    ctx.fillStyle = "#9cf"; ctx.font = "13px monospace";
    ctx.fillText(`Score: ${s.score}  —  Kills: ${s.kills}  —  Accuracy: ${s.stats.shots ? Math.round(100 * s.stats.hits / s.stats.shots) : 0}%`, W / 2, H / 2 + 14);
    ctx.fillStyle = "#ffe9a0"; ctx.font = "bold 13px monospace";
    ctx.fillText(s.screen === "dead" ? "ENTER — retry mission   ESC — menu"
      : s.screen === "debrief" ? "ENTER — next mission   ESC — menu"
      : "ENTER — fly again   ESC — menu", W / 2, H / 2 + 44);
    ctx.textAlign = "left";
  }

  function drawMenu(s, ctx, time) {
    // deep space backdrop
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#050a1e"); g.addColorStop(1, "#0a1230");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const ng = ctx.createRadialGradient(W * 0.7, H * 0.3, 10, W * 0.7, H * 0.3, 300);
    ng.addColorStop(0, "rgba(60,40,120,0.25)"); ng.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // starfield
    for (const st of s.stars) {
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + (st.x || 0));
      ctx.globalAlpha = Math.min(1, 200 / Math.max(40, st.z || 100)) * tw;
      ctx.fillStyle = st.c || "#cfe0ff";
      ctx.fillRect(st.x, (st.y || 0) % H, st.s, st.s);
    }
    ctx.globalAlpha = 1;
    // aurora horizon line
    ctx.fillStyle = "rgba(60,220,180,0.06)";
    ctx.beginPath();
    ctx.moveTo(0, H * 0.72);
    for (let x = 0; x <= W; x += 30)
      ctx.lineTo(x, H * 0.72 + Math.sin(x * 0.015 + time) * 18);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    ctx.textAlign = "center";
    // emblem
    ctx.strokeStyle = "#4db2ff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(W / 2, 92, 34, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, 92, 22, 0, 7); ctx.stroke();
    ctx.fillStyle = "#4db2ff";
    ctx.beginPath(); ctx.moveTo(W / 2, 70); ctx.lineTo(W / 2 + 12, 98); ctx.lineTo(W / 2 - 12, 98); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#4db2ff"; ctx.font = "bold 42px monospace";
    ctx.fillText("COLD BEACON SQUADRON", W / 2, 170);
    ctx.fillStyle = "#ff5a4d"; ctx.font = "bold 24px monospace";
    ctx.fillText("THREE-MISSION TOUR", W / 2, 206);
    ctx.fillStyle = "#9cf"; ctx.font = "13px monospace";
    ctx.fillText("Three missions. One frozen frontier.", W / 2, 238);

    if (s.screen === "title") {
      const pulse = 0.6 + 0.4 * Math.sin(time * 4);
      ctx.fillStyle = `rgba(255,233,160,${pulse})`; ctx.font = "bold 17px monospace";
      ctx.fillText("ENTER — launch", W / 2, 320);
      ctx.fillStyle = "#667"; ctx.font = "11px monospace";
      ctx.fillText("Beacon Coalition vs HIVE Swarm — 3 missions", W / 2, 352);
    } else if (s.screen === "brief") {
      const m = DATA.missions[s.missionIdx];
      roundRect(ctx, W / 2 - 300, 210, 600, 220, 12);
      ctx.fillStyle = "rgba(8,14,26,0.85)"; ctx.fill();
      ctx.strokeStyle = "#4db2ff"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 20px monospace";
      ctx.fillText(m.name, W / 2, 248);
      ctx.fillStyle = "#9cf"; ctx.font = "13px monospace";
      const total = m.waves.reduce((a, w) => a + (w.fighters || 0) + (w.drones || 0) + (w.destroyer || 0), 0);
      ctx.fillText(`${m.waves.length} waves — ${total} hostiles`, W / 2, 276);
      ctx.fillStyle = "#cfe0ff"; ctx.font = "12px monospace";
      ctx.fillText("W/S throttle · ↑↓ pitch · ←→ yaw · PAD 7/9 bank", W / 2, 316);
      ctx.fillText("CTRL laser · SPACE missiles · T target · X weapon · SHIFT afterburn", W / 2, 338);
      ctx.fillStyle = "#ffe9a0"; ctx.font = "bold 15px monospace";
      ctx.fillText("ENTER — engage", W / 2, 388);
    }
    ctx.textAlign = "left";
  }

  GF.RENDER = { render, W, H };
  if (typeof module !== "undefined" && module.exports) module.exports = GF.RENDER;
})();
