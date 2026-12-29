import { torque } from "./engine.js";
export function dyno(c) {
  const ctx = document.getElementById("graph").getContext("2d");
  const samples = [];
  let hp = 0,
    nm = 0;
  for (let r = 900; r <= c.limit; r += 50) {
    let t = torque(c, r),
      power = (t * r) / 7121;
    samples.push([r, t, power]);
    hp = Math.max(hp, power);
    nm = Math.max(nm, t);
  }
  const top = Math.ceil(Math.max(hp, nm) / 50) * 50;
  document.getElementById("peak").textContent =
    Math.round(hp) + " hp  /  " + Math.round(nm) + " Nm";
  ctx.clearRect(0, 0, 900, 250);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#ffffff2b";
  ctx.fillStyle = "#b5bdc4";
  ctx.font = "19px sans-serif";
  for (let j = 0; j <= 4; j++) {
    ctx.beginPath();
    ctx.moveTo(56, 20 + j * 48);
    ctx.lineTo(880, 20 + j * 48);
    ctx.stroke();
    ctx.fillText(Math.round((top * (4 - j)) / 4), 1, 26 + j * 48);
  }
  for (let r = 1000; r <= c.limit; r += 1000)
    ctx.fillText(r, 42 + (r * 812) / c.limit, 243);
  for (let n of [1, 2]) {
    ctx.strokeStyle = n === 1 ? "#75d8ce" : "#ffc275";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let sample of samples)
      ctx.lineTo(
        56 + (sample[0] * 812) / c.limit,
        212 - (sample[n] * 192) / top,
      );
    ctx.stroke();
  }
}
