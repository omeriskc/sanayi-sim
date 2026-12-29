import { dyno } from "./dyno.js";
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
    stage: ["Stage", [0, 1, 2, 2.5, 3]],
    downpipe: ["Downpipe"],
    intercooler: ["Büyük intercooler"],
    hybrid: ["Hybrid turbo"],
    hardcut: ["Hardcut"],
    launch: ["Kalkış devri • RPM", 0, 6500, 100],
    popLevel: ["Patlama şiddeti", 0, 1, 0.05],
    popTime: ["Burble süresi • sn", 0.1, 2, 0.05],
    limit: ["Kesici RPM", 4500, 9000, 100],
    pops: ["Pop & bang"],
  },
  Aktarma: {
    auto: ["Otomatik vites"],
    drive: ["Çekiş", ["RWD", "xDrive"]],
    frontTorque: ["xDrive • ön tork %", 15, 50, 1],
    shiftMs: ["Geçiş • ms", 65, 470, 5],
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
    style: ["Jant", ["Orijinal", "5 kol"]],
    frontPlate: ["Ön plaka"],
    rim: ["Jant rengi", ["Gümüş", "Bronz", "Grafit"]],
  },
};
export function ui(c, car, settings, loadModel, reset, camera) {
  let stock = structuredClone(c),
    controls = {},
    touch = {},
    key = {};
  if (!["g20", "m340i"].includes(c.engine)) {
    delete panels.Aktarma.drive;
    delete panels.Aktarma.frontTorque;
  }
  const modeUrl = new URL(location.href);
  const lite = modeUrl.searchParams.get("lite") === "1";
  modeUrl.searchParams.set("lite", lite ? "0" : "1");
  $("quality").textContent = lite ? "Tam grafikle aç" : "Hafif modda aç";
  $("quality").onclick = () => (location.href = modeUrl.href);
  $("profile").value = c.engine;
  $("profile").onchange = (e) => {
    const url = new URL(location.href);
    url.searchParams.set("car", e.target.value);
    location.href = url.href;
  };
  $("lamp").onclick = () => {
    car().lights = !car().lights;
    $("lamp").classList.toggle("active", car().lights);
  };
  $("clean").onclick = () => document.body.classList.toggle("clean");
  $("restore").onclick = $("clean").onclick;
  panels["Süspansiyon ve lastik"].camber.splice(1, 2, ...c.camberRange);
  c.gears
    .slice(2)
    .forEach(
      (v, i) =>
        (panels.Aktarma["g" + (i + 2)] = [i + 1 + ". vites", 0.45, 6, 0.01]),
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
      if (select)
        for (let v of a) el.add(new Option(v === 2.5 ? "2+" : v || "Stok", v));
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
        else if (title.startsWith("Motor")) dyno(c);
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
    if ($("garage").open) {
      if (e.code === "KeyG" && e.target.tagName !== "INPUT") $("close").click();
      return;
    }
    start();
    key[e.code] = 1;
    if (e.code === "Space") e.preventDefault();
    if (!e.repeat)
      ({
        KeyQ: () => car().shift(-1),
        ShiftLeft: () => car().shift(1),
        ShiftRight: () => car().shift(1),
        ControlLeft: () => car().shift(-1),
        ControlRight: () => car().shift(-1),
        KeyL: $("lamp").onclick,
        KeyH: $("clean").onclick,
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
    clutch: key.KeyX || touch.clutch || 0,
  });
}
export function dash(a, env) {
  $("street").textContent = env.street;
  $("speed").textContent = Math.round(a.speed * 3.6);
  $("gear").textContent = ["R", "N"][a.gear] || a.gear - 1;
  $("rpm").style.width = Math.min(100, (a.rpm / a.c.limit) * 100) + "%";
  $("rev").textContent =
    Math.round(a.rpm) + " RPM   /   " + a.boost.toFixed(2) + " BAR";
  let g = $("map").getContext("2d");
  g.clearRect(0, 0, 240, 240);
  g.lineWidth = 1.4;
  g.strokeStyle = "#ffffff39";
  for (let radius of [60, 111]) {
    g.beginPath();
    g.arc(120, 120, radius, 0, 2 * Math.PI);
    g.stroke();
  }
  g.save();
  g.translate(120, 120);
  g.rotate(-a.heading);
  g.lineCap = "round";
  g.strokeStyle = "#ffffff85";
  for (let s of env.roads) {
    g.lineWidth = s.width * 0.66;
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
  g.fillStyle = "#ffc275";
  g.fill();
  g.strokeStyle = "white";
  g.lineWidth = 3;
  g.stroke();
}
