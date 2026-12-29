import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
const draco = new DRACOLoader().setDecoderPath("./draco/");
const ids = [
  "wheel_fl",
  "wheel_fr",
  "wheel_rl",
  "wheel_rr",
  "steering_wheel",
  "chassis",
  "hood",
  "bumper_f",
  "bumper_r",
];
function canvas(draw, w = 128, h = 128) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d"));
  let tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
const glow = canvas((g) => {
  let r = g.createRadialGradient(64, 64, 1, 64, 64, 63);
  r.addColorStop(0, "white");
  r.addColorStop(0.2, "#ffffff66");
  r.addColorStop(1, "#fff0");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});
export async function rig(c, file, dir) {
  let manager = new T.LoadingManager();
  if (file)
    manager.setURLModifier((url) => {
      if (!/^(blob:|data:)/.test(url)) throw Error("Gömülü dokulu GLB seçin");
      return url;
    });
  const loader = new GLTFLoader(manager).setDRACOLoader(draco);

  const model = (
    file
      ? await loader.parseAsync(await file.arrayBuffer(), "")
      : await loader.loadAsync(dir + c.model)
  ).scene;
  const root = new T.Group(),
    body = new T.Group(),
    fit = new T.Group(),
    parts = {},
    wheels = [],
    damageable = [],
    lost = [],
    tails = [],
    debris = [];
  root.add(body);
  body.add(fit);
  fit.add(model);
  let box = new T.Box3().setFromObject(model),
    size = box.getSize(new T.Vector3());
  if (size.x > size.z) fit.rotation.y = Math.PI / 2;
  let scale = c.length / Math.max(size.x, size.z);
  if (!Number.isFinite(scale)) throw Error("Geçersiz model");
  fit.scale.setScalar(scale);
  box.setFromObject(fit);
  let center = box.getCenter(new T.Vector3());
  fit.position.set(-center.x, -box.min.y, -center.z);
  let skin = c.skin ? new T.TextureLoader().load(dir + c.skin) : null;
  if (skin) {
    skin.flipY = false;
    skin.colorSpace = T.SRGBColorSpace;
  }
  let paint = [],
    rims = [],
    factoryRims = [],
    custom = [];
  model.traverse((o) => {
    let id = ids.find((id) =>
      o.name
        .toLowerCase()
        .replace(/[. -]/g, "_")
        .match(new RegExp("^" + id + "(_?0*1)?$")),
    );
    if (id) parts[id] ??= o;
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (o.material?.name === "rim") factoryRims.push(o);
    for (let m of [].concat(o.material)) {
      if (/paint|bodycolor/i.test(m.name)) {
        paint.push(m);
        if (skin) m.map = skin;
      }
      if (/rim/i.test(m.name)) rims.push(m);
      if (/tail/i.test(m.name)) tails.push(m);
    }
    if (!Array.isArray(o.material) && /paint|glass/i.test(o.material.name)) {
      let m = new T.MeshPhysicalMaterial();
      T.MeshStandardMaterial.prototype.copy.call(m, o.material);
      m.clearcoat = 1;
      m.clearcoatRoughness = 0.13;
      m.envMapIntensity = 1.65;
      o.material = m;
      if (/paint/i.test(m.name)) paint.push(m);
    }
  });
  ids.slice(0, 4).forEach((id, i) => {
    const o = parts[id];
    if (!o) return;
    let pivot = new T.Group();
    pivot.position.copy(
      new T.Box3().setFromObject(o).getCenter(new T.Vector3()),
    );
    root.add(pivot);
    pivot.attach(o);
    wheels[i] = pivot;
    if (!file && dir.endsWith("/16/")) {
      let face = new T.Group(),
        metal = new T.MeshStandardMaterial({
          metalness: 0.82,
          roughness: 0.26,
        });
      rims.push(metal);
      custom.push(face);
      pivot.add(face);
      let s = i % 2 ? 1 : -1;
      for (let j = 0; j < 5; j++) {
        let spoke = new T.Mesh(new T.BoxGeometry(0.032, 0.215, 0.057), metal);
        let r = (j * 2 * Math.PI) / 5;
        spoke.position.set(s * 0.085, 0.093 * Math.cos(r), 0.093 * Math.sin(r));
        spoke.rotation.x = r;
        face.add(spoke);
      }
      let center = new T.Mesh(
        new T.CylinderGeometry(0.052, 0.052, 0.044, 32),
        metal,
      );
      center.rotation.z = Math.PI / 2;
      center.position.x = s * 0.09;
      face.add(center);
    }
  });
  if (parts.steering_wheel)
    parts.steering_wheel.userData.home = parts.steering_wheel.rotation.z;
  body.traverse((o) => {
    if (o.isMesh && !o.isSkinnedMesh) damageable.push(o);
  });
  let plate = new T.Mesh(
    new T.PlaneGeometry(0.55, 0.134),
    new T.MeshBasicMaterial(),
  );
  plate.position.set(0, 0.73, c.length / 2 + 0.034);
  body.add(plate);
  let bulbs = [];
  for (let s of [-1, 1]) {
    let sp = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color: 0xff2511,
      }),
    );
    sp.position.set(s * 0.59, 0.75, c.length / 2 + 0.06);
    bulbs.push(sp);
    body.add(sp);
    let head = sp.clone();
    head.material = sp.material.clone();
    head.material.color.set(0xffefce);
    head.position.z *= -1;
    body.add(head);
  }
  function settings() {
    custom.forEach((o) => (o.visible = c.style === "5 kol"));
    if (custom.length)
      factoryRims.forEach((o) => (o.visible = c.style !== "5 kol"));
    paint.forEach((m) => m.color.set(c.paint));
    rims.forEach((m) =>
      m.color.set(
        { Gümüş: 0xe6e9ed, Bronz: 0xc38042, Grafit: 0x454a50 }[c.rim],
      ),
    );
    plate.material.map?.dispose();
    plate.material.map = canvas(
      (g) => {
        g.fillStyle = "white";
        g.fillRect(0, 0, 512, 128);
        g.fillStyle = "#1234ac";
        g.fillRect(0, 0, 40, 128);
        g.fillStyle = "#10141b";
        g.font = "bold 85px Arial";
        g.textAlign = "center";
        g.fillText(c.plate, 273, 95, 446);
      },
      512,
      128,
    );
    plate.material.needsUpdate = true;
  }
  settings();
  function restore() {
    for (let chunk of debris.splice(0)) chunk.mesh.removeFromParent();
    for (let o of damageable)
      if (o.userData.original) {
        o.geometry.attributes.position.array.set(o.userData.original);
        o.geometry.attributes.position.needsUpdate = true;
        o.geometry.computeVertexNormals();
      }
    for (let o of lost.splice(0)) {
      o.visible = true;
      o.position.copy(o.userData.pos);
      o.rotation.copy(o.userData.rot);
    }
    plate.visible = true;
  }
  return {
    root,
    parts,
    settings,
    restore,
    damage(a, x, z, speed) {
      root.updateMatrixWorld(true);
      const point = new T.Vector3(x, 0.65, z),
        local = new T.Vector3(),
        inv = root.matrixWorld.clone().invert();
      for (let o of damageable) {
        if (!o.userData.original) {
          o.geometry = o.geometry.clone();
          o.userData.original = o.geometry.attributes.position.array.slice();
        }
        let mat = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld),
          back = mat.clone().invert(),
          pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          local.fromBufferAttribute(pos, i).applyMatrix4(mat);
          let d = local.distanceTo(point);
          if (d > 1.28) continue;
          let crush = Math.min(0.28, speed * 0.014) * (1 - d / 1.28) ** 2;
          local.x -= crush * x;
          local.z -= crush * z;
          local.y += crush * Math.sin(local.x * 17) * 0.44;
          local.applyMatrix4(back);
          pos.setXYZ(i, local.x, local.y, local.z);
        }
        pos.needsUpdate = true;
        o.geometry.computeVertexNormals();
      }
      if (Math.abs(z) > 1.38)
        for (let id of z > 0 ? ["bumper_r"] : ["bumper_f", "hood"]) {
          let o = parts[id];
          if (!o || speed < 7) continue;
          if (!lost.includes(o)) {
            o.userData.pos = o.position.clone();
            o.userData.rot = o.rotation.clone();
            lost.push(o);
          }
          o.rotation.x += id === "hood" ? 0.16 : 0.059;
          if (o.visible && speed > (id === "hood" ? 23 : 16)) {
            // Clone just the detached assembly, preserving the transform at impact.
            let mesh = o.clone(true);
            o.updateWorldMatrix(true, true);
            o.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
            root.parent.add(mesh);
            let bounds = new T.Box3().setFromObject(mesh);
            debris.push({
              mesh,
              vy: 1.75,
              age: 0,
              ground: mesh.position.y - bounds.min.y,
              vx: Math.sin(a.heading) * a.forward * 0.32,
              vz: -Math.cos(a.heading) * a.forward * 0.32,
            });
            o.visible = false;
            if (id === "bumper_r") plate.visible = false;
          }
        }
      if (speed > 8)
        for (let w of a.w)
          if (Math.hypot(x - w.x, z + w.f) < 1.28)
            w.bend = w.s * Math.min(0.31, speed * 0.008);
    },
    update(a, brake, dt) {
      for (let chunk of debris) {
        if (chunk.age >= 4) continue;
        chunk.age += dt;
        chunk.vy -= dt * 9.81;
        let p = chunk.mesh.position;
        p.x += chunk.vx * dt;
        p.z += chunk.vz * dt;
        p.y += chunk.vy * dt;
        if (p.y <= chunk.ground) {
          p.y = chunk.ground;
          chunk.vy *= -0.23;
          chunk.vx *= Math.exp(-dt * 4);
          chunk.vz *= Math.exp(-dt * 4);
        }
      }
      root.position.set(a.x, a.y, a.z);
      root.rotation.y = -a.heading;
      body.position.y = -c.drop * 0.001;
      body.rotation.set(a.pitch, 0, a.roll);
      a.w.forEach((w, i) => {
        let p = wheels[i];
        if (!p) return;
        p.position.y = c.radius + Math.max(-c.travel, w.h - a.y);
        p.rotation.set(-w.phase, -w.steer, w.camber, "YZX");
      });
      let sw = parts.steering_wheel;
      if (sw) sw.rotation.z = sw.userData.home - a.steer * 10;
      tails.forEach((m) => {
        m.emissive?.set(0xff1200);
        m.emissiveIntensity = 0.35 + brake * 2;
      });
      bulbs.forEach((b) => b.scale.setScalar(0.44 + brake * 0.94));
    },
  };
}
