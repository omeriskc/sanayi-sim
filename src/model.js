import { emitter } from "./emission.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
let transcoder;
export function enableKTX(renderer) {
  transcoder = new KTX2Loader()
    .setTranscoderPath("./basis/")
    .setWorkerLimit(2)
    .detectSupport(renderer);
}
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
  const loader = new GLTFLoader(manager)
    .setDRACOLoader(draco)
    .setMeshoptDecoder(MeshoptDecoder);
  if (transcoder) loader.setKTX2Loader(transcoder);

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
  let box = new T.Box3().setFromObject(model, true),
    size = box.getSize(new T.Vector3());
  if (size.x > size.z) fit.rotation.y = Math.PI / 2;
  let scale = c.length / Math.max(size.x, size.z);
  if (!Number.isFinite(scale)) throw Error("Geçersiz model");
  fit.scale.setScalar(scale);
  box.setFromObject(fit, true);
  let center = box.getCenter(new T.Vector3());
  fit.position.set(-center.x, -box.min.y, -center.z);
  let skin = c.skin ? new T.TextureLoader().load(dir + c.skin) : null;
  if (skin) {
    skin.flipY = false;
    skin.colorSpace = T.SRGBColorSpace;
  }
  let headlights = [],
    paint = [],
    rims = [],
    factoryRims = [],
    custom = [];
  model.traverse((o) => {
    const name = o.name.toLowerCase().replace(/[. -]/g, "_");
    let id = ids.find((id) => name === id || name === id + "_001");
    if (/^(caliper|brake_disc)(_(fl|fr|rl|rr))?$/.test(name)) id = name;
    if (id) parts[id] ??= o;
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (name === "license_plate") o.visible = false;
    const materials = [].concat(o.material).map((old) => {
      let m = old;
      if (/paint|body_?color|^glass/i.test(m.name)) {
        if (!m.isMeshPhysicalMaterial) {
          m = new T.MeshPhysicalMaterial();
          T.MeshStandardMaterial.prototype.copy.call(m, old);
        }
        m.envMapIntensity = 1.1;
        if (/glass/i.test(m.name)) {
          m.transmission = 0;
          m.transparent = true;
          m.opacity = 0.53;
          m.depthWrite = false;
          m.roughness = 0.09;
          m.color.set(0x516373);
          m.metalness = 0.58;
        } else {
          m.clearcoat = 1;
          m.clearcoatRoughness = 0.04;
          m.metalness = 0.76;
          m.roughness = 0.27;
          if (!/^paint 2/i.test(m.name)) paint.push(m);
          else m.color.set(0x25292c);
          if (skin) m.map = skin;
        }
      }
      if (/rim/i.test(m.name) || /^rim/.test(name)) {
        rims.push(m);
        factoryRims.push(o);
      }
      if (/tail|brakelight/i.test(m.name)) tails.push(emitter(m));
      if (/headlight|projector/i.test(m.name)) headlights.push(emitter(m));
      return m;
    });
    o.material = Array.isArray(o.material) ? materials : materials[0];
  });
  fit.updateMatrixWorld(true);
  const fixed = [];
  ids.slice(0, 4).forEach((id, i) => {
    const o = parts[id];
    if (!o) return;
    let pivot = new T.Group();
    pivot.position.copy(
      new T.Box3().setFromObject(o, true).getCenter(new T.Vector3()),
    );
    root.add(pivot);
    pivot.attach(o);
    wheels[i] = pivot;
    pivot.userData.h = pivot.position.y;
    let hub = new T.Group();
    hub.position.copy(pivot.position);
    root.add(hub);
    fixed[i] = hub;
    let suffix = id.slice(-2);
    let pad = parts["caliper_" + suffix],
      disc = parts["brake_disc_" + suffix];
    for (let [key, target] of [
      ["caliper", hub],
      ["brake_disc", pivot],
    ]) {
      let child = parts[key + "_" + suffix] || o.getObjectByName(key);
      if (!child && parts[key]) {
        const pos = new T.Box3()
          .setFromObject(parts[key], true)
          .getCenter(new T.Vector3());
        if (pos.distanceTo(pivot.position) < 0.45) child = parts[key];
      }
      if (child) target.attach(child);
    }
    let rim = o.getObjectByName("rim_" + suffix);
    if (rim) {
      factoryRims.push(rim);
    }
    if (
      rim ||
      o.getObjectByProperty("isMesh", true)?.material?.name === "rim"
    ) {
      let face = new T.Group(),
        metal = new T.MeshStandardMaterial({
          metalness: 0.82,
          roughness: 0.26,
        });
      rims.push(metal);
      custom.push(face);
      pivot.add(face);
      let s = i % 2 ? 1 : -1;
      face.scale.setScalar(pivot.position.y / 0.29);
      const lip = new T.Mesh(new T.TorusGeometry(0.215, 0.013, 10, 48), metal);
      lip.rotation.y = Math.PI / 2;
      lip.position.x = s * 0.088;
      face.add(lip);
      for (let j = 0; j < 5; j++) {
        let spoke = new T.Mesh(
          new T.CylinderGeometry(0.017, 0.031, 0.221, 14),
          metal,
        );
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
    parts.steering_wheel.userData.home =
      parts.steering_wheel.quaternion.clone();
  body.traverse((o) => {
    if (o.isMesh && !o.isSkinnedMesh) damageable.push(o);
  });
  let plate = new T.Mesh(
    new T.PlaneGeometry(0.55, 0.134),
    new T.MeshBasicMaterial(),
  );
  plate.position.set(0, 0.32, c.length / 2 + 0.012);
  body.add(plate);
  const front = plate.clone();
  front.rotation.y = Math.PI;
  front.position.z *= -1;
  body.add(front);
  const flame = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: new T.Color(13, 4, 0.6),
    }),
  );
  flame.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <fog_fragment>",
      "#include <fog_fragment>\n gl_FragColor.a*=1.25;",
    );
  };
  flame.position.set(0.37, 0.22, c.length / 2 + 0.11);
  body.add(flame);
  const ao = canvas((g) => {
    const grad = g.createRadialGradient(64, 64, 25, 64, 64, 64);
    grad.addColorStop(0, "white");
    grad.addColorStop(0.53, "#ffffffcf");
    grad.addColorStop(1, "#fff0");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
  const contact = new T.Mesh(
    new T.PlaneGeometry(3.42, c.length * 1.44),
    new T.MeshBasicMaterial({
      map: ao,
      color: 0,
      transparent: true,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  root.add(contact);
  function settings() {
    front.visible = c.frontPlate && parts.bumper_f?.visible !== false;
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
    front.visible = c.frontPlate;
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
          let source = o.geometry.attributes.position;
          if (source.isInterleavedBufferAttribute || source.normalized) {
            let plain = new T.Float32BufferAttribute(
              new Float32Array(source.count * 3),
              3,
            );
            for (let j = 0; j < source.count; j++)
              plain.setXYZ(j, source.getX(j), source.getY(j), source.getZ(j));
            o.geometry.setAttribute("position", plain);
          }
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
            if (id === "bumper_f") front.visible = false;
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
        p.position.y = p.userData.h + Math.max(-c.travel, w.h - a.y);
        fixed[i].position.y = p.position.y;
        fixed[i].rotation.set(0, -w.steer, w.camber, "YZX");
        p.rotation.set(-w.phase, -w.steer, w.camber, "YZX");
      });
      let sw = parts.steering_wheel;
      if (sw) {
        sw.quaternion.copy(sw.userData.home);
        if (
          sw.name === "steering_wheel" &&
          model.getObjectByName("BodyHeadlights")
        )
          sw.rotateY(a.steer * 9);
        else sw.rotateZ(-a.steer * 10);
      }
      contact.position.y = 0.018 - a.y;
      contact.material.opacity = Math.min(1, 0.97 - a.y);
      flame.visible = a.flash > 0.003;
      flame.scale.setScalar(0.28 + a.flash * 8);
      headlights.forEach((m) => {
        m.emissive?.set(0xdbeaff);
        m.emissiveIntensity = a.lights ? 7 : 0.04;
      });
      tails.forEach((m) => {
        m.emissive?.set(0xff1200);
        m.emissiveIntensity = (a.lights ? 2.1 : 0.68) + brake * 10;
      });
    },
  };
}
