import { islandHeight } from "./landmarks.js";
import { avenue, inAvenue, kerb } from "./avenue.js";
import { emitter } from "./emission.js";
import { surfaces } from "./surfaces.js";
import { district, sign } from "./district.js";
import * as T from "three";
const { sin, cos, hypot, min, max, abs, atan2 } = Math;
export function distance(x, z, { a, b, dx, dz, len }) {
  let t = Math.min(len, Math.max(0, (x - a) * dx + (z - b) * dz));
  return hypot(x - a - dx * t, z - b - dz * t);
}
export async function world(scene) {
  const data = await (await fetch("./assets/dosab.json")).json();
  const matsPBR = await surfaces(scene);
  const { asphalt, wall, patch } = matsPBR;
  const lamp = new T.MeshStandardMaterial({
    color: 0xdfddd2,
    emissive: 0xffcc8a,
  });
  emitter(lamp);
  const stone = matsPBR.trim_01;
  const brick = matsPBR.brick;
  const shutter = matsPBR.garage;
  const windows = matsPBR.windows;
  let groups = new Map(),
    mats = {},
    dummy = new T.Object3D(),
    blocks = [],
    segments = [],
    poles = [],
    humps = [];
  function box(x, y, z, w, h, d, color, rot = 0) {
    let m = color.isMaterial
      ? color
      : (mats[color] ??= new T.MeshLambertMaterial({ color }));
    let id = [Math.floor(x / 280), Math.floor(z / 280), m.id].join();
    if (!groups.has(id)) groups.set(id, { m, arr: [] });
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.y = rot;
    dummy.updateMatrix();
    groups.get(id).arr.push(dummy.matrix.clone());
  }
  function obstacle(x, z, w, d, r = 0) {
    blocks.push({ x, z, w: w / 2, d: d / 2, c: cos(r), s: sin(r) });
  }
  let index = 0;
  for (let [name, width, pts] of data.roads)
    for (let i = 1; i < pts.length; i++) {
      let [a, b] = pts[i - 1],
        [x, z] = pts[i],
        len = hypot(x - a, z - b);
      if (len < 0.1 || abs(a) > 1700 || abs(b) > 2000) continue;
      let dx = (x - a) / len,
        dz = (z - b) / len,
        r = atan2(dx, dz);
      const main =
        name === "Mustafa Karaer Caddesi" &&
        inAvenue((x + a) * 0.5, (z + b) * 0.5);
      const span = main ? 8.45 : name === "Yonca Sokağı" ? 8.4 : width;
      segments.push({ a, b, dx, dz, len, width: span, name });
      box(
        (a + x) / 2,
        -0.034 + (index++ % 9) * 0.0004,
        (z + b) / 2,
        span,
        0.06,
        len + 1.8,
        width < 10 ? patch : asphalt,
        r,
      );
      for (let j = 3; j < len; j += 10) {
        let X = a + dx * j,
          Z = b + dz * j;
        if (main && Math.abs(X - 130) < 9) continue;
        if (width >= 10) box(X, 0.004, Z, 0.105, 0.008, 3.8, 0xe4d5b8, r);
        for (let s of [-1, 1]) {
          if (main && s === 1) continue;
          let l = s * (span / 2 - 0.35);
          if (j + 5 < len)
            box(X + dz * l, 0.003, Z - dx * l, 0.1, 0.01, 9.95, 0xc7bc9c, r);
        }
      }
      for (let j = 17; j < len - 6; j += 42) {
        let X = a + dx * j + dz * (width / 2 + 1),
          Z = b + dz * j - dx * (width / 2 + 1);
        if (
          inAvenue(X, Z) ||
          name === "Mustafa Karaer Caddesi" ||
          name === "Yonca Sokağı"
        )
          continue;
        poles.push([X, Z]);
        box(X, 4, Z, 0.24, 8, 0.24, 0x515457);
        box(X - dz, 8, Z + dx, 2.4, 0.11, 0.12, 0x313840, r);
        box(X - 2 * dz, 7.89, Z + 2 * dx, 0.92, 0.15, 0.43, lamp, r);
      }
    }
  function clear(x, z, d) {
    return segments.every((s) => distance(x, z, s) > d + s.width * 0.5);
  }
  function factory(x, z, w, d, h, r) {
    box(x, h / 2, z, w, h, d, abs(x % 3) === 1 ? wall : stone, r);
    for (let j = -1; j <= 1; j++) {
      for (let side of [-1, 1]) {
        let Z = z + side * (d / 2 + 0.06),
          X = x + j * 12;
        box(X, 2.45, Z, 6, 5, 0.15, shutter);
        box(X, h * 0.71, Z, 10.2, h * 0.22, 0.19, windows);
        box(X, 5.12, Z + side * 0.46, 6.6, 0.12, 1.08, 0x242e35);
      }
    }
    box(x, h, z, w + 0.6, 0.5, d + 0.6, 0x394650, r);
    box(x, h + 1, z, 4, 2, 6, 0x878b8e, r);
    obstacle(x, z, w, d, r);
  }
  // Follow surveyed edges. Use thin collision surfaces so concave yards remain open.
  for (let pts of data.buildings) {
    const yonca = pts.some(([x, z]) => x === -242.9 && z === 28.33);
    let h = yonca ? 9 : 7 + (pts.length % 9);
    let shape = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
    let roof = new T.Mesh(
      new T.ShapeGeometry(shape),
      (mats[0x394650] ??= new T.MeshStandardMaterial({
        color: 0x394650,
        side: T.DoubleSide,
      })),
    );
    roof.rotation.x = -Math.PI / 2;
    roof.position.y = h;
    scene.add(roof);
    pts.forEach(([x, z], i) => {
      let [a, b] = pts[(i + 1) % pts.length],
        l = hypot(a - x, b - z),
        r = atan2(a - x, b - z);
      if (l < 0.1) return;
      obstacle((x + a) / 2, (z + b) / 2, 0.25, l, r);
      if (yonca) {
        const X = (a + x) / 2,
          Z = (b + z) / 2;
        box(X, 4.5, Z, 0.25, 9, l, 0xc5c6c4, r);
        box(X, 6.1, Z, 0.36, 1.05, l, 0x40505b, r);
        box(X, 9, Z, 0.39, 0.17, l, 0x717879, r);
        if (X > -280) {
          for (let j = 0.2; j < l; j += 0.46)
            box(
              x + ((a - x) * j) / l,
              4.5,
              z + ((b - z) * j) / l,
              0.3,
              9,
              0.06,
              0x999fa0,
              r,
            );
          for (let j = 0; j < l; j += 2.8)
            box(
              x + ((a - x) * j) / l,
              6.1,
              z + ((b - z) * j) / l,
              0.41,
              1.1,
              0.09,
              0xd3d4cf,
              r,
            );
          if (l > 60) {
            box(X, 2.56, Z, 0.5, 5.12, 8, 0x242b31, r);
            box(X, 5.26, Z, 3, 0.19, 9, 0x50565a, r);
          }
        }
        return;
      }
      let n = Math.ceil(l / 17);
      for (let j = 0; j < n; j++) {
        const X = x + ((a - x) * (j + 0.5)) / n,
          Z = z + ((b - z) * (j + 0.5)) / n;
        if (l / n > 6) {
          box(X, h * 0.72, Z, 0.39, h * 0.19, (l / n) * 0.85, windows, r);
          box(X, 2.34, Z, 0.36, 4.74, 4.6, shutter, r);
          box(X, h - 0.08, Z, 0.42, 0.33, l / n, stone, r);
        }
        box(
          x + ((a - x) * (j + 0.5)) / n,
          h / 2,
          z + ((b - z) * (j + 0.5)) / n,
          0.25,
          h,
          l / n + 0.02,
          h % 2 === 0 ? wall : brick,
          r,
        );
      }
    });
  }
  // Fill unmapped lots without blocking roads.
  for (let x = -1360; x < 1610; x += 75)
    for (let z = -1840; z < 1540; z += 67) {
      if (
        (x > -350 && x < 40 && z > -80 && z < 190) ||
        (Math.abs(x) < 90 && Math.abs(z + 215) < 65)
      )
        continue;
      if (clear(x, z, 29) && !blocks.some((b) => hypot(x - b.x, z - b.z) < 38))
        factory(x, z, 44, 32, 10 + abs(z % 7), 0);
    }
  for (let x of [64, 350, 625]) {
    const z = -x * 0.017;
    humps.push([x, z]);
    box(x, 0.053, z, 1.18, 0.11, 8, 0xe9a120);
    for (let j = -3; j <= 3; j++)
      box(x, 0.114, z + j, 1.2, 0.012, 0.47, 0x151a20);
  }
  district(scene, box, obstacle, clear, matsPBR);
  avenue(scene, box, obstacle, clear, matsPBR, segments, poles, lamp, sign);
  const holes = [
    [41, 2.69],
    [132, 0.5],
    [210, -0.4],
  ];
  for (let [x, z] of holes) box(x, 0.009, z, 1.14, 0.009, 0.82, patch, 0.01);
  const skid = new T.MeshBasicMaterial({
    color: 0x111010,
    opacity: 0.165,
    transparent: true,
    depthWrite: false,
  });
  for (let n = 0; n < 26; n++) {
    let x = n * 24 - 80;
    for (let s of [-1, 1])
      box(
        x,
        0.011,
        2.34 - 0.017 * x + 0.23 * cos(n) + s * 0.79,
        0.21,
        0.002,
        8 + abs(sin(n)) * 12,
        skid,
        1.588 + 0.04 * sin(n),
      );
  }
  for (let [x, z] of poles) obstacle(x, z, 0.24, 0.24);
  const geo = new T.BoxGeometry();
  for (let { m, arr } of groups.values()) {
    let o = new T.InstancedMesh(geo, m, arr.length);
    arr.forEach((v, i) => o.setMatrixAt(i, v));
    o.castShadow =
      m === wall ||
      m === matsPBR.brick ||
      m === matsPBR.trim_01 ||
      m === mats[0x515457] ||
      m === mats[0x5a6268] ||
      m === mats[0x272e33];
    o.receiveShadow = true;
    scene.add(o);
  }
  let nearby = [],
    lastX = Infinity,
    lastZ = 0,
    roads = [];
  const lights = Array.from({ length: 5 }, () => {
    let l = new T.PointLight(0xffbd70, 0, 30);
    scene.add(l);
    return l;
  });
  return {
    mu: 1,
    segments,
    asphalt,
    lights,
    roads,
    muAt(x, z) {
      let nearest = Infinity;
      for (let s of this.roads)
        nearest = min(nearest, distance(x, z, s) - s.width * 0.5);
      return this.surface * (nearest > 0 ? 0.64 : 1);
    },
    height(x, z) {
      for (let [a, b] of holes) {
        let r = ((x - a) / 0.58) ** 2 + ((z - b) / 0.42) ** 2;
        if (r < 1) return -0.057 * (1 - r) ** 2;
      }
      for (let [a, b] of humps)
        if (abs(z - b) < 4 && abs(x - a) < 0.7)
          return 0.105 * cos((x - a) * 2.244) ** 2;
      return kerb(x, z) || islandHeight(x, z);
    },
    update(car, wet, night) {
      let { x, z } = car;
      if (hypot(x - lastX, z - lastZ) > 12) {
        lastX = x;
        lastZ = z;
        nearby = blocks.filter((b) => hypot(x - b.x, z - b.z) < 40 + b.w + b.d);
        this.roads = segments.filter((s) => distance(x, z, s) < 240);
        let sorted = poles
          .map(([a, b]) => [hypot(x - a, z - b), a, b])
          .sort((a, b) => a[0] - b[0]);
        lights.forEach((l, i) => l.position.set(sorted[i][1], 6, sorted[i][2]));
      }
      lights.forEach((l) => {
        l.visible = night;
        l.intensity = night ? 330 : 0;
      });
      let best = Infinity;
      this.street = "Sanayi avlusu";
      for (let s of this.roads) {
        let d = distance(x, z, s) - s.width / 2;
        if (d < best) {
          best = d;
          this.street = s.name || "Servis yolu";
        }
      }
      this.surface = wet === 2 ? 0.78 : wet ? 0.67 : 1;
      this.mu = this.surface * (best > 0 ? 0.65 : 1);
      lamp.emissiveIntensity = night ? 5.5 : 0.02;
      wet = wet === 1;
      patch.roughness = wet ? 0.38 : 1;
      patch.metalness = wet ? 0.25 : 0.05;
      asphalt.roughness = wet ? 0.21 : 0.79;
      asphalt.metalness = wet ? 0.47 : 0.08;
    },
    collide(a, damage) {
      let s = sin(a.heading),
        c = cos(a.heading);
      for (let b of nearby)
        for (let end of [1, -1, 0]) {
          let l = end * (a.c.length / 2 - 0.81),
            dx = a.x + s * l - b.x,
            dz = a.z - c * l - b.z;
          let u = dx * b.c - dz * b.s,
            v = dx * b.s + dz * b.c;
          let px = b.w + 0.87 - abs(u),
            pz = b.d + 0.87 - abs(v);
          if (px <= 0 || pz <= 0) continue;
          let nx = px < pz ? Math.sign(u) * b.c : Math.sign(v) * b.s,
            nz = px < pz ? -Math.sign(u) * b.s : Math.sign(v) * b.c;
          a.x += nx * min(px, pz);
          a.z += nz * min(px, pz);
          let F = nx * s - nz * c,
            L = nx * c + nz * s,
            impact = -(F * a.forward + L * (a.side + l * a.yaw));
          if (impact <= 0) continue;
          let J = (1.14 * impact) / (1 / a.c.mass + (l * L) ** 2 / a.c.inertia);
          a.forward += (F * J) / a.c.mass;
          a.side += (L * J) / a.c.mass;
          a.yaw += (l * L * J) / a.c.inertia;
          if (impact > 2) {
            a.hit = min(1, impact / 15);
            damage(-L * 0.87, -l + F * 0.87, impact);
          }
        }
    },
  };
}
