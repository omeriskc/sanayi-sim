import { clamp } from "./math.js";
// The dyno and rotating assembly evaluate the same full-load crank torque.
export function targetBoost(c, rpm) {
  return c.intake === "Turbo"
    ? c.boost *
        clamp((rpm - (c.hybrid ? 2080 : 990)) / (c.hybrid ? 1950 : 1150), 0, 1)
    : 0;
}
export function torque(c, rpm, bar = targetBoost(c, rpm)) {
  const curve = c.torque;
  let i = 1;
  while (i < curve.length - 1 && rpm > curve[i][0]) i++;
  const [l, a] = curve[i - 1],
    [r, b] = curve[i];
  const base = a + (b - a) * clamp((rpm - l) / (r - l), 0, 1);
  const cam = c.cam ? 0.52 + (c.cam - 276) / 60 : 0;
  const breathing =
    1 +
    cam * (clamp((rpm - 2200) / 4300, 0, 1) * 0.39 - 0.215) +
    (c.intake === "ITB" ? 0.045 : 0);
  const flow =
    (c.downpipe && c.intake === "Turbo" ? 0.038 : 0) +
    (c.exhaust === "Düz boru" ? 0.024 : c.exhaust === "Varex" ? -0.008 : 0);
  const turbo =
    bar *
    (0.704 +
      (c.intercooler ? 0.057 : 0) +
      (c.hybrid ? 0.12 * clamp((rpm - 3500) / 2500, 0, 1) : 0));
  return base * breathing * (1 + turbo) * (1 + flow + c.stage * 0.054);
}
