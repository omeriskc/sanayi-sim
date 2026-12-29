import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Vehicle } from "./physics.js";
import { world } from "./world.js";
import { rig } from "./model.js";
import { audio } from "./audio.js";
import { ui, dash, $, tell } from "./ui.js";
async function boot() {
  const requested = new URLSearchParams(location.search).get("car") || "16";
  const folder = /^[A-Za-z0-9_-]+$/.test(requested) ? requested : "16";
  const dir = "./assets/cars/" + folder + "/";
  const renderer = new T.WebGLRenderer({
    antialias: innerWidth > 950,
    powerPreference: "high-performance",
  });
  document.body.prepend(renderer.domElement);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.32, 710);
  let pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.035).texture;
  room.dispose();
  pm.dispose();
  let sky = new T.Mesh(
    new T.SphereGeometry(590, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { night: { value: 0 } },
      vertexShader:
        "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 d;uniform float night;
 void main(){vec3 p=normalize(d);float h=pow(max(0.,p.y),.45);
 vec3 sky=mix(vec3(1.,.72,.51),vec3(.135,.405,.69),h);
 float sun=max(0.,dot(p,normalize(vec3(1.,.19,-.25))));
 sky+=vec3(1.,.55,.19)*pow(sun,90.)+vec3(1.)*smoothstep(.9994,.99965,sun);
 gl_FragColor=vec4(mix(sky,mix(vec3(.12,.15,.23),vec3(.01,.025,.075),h),night),1.);}`,
    }),
  );
  scene.add(sky);
  let sun = new T.DirectionalLight(0xffcc93, 3.6),
    hemi = new T.HemisphereLight(0xdbe8ff, 0xf0ad79, 1.02);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.026;
  Object.assign(sun.shadow.camera, {
    left: -28,
    right: 28,
    top: 28,
    bottom: -28,
    far: 145,
  });
  scene.add(sun, sun.target, hemi);
  const beam = new T.SpotLight(0xfff2d9, 0, 63, 0.48, 0.55);
  scene.add(beam, beam.target);
  let night = false,
    wet = false,
    view = 0;
  function light() {
    sky.material.uniforms.night.value = +night;
    scene.fog = new T.FogExp2(night ? 0x182338 : 0xffc598, 0.0047);
    scene.environmentIntensity = night ? 0.24 : 0.85;
    sun.intensity = night ? 0.09 : 3.25;
    hemi.intensity = night ? 0.19 : 1.1;
    beam.visible = night;
    beam.intensity = night ? 1450 : 0;
    $("sun").textContent = night ? "☀" : "☾";
  }
  light();
  $("sun").onclick = () => {
    night = !night;
    light();
  };
  $("wet").onclick = () => {
    wet = !wet;
    $("wet").textContent = wet ? "Islak" : "Kuru";
  };
  window.onresize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 75 : 55;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        1.25,
        1600 / Math.max(innerWidth, innerHeight),
      ),
    );
    renderer.setSize(innerWidth, innerHeight);
  };
  window.onresize();
  const [c, env] = await Promise.all([
    fetch(dir + "car.json")
      .then((r) => {
        if (!r.ok) throw Error("Araç bulunamadı");
        return r;
      })
      .then((r) => r.json()),
    world(scene),
  ]);
  let a, model, look;
  function reset() {
    a = new Vehicle(c);
    a.speed = 0;
    a.z = 2.35;
    look = a.heading;
    model.restore();
    env.update(a, wet, night);
  }
  async function load(file) {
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
        (file?.name || c.name) +
        " • " +
        Object.keys(model.parts).length +
        "/9 parça eşleşti • " +
        Object.keys(model.parts).join(", ");
    } catch (e) {
      if (!model) throw e;
      alert("Model açılamadı: " + e.message);
    }
  }
  await load();
  const read = ui(
    c,
    () => a,
    () => model.settings(),
    load,
    reset,
    () => (view = (view + 1) % 3),
  );
  const damage = (x, z, v) => {
    model.damage(a, x, z, v);
    if (v > 8) tell("Hasar • ↻ ile onar");
  };
  let last = performance.now(),
    acc = 0,
    next = 0,
    slow = 0;
  $("notice").textContent = "";
  function frame(t) {
    let dt = Math.min(0.1, (t - last) * 0.001);
    last = t;
    let paused = $("garage").open || document.hidden,
      k = read();
    if (!paused) {
      slow = Math.max(0, slow + (dt > 0.042 ? 1 : -0.4));
      if (slow > 25 && renderer.getPixelRatio() > 0.76) {
        renderer.setPixelRatio(Math.max(0.75, renderer.getPixelRatio() * 0.8));
        slow = 0;
      }
      acc += dt;
      env.update(a, wet, night);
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
    let { x, z, y, heading } = a;
    sun.position.set(x + 45, 32, z - 19);
    sun.target.position.set(x, 0, z);
    look += (heading - look) * Math.min(1, dt * 7);
    let d = [6.5, 10, 6][view] * (camera.aspect < 1 ? 1.26 : 1),
      h = [2.46, 5.4, 1.85][view],
      angle = look + (view === 2 ? Math.PI + 0.52 : 0);
    camera.position.set(
      x - Math.sin(angle) * d,
      h + y,
      z + Math.cos(angle) * d,
    );
    camera.lookAt(
      x + Math.sin(angle) * (view === 2 ? 0 : 3),
      y + (view === 2 ? 0.75 : 0.79),
      z - Math.cos(angle) * (view === 2 ? 0 : 3),
    );
    sky.position.copy(camera.position);
    beam.position.set(
      x + Math.sin(heading) * 2.3,
      0.87,
      z - Math.cos(heading) * 2.3,
    );
    beam.target.position.set(
      x + Math.sin(heading) * 18,
      0,
      z - Math.cos(heading) * 18,
    );
    if (t >= next) {
      dash(a, env);
      next = t + 70;
    }
    if (!paused) {
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.register("./sw.js").catch(console.warn);
}
boot().catch((e) => {
  console.error(e);
  $("notice").textContent = "Yükleme hatası • " + e.message;
});
