// Cylinder pressure pulses feed three damped pipe resonances.
// One phase cycle = 720 crank degrees. Delay and pole coefficients use the device rate.
class Piston extends AudioWorkletProcessor {
  constructor() {
    super();
    this.rpm = 930;
    this.cycle = 0;
    this.blow = 0;
    this.crash = 0;
    this.slam = 0;
    this.bang = 0;
    this.shift = 0;
    this.pressure = 0;
    this.turbo = 0;
    this.lp = 0;
    this.air = 0;
    this.gravel = 0;
    this.filters = Array.from({ length: 8 }, () => [0, 0, 0, 0, 0, 0]);
    this.port.onmessage = ({ data: p }) => {
      const old = this.p;
      if (old) {
        if (p.load < 0.27 && old.load > 0.44 && p.boost > 0.15)
          this.blow = Math.min(1, p.boost);
        if (p.shift !== old.shift && old.rpm > 2900 && old.load > 0.19)
          this.shift = p.induction === "Turbo" ? 1 : 0.34;
        if (p.pop > old.pop) this.bang = p.pop * 19;
        if (p.hit > old.hit + 0.05) this.crash = p.hit;
        if (p.bump > old.bump + 0.18) this.slam = p.bump;
      }
      this.p = p;
    };
  }
  resonate(i, x, f, bw) {
    const v = this.filters[i];
    if (v[4] !== f || v[5] !== bw) {
      let r = Math.exp((-Math.PI * bw) / sampleRate);
      v[2] = 2 * r * Math.cos((2 * Math.PI * f) / sampleRate);
      v[3] = r * r;
      v[4] = f;
      v[5] = bw;
    }
    let z = x + v[2] * v[0] - v[3] * v[1];
    v[1] = v[0];
    v[0] = z;
    return (z - v[1]) * (bw / sampleRate) * 3.14159;
  }
  process(inputs, outputs) {
    const s = outputs[0][0],
      p = this.p;
    if (!p) return true;
    let rate = 1 / sampleRate,
      cam = p.cam / 304,
      open =
        p.exhaust === "Düz boru" ? 1.28 : p.exhaust === "Varex" ? 0.61 : 0.95;
    const bass = p.cyl === 6 ? 83 : p.cyl === 8 ? 74 : 106;
    const decay = Math.exp(-rate * 570),
      drop = Math.exp(-rate * 20);
    for (let i = 0; i < s.length; i++) {
      this.rpm += (p.rpm - this.rpm) * rate * 52;
      let noise = Math.random() * 2 - 1;
      const prev = Math.floor(this.cycle * p.cyl);
      this.cycle = (this.cycle + (this.rpm * rate) / 120) % 1;
      const fire = Math.floor(this.cycle * p.cyl);
      if (fire !== prev && (!p.cut || (!p.hard && fire % 2))) {
        let variance =
          (fire % 2 ? -0.07 : 0.07) +
          noise * 0.044 +
          cam * (this.rpm < 1700 ? 0.47 : 0.07) * noise;
        this.pressure += (0.42 + 1.05 * p.load) * (1 + variance);
      }
      this.pressure *= decay;
      const pulse = this.pressure * (1 + noise * (0.1 + p.load * 0.1));
      const pop = (this.bang + this.shift * 0.75) * (noise + 0.23);
      const pipe = pulse + pop;
      let sound =
        (this.resonate(0, pipe, bass, 57) * 2.1 +
          this.resonate(1, pipe, p.cyl === 6 ? 176 : 218, 95) * 1.15 +
          this.resonate(2, pipe, 428, 145) * 0.57) *
        open;
      this.lp += (pipe - this.lp) * rate * (p.down ? 6800 : 3200);
      sound += this.lp * (p.down ? 0.45 : 0.24);
      this.air += (noise - this.air) * 0.17;
      sound +=
        this.resonate(3, this.air, 920, 480) *
        p.load *
        (p.induction === "ITB" ? 0.47 : 0.26);
      this.turbo = (this.turbo + rate * (1190 + 890 * p.boost)) % 1;
      sound += Math.sin(this.turbo * 6.283) * p.boost * 0.026;
      sound += this.air * this.blow * (1 + Math.cos(this.blow * 37)) * 0.91;
      sound += this.resonate(4, noise, 1640, 150) * Math.max(0, p.skid) * 1.4;
      sound += this.resonate(5, noise, 108, 72) * this.slam * 5;
      sound +=
        this.crash *
        (this.resonate(6, noise, 2370, 1150) * 2 +
          this.resonate(7, noise, 340, 215) * 2);
      this.gravel += (noise - this.gravel) * 0.04;
      sound += this.gravel * p.roll * 0.38;
      this.bang *= drop;
      this.shift *= drop;
      this.crash *= 1 - rate * 9;
      this.slam *= 1 - rate * 19;
      this.blow *= 1 - rate * 5;
      s[i] = Math.tanh(sound * 1.6);
    }
    return true;
  }
}
registerProcessor("piston", Piston);
