let ctx,
  out,
  nodes = {},
  lastGas = 0,
  next = 0,
  noise;
export function start() {
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  out = ctx.createGain();
  out.gain.value = 0.34;
  out.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  let buf = noise.getChannelData(0);
  for (let i = 0; i < buf.length; i++) buf[i] = Math.random() * 2 - 1;
  for (let [name, type] of Object.entries({
    low: "triangle",
    fire: "sawtooth",
    pipe: "square",
    air: "noise",
    turbo: "sine",
    skid: "noise",
  })) {
    let src =
        type === "noise" ? ctx.createBufferSource() : ctx.createOscillator(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter();
    if (type === "noise") {
      src.buffer = noise;
      src.loop = true;
      f.type = "bandpass";
      f.Q.value = name === "skid" ? 12 : 2;
    } else src.type = type;
    g.gain.value = 0;
    src.connect(f).connect(g).connect(out);
    src.start();
    nodes[name] = { g, f, src };
  }
  ctx.resume();
}
function burst(f, v, d, delay = 0) {
  let s = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay;
  s.buffer = noise;
  filter.frequency.value = f;
  filter.Q.value = 5;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(filter).connect(g).connect(out);
  s.start(t);
  s.stop(t + d);
}
export function audio(a, k, paused) {
  if (!ctx) return;
  let t = ctx.currentTime,
    c = a.c,
    g = k.gas,
    r = (a.rpm * c.cylinders) / 120,
    vol = a.cut ? 0.06 : 0.25 + 0.65 * g;
  out.gain.setTargetAtTime(paused ? 0 : 0.36, t, 0.025);
  function set(name, hz, v, f) {
    let n = nodes[name];
    if (n.src.frequency) n.src.frequency.setTargetAtTime(hz, t, 0.014);
    n.f.frequency.setTargetAtTime(f, t, 0.02);
    n.g.gain.setTargetAtTime(v, t, 0.017);
  }
  set("low", r / 2, 0.55 * vol, 450);
  set("fire", r, vol * 0.37, 260 + 3 * r + c.cam);
  set(
    "pipe",
    r * 2,
    vol * (c.exhaust === "Varex" ? 0.06 : c.exhaust === "Headers" ? 0.18 : 0.3),
    720 + r,
  );
  set("air", 0, g * (c.intake === "ITB" ? 0.52 : 0.28), 550 + r * 4);
  set("turbo", 950 + a.boost * 1360, a.boost * 0.055, 4200);
  let slip = Math.max(
    ...a.w.map((w) => Math.abs(w.alpha) + 0.4 * Math.abs(w.slip)),
  );
  set(
    "skid",
    0,
    Math.min(0.85, Math.max(0, slip - 0.14) * 1.4) * Math.min(1, a.speed / 4),
    1760 + Math.sin(t * 78) * 145,
  );
  if (lastGas > 0.5 && g < 0.3) {
    if (a.boost > 0.18)
      for (let i = 0; i < 5; i++)
        burst(2800 - i * 250, 0.95 - i * 0.17, 0.105, i * 0.074);
    if (c.pops && a.rpm > 3500) burst(560, 2, 0.18);
  }
  if (t > next && (a.hit > 0.16 || a.bump > 0.3 || a.cut)) {
    if (a.hit > 0.16) burst(3100, a.hit * 1.6, 0.32);
    burst(a.cut ? 750 : 185, a.cut ? 0.24 : 2, 0.22);
    next = t + 0.13;
  }
  lastGas = g;
}
