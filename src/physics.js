// SI units. Body axes forward, right, up. Positive yaw turns right.
export const clamp = (a, l, h) => Math.max(l, Math.min(h, a));
const { sin, cos, atan, atan2, abs, sign, min, max, hypot } = Math;
const magic = (s, b, c, e) => sin(c * atan(b * s - e * (b * s - atan(b * s))));
const rad = Math.PI / 180;
export class Vehicle {
  constructor(c) {
    this.c = c;
    this.x = 0;
    this.z = 0;
    this.heading = Math.PI / 2 - 0.017;
    this.forward =
      this.side =
      this.yaw =
      this.pitch =
      this.roll =
      this.y =
      this.vy =
      this.dp =
      this.dr =
      this.steer =
      this.timer =
      this.boost =
      this.hit =
      this.bump =
      this.time =
        0;
    this.gear = 2;
    this.rpm = 950;
    this.w = Array.from({ length: 4 }, (_, i) => ({
      s: i % 2 ? 1 : -1,
      front: i < 2,
      spin: 0,
      phase: 0,
      temp: 30,
      bend: 0,
      h: 0,
      travel: 0,
      slip: 0,
      alpha: 0,
    }));
  }
  shift(d) {
    this.gear = clamp(this.gear + d, 0, this.c.gears.length - 1);
    this.timer = 0.17;
  }
  step(dt, k, env) {
    const c = this.c,
      w = this.w,
      m = c.mass,
      R = c.radius,
      cosH = cos(this.heading),
      sinH = sin(this.heading);
    this.time += dt;
    this.timer -= dt;
    this.hit *= Math.exp(-10 * dt);
    this.bump *= Math.exp(-16 * dt);
    const gas = k.gas,
      cam = c.cam / 304,
      v = this.forward,
      u = this.side;
    this.speed = hypot(u, v);
    this.steer += clamp(
      k.steer * (0.59 / (1 + 0.035 * this.speed)) - this.steer,
      -dt * 2.1,
      dt * 2.1,
    );
    if (c.auto && this.gear >= 2 && this.timer <= 0 && !k.clutch) {
      if (
        (v * c.gears[this.gear] * c.final * 9.549) / R > c.limit * 0.91 &&
        this.gear < c.gears.length - 1 &&
        v > 5
      )
        this.shift(1);
      else if (this.rpm < 2200 && this.gear > 2) this.shift(-1);
    }
    const ratio = c.gears[this.gear] * c.final;
    const idle =
      960 + cam * (115 * sin(this.time * 18) + 75 * sin(this.time * 31));
    let omega = this.rpm / 9.549,
      shaft = (w[2].spin + w[3].spin) * ratio * 0.5;
    let engagement =
      (1 - k.clutch) *
      (this.timer > 0 || !ratio
        ? 0
        : clamp((this.rpm - 1200) / 650 + abs(v) / 5, 0, 1));
    let clutch = clamp((omega - shaft) * 2.35, -385, 385) * engagement;
    let curve = c.torque,
      i = 1;
    while (i < curve.length - 1 && this.rpm > curve[i][0]) i++;
    const [r0, t0] = curve[i - 1],
      [r1, t1] = curve[i];
    this.boost +=
      ((c.intake === "Turbo"
        ? gas * c.boost * clamp((this.rpm - 1800) / 2300, 0, 1)
        : 0) -
        this.boost) *
      dt *
      4;
    this.cut = this.rpm >= c.limit;
    const tq =
      (t0 + (t1 - t0) * clamp((this.rpm - r0) / (r1 - r0), 0, 1)) *
      (1 + cam * (this.rpm / 8500 - 0.5)) *
      (1 +
        this.boost * 0.75 +
        c.stage * 0.048 +
        (c.intake === "ITB" ? 0.05 : 0) +
        (c.exhaust === "Düz boru" ? 0.025 : 0));
    omega +=
      (dt *
        ((this.cut ? 0 : gas * tq) +
          clamp((idle - this.rpm) * 0.68, 0, 140) -
          13 -
          omega * 0.038 -
          clutch)) /
      0.25;
    this.rpm = clamp(omega * 9.549, 550, 9800);
    let fx = -0.42 * v * abs(v),
      fy = 0,
      mz = 0,
      fz = -m * 9.81,
      mp = 0,
      mr = 0;
    const cog = c.cog - c.drop * 0.001,
      travel = c.travel - c.drop * 0.001;
    for (let a of w) {
      a.x = (a.s * c.track) / 2;
      a.f = (a.front ? 1 - c.front : -c.front) * c.wheelbase;
      let h = env.height(
        this.x + cosH * a.x + sinH * a.f,
        this.z + sinH * a.x - cosH * a.f,
      );
      let rate =
        clamp((h - a.h) / dt, -3, 3) - this.vy - this.dp * a.f - this.dr * a.x;
      a.h = h;
      a.travel = h - this.y - this.pitch * a.f - this.roll * a.x;
      a.load =
        m * 9.81 * (a.front ? c.front : 1 - c.front) * 0.5 +
        c.spring * a.travel +
        rate * (rate > 0 ? c.bump : c.rebound) +
        max(0, a.travel - travel) * 190000;
      if (rate > 1.2) this.bump = max(this.bump, min(1, rate * 0.32));
    }
    const lock = c.locked
      ? clamp((w[3].spin - w[2].spin) * 36, -1250, 1250)
      : 0;
    w.forEach((a, i) => {
      const load = (a.load = clamp(
        a.load + c.arb * (a.travel - w[i ^ 1].travel),
        0,
        m * 13,
      ));
      let steer = (a.steer =
        (a.front ? this.steer : 0) - rad * c.toe * a.s + a.bend * 0.48);
      let gamma = (a.camber =
        rad * c.camber * a.s + sin(steer) * c.caster * rad + a.bend);
      let cs = cos(steer),
        sn = sin(steer),
        vx = v - this.yaw * a.x,
        vy = u + this.yaw * a.f;
      let longitudinal = vx * cs + vy * sn,
        lateral = vy * cs - vx * sn;
      let slip = (a.slip =
        (a.spin * R - longitudinal) / max(3, abs(longitudinal)));
      let alpha = (a.alpha = atan2(lateral, max(2, abs(longitudinal))));
      let grip =
        env.mu *
        (1.12 - 0.000027 * load) *
        clamp(1.06 - abs(a.temp - 73) * 0.0025, 0.63, 1.06) *
        (1 - 0.009 * abs(c.pressure - 32)) *
        (1 - 0.7 * abs(gamma)) *
        (c.width / 0.205) ** 0.18;
      let tx = magic(slip, 11, 1.68, 0.72),
        ty = -magic(alpha + gamma * 0.075 * min(1, this.speed), 8, 1.42, 0.8);
      let scale = (load * grip) / max(1, hypot(tx, ty));
      tx *= scale;
      ty *= scale;
      let drive = a.front
        ? 0
        : clutch * ratio * 0.46 + (i === 2 ? lock : -lock);
      let brake =
        k.brake * (a.front ? 1630 : 1010) +
        (a.front ? 0 : k.hand * 2350) +
        0.014 * load * R;
      a.spin += (dt * (drive - tx * R)) / 1.38;
      a.spin = sign(a.spin) * max(0, abs(a.spin) - (dt * brake) / 1.38);
      a.phase += a.spin * dt;
      a.temp +=
        dt *
        ((abs(tx * (a.spin * R - longitudinal)) + abs(ty * lateral)) * 0.00013 -
          (a.temp - 26) * (0.009 + this.speed * 0.00035));
      let F = tx * cs - ty * sn,
        L = ty * cs + tx * sn;
      fx += F;
      fy += L;
      mz += L * a.f - F * a.x;
      fz += load;
      mp += load * a.f;
      mr += load * a.x;
    });
    this.vy += (fz / m) * dt;
    this.y += this.vy * dt;
    this.dp += ((mp + fx * cog) * dt) / (m * 1.32);
    this.pitch += this.dp * dt;
    this.dr += ((mr + fy * cog) * dt) / (m * 0.45);
    this.roll += this.dr * dt;
    this.yaw += (mz / c.inertia) * dt;
    this.forward += (fx / m + u * this.yaw) * dt;
    this.side += (fy / m - v * this.yaw) * dt;
    this.heading += this.yaw * dt;
    this.x += (sinH * this.forward + cosH * this.side) * dt;
    this.z += (sinH * this.side - cosH * this.forward) * dt;
  }
}
