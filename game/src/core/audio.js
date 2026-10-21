// ───────────── 聲音：WebAudio 即時合成，不需要音檔 ─────────────
const Sound = (() => {
  let ctx = null, master, sfx, music, echo, nextT = 0, step = 0, lastMel = 72;
  const gain = (v, dest) => { const g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; };
  const now = () => ctx.currentTime;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = gain(Save.s.sound ? 0.9 : 0, ctx.destination);
    sfx = gain(0.8, master); music = gain(0.12, master);
    echo = ctx.createDelay(1); echo.delayTime.value = 0.25;
    const fb = gain(0.25); echo.connect(fb); fb.connect(echo);
    const wet = gain(0.35, sfx); echo.connect(wet);
    nextT = now() + 0.3;
    setInterval(schedule, 100);
  }
  function tone({ type = 'sine', f0 = 440, f1 = null, dur = 0.2, vol = 0.25, attack = 0.005, delay = 0, dest = null }) {
    if (!ctx) return;
    const t = now() + delay, o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== null) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  // 輕快的背景旋律（五聲音階）
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PROG = [[60, 64, 67], [65, 69, 72], [62, 65, 69], [67, 71, 74]], PENTA = [0, 2, 4, 7, 9];
  function schedule() {
    if (!ctx || !Save.s.sound) return;
    while (nextT < now() + 0.5) {
      const bar = Math.floor(step / 8) % 4, beat = step % 8, chord = PROG[bar], t = nextT - now();
      if (beat === 0 || beat === 4) tone({ type: 'triangle', f0: mtof(chord[0] - 12), dur: 1.2, vol: 0.16, attack: 0.02, delay: t, dest: music });
      if (Math.random() < 0.45) {
        let cand = [];
        for (let o = 60; o <= 84; o += 12) for (const p of PENTA) cand.push(o + p);
        cand = cand.filter((m) => Math.abs(m - lastMel) <= 5 && m !== lastMel);
        const m = beat === 0 ? chord[2] + 12 : pick(cand.length ? cand : [72]); lastMel = m;
        tone({ type: 'sine', f0: mtof(m), dur: 0.35, vol: 0.07, delay: t, dest: music });
      }
      nextT += 0.34; step++;
    }
  }
  const NOTES = [523.25, 659.25, 783.99, 1046.5];   // Do Mi Sol 高音Do：記憶小島四隻動物
  const fx = {
    click() { tone({ type: 'square', f0: 900, dur: 0.04, vol: 0.05 }); },
    pop() { tone({ type: 'sine', f0: 520, f1: 900, dur: 0.12, vol: 0.18 }); },
    back() { tone({ type: 'sine', f0: 700, f1: 380, dur: 0.12, vol: 0.14 }); },
    note(i) { tone({ type: 'triangle', f0: NOTES[i], dur: 0.45, vol: 0.28 }); tone({ type: 'sine', f0: NOTES[i] * 2, dur: 0.3, vol: 0.05 }); },
    ok() { [660, 880, 1320].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.18, vol: 0.16, delay: i * 0.08 })); },
    oops() { tone({ type: 'sine', f0: 420, f1: 300, dur: 0.25, vol: 0.14 }); },
    bump() { tone({ type: 'sine', f0: 140, f1: 60, dur: 0.25, vol: 0.3 }); },
    step() { tone({ type: 'sine', f0: 330, f1: 400, dur: 0.08, vol: 0.06 }); },
    turn() { tone({ type: 'sine', f0: 500, f1: 620, dur: 0.07, vol: 0.06 }); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.25, vol: 0.18, delay: i * 0.11, dest: echo })); },
    coin() { tone({ type: 'square', f0: 988, dur: 0.07, vol: 0.06 }); tone({ type: 'square', f0: 1319, dur: 0.3, vol: 0.06, delay: 0.07 }); },
    sparkle() { [1047, 1319, 1568, 2093].forEach((f, i) => tone({ type: 'sine', f0: f, dur: 0.4, vol: 0.06, delay: i * 0.06, dest: echo })); },
  };
  return {
    init,
    play(n, ...a) { if (ctx && Save.s.sound && fx[n]) try { fx[n](...a); } catch (e) { /* 忽略 */ } },
    toggle() { Save.s.sound = !Save.s.sound; Save.put(); if (ctx) master.gain.setTargetAtTime(Save.s.sound ? 0.9 : 0, now(), 0.05); nextT = ctx ? now() + 0.2 : 0; if (!Save.s.sound) Voice.stop(); return Save.s.sound; },
  };
})();

