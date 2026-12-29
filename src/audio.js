// All sound starts inside a user gesture, including on WebKit.
let ctx, node, output;
export function start() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  ctx = new Context({ latencyHint: "interactive" });
  ctx.resume();
  output = ctx.createGain();
  output.gain.value = 0.67;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -13;
  compressor.ratio.value = 5;
  output.connect(compressor).connect(ctx.destination);
  ctx.audioWorklet
    .addModule("./engine-worklet.js")
    .then(() => {
      node = new AudioWorkletNode(ctx, "piston", {
        numberOfInputs: 0,
        outputChannelCount: [1],
      });
      node.connect(output);
    })
    .catch((err) => console.warn("Ses modülü açılamadı", err));
}
export function audio(a, k, paused) {
  if (!node) return;
  const c = a.c;
  output.gain.setTargetAtTime(paused ? 0 : 0.68, ctx.currentTime, 0.04);
  node.port.postMessage({
    rpm: a.rpm,
    load: k.gas,
    cyl: c.cylinders,
    cam: c.cam,
    shift: a.shiftCount,
    boost: a.boost,
    induction: c.intake,
    exhaust: c.exhaust,
    down: c.downpipe,
    cut: a.cut,
    hard: c.hardcut,
    pop: a.flash,
    hit: a.hit,
    bump: a.bump,
    skid:
      Math.min(
        1,
        Math.max(
          ...a.w.map((w) => Math.abs(w.alpha) + 0.33 * Math.abs(w.slip)),
        ) - 0.14,
      ) * Math.min(1, a.speed / 5),
    roll: Math.min(1, a.speed / 42),
  });
}
