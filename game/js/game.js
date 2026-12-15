/* Cold Beacon Squadron — input shell + main loop. */
(function () {
  const GF = (window.GF = window.GF || {});
  const SIM = GF.SIM, RENDER = GF.RENDER;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  let s = SIM.newGame(0);
  const keys = {};
  const DT = 1 / 60;

  const KEYMAP = {
    KeyW: "thrustUp", KeyS: "thrustDown",
    ArrowUp: "pitchUp", ArrowDown: "pitchDown",
    ArrowLeft: "yawLeft", ArrowRight: "yawRight",
    Numpad7: "bankLeft", Numpad9: "bankRight",
    Numpad0: "thr0", Numpad2: "thr20", Numpad3: "thr40",
    Numpad4: "thr60", Numpad5: "thr80", Numpad6: "thr100",
    PageUp: "thrUp", PageDown: "thrDown",
    ControlLeft: "fire1", Space: "fire2",
    KeyX: "cycleWpn", KeyT: "targetNext",
    ShiftLeft: "afterburn", ShiftRight: "afterburn",
    Enter: "enter", Escape: "esc",
  };
  window.addEventListener("keydown", (e) => {
    const k = KEYMAP[e.code];
    if (k) { keys[k] = true; e.preventDefault(); }
    if (e.code === "Enter") handleEnter();
    if (e.code === "Escape") handleEsc();
  });
  window.addEventListener("keyup", (e) => {
    const k = KEYMAP[e.code];
    if (k) keys[k] = false;
  });

  function handleEnter() {
    if (s.screen === "title") { s.screen = "brief"; }
    else if (s.screen === "brief") { SIM.startMission(s, s.missionIdx); }
    else if (s.screen === "debrief") {
      if (s.missionIdx < GF.DATA.missions.length - 1) {
        s = SIM.newGame(s.missionIdx + 1); s.screen = "brief";
      } else { s.screen = "title"; }
    } else if (s.screen === "dead") {
      s = SIM.newGame(s.missionIdx); s.screen = "brief";
    } else if (s.screen === "victory") { s = SIM.newGame(0); s.screen = "title"; }
  }
  function handleEsc() {
    if (s.screen !== "title") { s = SIM.newGame(0); s.screen = "title"; }
  }

  function input() {
    return {
      thrust: (keys.thrustUp ? 1 : 0) - (keys.thrustDown ? 1 : 0),
      throttleSet: keys.thr0 !== undefined && keys.thr0 ? 0
        : keys.thr20 ? 20 : keys.thr40 ? 40 : keys.thr60 ? 60
        : keys.thr80 ? 80 : keys.thr100 ? 100 : undefined,
      pitch: (keys.pitchDown ? 1 : 0) - (keys.pitchUp ? 1 : 0),
      yaw: (keys.yawRight ? 1 : 0) - (keys.yawLeft ? 1 : 0),
      bank: (keys.bankRight ? 1 : 0) - (keys.bankLeft ? 1 : 0),
      fire1: !!keys.fire1, fire2: !!keys.fire2,
      cycleWpn: !!keys.cycleWpn, targetNext: !!keys.targetNext,
      afterburn: !!keys.afterburn,
    };
  }
  // edge-triggered keys
  let prevCycle = false, prevTarget = false;
  function frame() {
    const inp = input();
    inp.cycleWpn = keys.cycleWpn && !prevCycle;
    inp.targetNext = keys.targetNext && !prevTarget;
    prevCycle = keys.cycleWpn; prevTarget = keys.targetNext;
    SIM.step(s, inp, DT);
    RENDER.render(s, ctx);
    requestAnimationFrame(frame);
  }
  // smooth throttle keys (PgUp/PgDn) handled via repeated steps
  setInterval(() => {
    if (keys.thrUp && s.player) s.player.throttle = Math.min(100, s.player.throttle + 10);
    if (keys.thrDown && s.player) s.player.throttle = Math.max(0, s.player.throttle - 10);
  }, 120);
  frame();
})();
