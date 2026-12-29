import { clamp } from "./physics.js";
import { start } from "./audio.js";
export const $ = (id) => document.getElementById(id);
let timer;
export function tell(msg) {
  $("notice").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("notice").textContent = ""), 2600);
}
const panels = {
  "Motor ve egzoz": {
    cam: ["Eksantrik °", [0, 276, 292, 304]],
    intake: ["Emiş", ["Karbüratör", "ITB", "Turbo"]],
    boost: ["Turbo • bar", 0, 2, 0.05],
    exhaust: ["Egzoz", ["Headers", "Düz boru", "Varex"]],
    stage: ["Stage", 0, 3, 1],
    limit: ["Kesici RPM", 4500, 9000, 100],
    pops: ["Pop & bang"],
  },
  Aktarma: {
    auto: ["Otomatik vites"],
    locked: ["Kilitli diferansiyel"],
    final: ["Son dişli", 2.5, 5.5, 0.01],
  },
  "Süspansiyon ve lastik": {
    drop: ["Basıklık • mm", 0, 85, 1],
    camber: ["Kamber °", -8, 2, 0.1],
    toe: ["Toe °", -0.7, 0.7, 0.01],
    caster: ["Kaster °", 0, 12, 0.1],
    pressure: ["Basınç • PSI", 20, 48, 1],
    spring: ["Yay N/m", 18000, 70000, 500],
    bump: ["Sıkışma Ns/m", 900, 5000, 100],
    rebound: ["Geri açılma Ns/m", 1400, 6500, 100],
    arb: ["Viraj demiri N/m", 0, 35000, 500],
  },
  Görünüm: {
    plate: ["Plaka", "text"],
    paint: ["Boya", "color"],
    style: ["S16 jant", ["10 kol", "5 kol"]],
    rim: ["Jant rengi", ["Gümüş", "Bronz", "Grafit"]],
  },
};
export function ui(c, car, settings, loadModel, reset, camera) {
  let stock = structuredClone(c),
    controls = {},
    touch = {},
    key = {};
  panels["Süspansiyon ve lastik"].camber.splice(1, 2, ...c.camberRange);
  c.gears
    .slice(2)
    .forEach(
      (v, i) =>
        (panels.Aktarma["g" + (i + 2)] = [i + 1 + ". vites", 0.45, 5, 0.01]),
    );
  for (let [title, items] of Object.entries(panels)) {
    let details = document.createElement("details");
    details.innerHTML =
      "<summary>" + title + '</summary><div class="grid"></div>';
    $("settings").append(details);
    details.open = title.startsWith("Motor");
    for (let [id, [name, a, b, step]] of Object.entries(items)) {
      let gear = /^g\d/.test(id),
        select = Array.isArray(a);
      let label = document.createElement("label");
      label.textContent = name;
      let el = document.createElement(select ? "select" : "input"),
        output = document.createElement("output");
      if (select) for (let v of a) el.add(new Option(v || "Stok", v));
      else if (b !== undefined)
        Object.assign(el, { type: "range", min: a, max: b, step });
      else Object.assign(el, { type: a || "checkbox", maxLength: 11 });
      label.append(output, el);
      details.lastChild.append(label);
      let read = () => (gear ? c.gears[+id.slice(1)] : c[id]);
      el.oninput = () => {
        let v =
          el.type === "checkbox"
            ? el.checked
            : typeof read() === "number"
              ? Number(el.value)
              : el.value.slice(0, 11);
        if (gear) c.gears[+id.slice(1)] = v;
        else c[id] = v;
        if (step) output.value = v;
        if (title === "Görünüm") settings();
      };
      controls[id] = (v) => {
        if (v === undefined) v = read();
        if (select && !a.includes(v)) v = read();
        if (el.type === "checkbox") el.checked = !!v;
        else el.value = v;
        el.oninput();
      };
    }
  }
  function apply(obj) {
    for (let [id, set] of Object.entries(controls))
      set(/^g\d/.test(id) ? obj.gears?.[+id.slice(1)] : obj[id]);
    settings();
  }
  apply(c);
  $("stock").onclick = () => apply(stock);
  $("save").onclick = () => {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(c, null, 2)], { type: "application/json" }),
    );
    a.download = "sanayi-setup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $("load").onchange = async (e) => {
    try {
      apply(JSON.parse(await e.target.files[0].text()));
    } catch {
      alert("Setup okunamadı");
    }
    e.target.value = "";
  };
  $("model").onchange = async (e) => {
    await loadModel(e.target.files[0]);
    e.target.value = "";
  };
  $("original").onclick = () => loadModel();
  $("reset").onclick = reset;
  $("view").onclick = camera;
  $("open").onclick = () => {
    clear();
    $("garage").showModal();
  };
  $("close").onclick = () => $("garage").close();
  $("up").onclick = () => car().shift(1);
  $("down").onclick = () => car().shift(-1);
  for (let id of ["left", "right", "clutch", "hand", "gas", "brake"]) {
    let el = $(id);
    function input(e) {
      let b = el.getBoundingClientRect(),
        v = el.classList.contains("pedal")
          ? clamp(((b.bottom - e.clientY) / b.height) * 1.35, 0.06, 1)
          : 1;
      touch[id] = v;
      el.style.setProperty("--v", v * 100 + "%");
    }
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      input(e);
      if (!el.classList.contains("pedal")) el.classList.add("held");
    };
    el.onpointermove = (e) => {
      if (el.hasPointerCapture(e.pointerId)) input(e);
    };
    el.onlostpointercapture =
      el.onpointercancel =
      el.onpointerup =
        () => {
          touch[id] = 0;
          el.classList.remove("held");
          el.style.setProperty("--v", "0%");
        };
  }
  function clear() {
    key = {};
    touch = {};
    document.querySelectorAll("footer button").forEach((b) => {
      b.classList.remove("held");
      b.style.setProperty("--v", "0%");
    });
  }
  window.onblur = clear;
  window.addEventListener("pointerdown", start);
  window.onkeydown = (e) => {
    if ($("garage").open) return;
    start();
    key[e.code] = 1;
    if (e.code === "Space") e.preventDefault();
    if (!e.repeat)
      ({
        KeyQ: () => car().shift(-1),
        KeyE: () => car().shift(1),
        KeyG: $("open").onclick,
        KeyC: camera,
        KeyR: reset,
      })[e.code]?.();
  };
  window.onkeyup = (e) => (key[e.code] = 0);
  $("hud").oncontextmenu = (e) => e.preventDefault();
  return () => ({
    gas: key.KeyW || key.ArrowUp || touch.gas || 0,
    brake: key.KeyS || key.ArrowDown || touch.brake || 0,
    steer:
      (key.KeyD || key.ArrowRight || touch.right || 0) -
      (key.KeyA || key.ArrowLeft || touch.left || 0),
    hand: key.Space || touch.hand || 0,
    clutch: key.ShiftLeft || key.ShiftRight || touch.clutch || 0,
  });
}
export function dash(a, env) {
  $("street").textContent = env.street;
  $("speed").textContent = Math.round(a.speed * 3.6);
  $("gear").textContent = ["R", "N"][a.gear] || a.gear - 1;
  $("rpm").style.width = Math.min(100, (a.rpm / a.c.limit) * 100) + "%";
  $("rev").textContent =
    Math.round(a.rpm) + " RPM • " + Math.round(a.w[2].temp) + "°C";
  let g = $("map").getContext("2d");
  g.fillStyle = "#111c29";
  g.fillRect(0, 0, 240, 240);
  g.save();
  g.translate(120, 120);
  g.rotate(-a.heading);
  g.lineCap = "round";
  g.strokeStyle = "#536679";
  for (let s of env.roads) {
    g.lineWidth = s.width;
    g.beginPath();
    g.moveTo(s.a - a.x, s.b - a.z);
    g.lineTo(s.a - a.x + s.dx * s.len, s.b - a.z + s.dz * s.len);
    g.stroke();
  }
  g.restore();
  g.beginPath();
  g.moveTo(120, 99);
  g.lineTo(134, 136);
  g.lineTo(120, 130);
  g.lineTo(106, 136);
  g.closePath();
  g.fillStyle = "#ff682b";
  g.fill();
  g.strokeStyle = "white";
  g.lineWidth = 3;
  g.stroke();
}
