import { display } from "./render.js";
import { enableKTX } from "./model.js";
import { Vehicle } from "./physics.js";
import { world } from "./world.js";
import { rig } from "./model.js";
import { audio } from "./audio.js";
import { ui, dash, $, tell } from "./ui.js";
async function boot() {
  const requested =
    new URLSearchParams(location.search).get("car") || "concept";
  const folder = /^[A-Za-z0-9_-]+$/.test(requested) ? requested : "concept";
  const dir = "./assets/cars/" + folder + "/";
  let a,
    model,
    loading = false;
  const { renderer, scene, draw, lighting } = await display();
  enableKTX(renderer);
  let wet = 0,
    mode = 1,
    view = 0;
  lighting(mode);
  $("sun").onclick = () => {
    if (!a) return;
    mode = (mode + 1) % 3;
    lighting(mode);
    a.lights = mode === 2;
    $("lamp").classList.toggle("active", a.lights);
    tell(["Bulutlu", "Altın saat", "Gece"][mode]);
  };
  $("wet").onclick = () => {
    wet = (wet + 1) % 3;
    $("wet").textContent = ["Kuru", "Islak", "Tozlu"][wet];
  };
  const [c, env] = await Promise.all([
    fetch(dir + "car.json")
      .then((r) => {
        if (!r.ok) throw Error("Araç bulunamadı");
        return r;
      })
      .then((r) => r.json()),
    world(scene),
  ]);
  const catalogue = await (await fetch("./cars.json")).json();
  const fallback =
    !!c.model &&
    !catalogue.includes(
      new URL(dir + c.model, location.href).pathname.split("/cars/").pop(),
    );
  if (fallback) c.model = null;

  let pending = null,
    lastHit = -Infinity,
    disabled = false;
  function reset() {
    pending = null;
    lastHit = -Infinity;
    disabled = false;
    const lamps = a?.lights ?? mode === 2;
    a = new Vehicle(c);
    a.lights = lamps;
    a.speed = 0;
    a.z = 2.35;

    model.restore();
    env.update(a, wet, mode === 2);
  }
  async function load(file) {
    if (loading) return;
    loading = true;
    $("info").textContent = "Gövde yükleniyor…";

    try {
      let next = await rig(c, file, dir);
      if (model) {
        model.restore();
        scene.remove(model.root);
        model.root.traverse((o) => {
          o.geometry?.dispose();
          for (let m of [].concat(o.material || [])) {
            m.map?.dispose();
            m.dispose();
          }
        });
      }
      model = next;
      scene.add(model.root);
      reset();
      $("info").textContent =
        (file?.name ||
          (fallback
            ? "Sedan gövde • " +
              c.name +
              " fizik profili. Kendi GLB dosyanı seçebilirsin."
            : c.name)) +
        " • " +
        Object.keys(model.parts).length +
        " parça eşleşti";
    } catch (e) {
      if (!model) throw e;
      $("info").textContent = "Model açılamadı. Önceki gövde etkin.";
      alert("Model açılamadı: " + e.message);
    } finally {
      loading = false;
    }
  }
  await load();
  const read = ui(
    c,
    () => a,
    () => model.settings(),
    load,
    reset,
    () => (view = (view + 1) % 4),
  );
  const damage = (x, z, v) => {
    if (!disabled && (!pending || v > pending.v)) pending = { x, z, v };
  };
  function applyImpact() {
    if (!pending || a.time - lastHit < 0.16) return;
    const { x, z, v } = pending;
    pending = null;
    lastHit = a.time;
    try {
      model.damage(a, x, z, v);
      if (v > 8) tell("Hasar • ↻ ile onar");
    } catch (e) {
      disabled = true;
      console.error("Hasar görseli devre dışı", e);
      tell("Hasar görüntüsü durduruldu • ↻ ile onar");
    }
  }
  let last = performance.now(),
    acc = 0,
    next = 0;
  tell("V2.2 · " + c.name + (fallback ? " · Sedan gövde" : ""));
  function frame(t) {
    let dt = Math.min(0.1, (t - last) * 0.001);
    last = t;
    let paused = $("garage").open || document.hidden,
      k = read();
    if (!paused) {
      acc += dt;
      env.update(a, wet, mode === 2);
      while (acc >= 1 / 240) {
        a.step(1 / 240, k, env);
        env.collide(a, damage);
        acc -= 1 / 240;
      }
      if (a.x < -1430 || a.x > 1680 || a.z < -1930 || a.z > 1570) {
        reset();
        tell("Harita sınırı • DOSAB");
      }
    }
    audio(a, k, paused);
    model.update(a, k.brake, paused ? 0 : dt);
    if (!paused) applyImpact();
    if (t >= next) {
      dash(a, env);
      next = t + 70;
    }
    if (!paused) {
      draw(a, view, dt, model.root);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if ("serviceWorker" in navigator)
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .catch(console.warn);
}
boot().catch((e) => {
  console.error(e);
  $("notice").textContent = "Yükleme hatası • " + e.message;
});
