import * as T from "three";
const { sin, cos, hypot, min, max, abs, atan2 } = Math;
export function distance(x, z, { a, b, dx, dz, len }) {
  let t = Math.min(len, Math.max(0, (x - a) * dx + (z - b) * dz));
  return hypot(x - a - dx * t, z - b - dz * t);
}
export async function world(scene) {
  const data = await (await fetch("./assets/dosab.json")).json();
  const paths = await (await fetch("./textures/map.json")).json();
  function texture(key, draw, repeat) {
    let c = document.createElement("canvas");
    c.width = c.height = 512;
    draw(c.getContext("2d"));
    let m = new T.CanvasTexture(c);
    if (paths[key])
      new T.TextureLoader().load("./textures/" + paths[key], (tex) => {
        m.image = tex.image;
        m.needsUpdate = true;
      });
    m.wrapS = m.wrapT = T.RepeatWrapping;
    m.colorSpace = T.SRGBColorSpace;
    m.repeat.set(...repeat);
    m.anisotropy = 4;
    return m;
  }
  const grain = texture(
    "asphalt",
    (g) => {
      g.fillStyle = "#32373d";
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 120000; i++) {
        g.fillStyle = Math.random() < 0.5 ? "#0002" : "#fff1";
        g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
      }
    },
    [1, 3],
  );
  const facade = texture(
    "facade",
    (g) => {
      g.fillStyle = "#a9adb1";
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 512; i += 9) {
        g.fillStyle = "#2224";
        g.fillRect(i, 0, 3, 512);
      }
      g.fillStyle = "#313c45";
      g.fillRect(0, 72, 512, 110);
      for (let i = 0; i < 512; i += 64) {
        g.fillStyle = "#57707c";
        g.fillRect(i, 77, 59, 42);
        g.fillRect(i, 125, 59, 51);
      }
      g.fillStyle = "#ac4620";
      g.fillRect(0, 186, 512, 22);
      g.fillStyle = "#51595d";
      g.fillRect(0, 455, 512, 57);
      g.fillRect(100, 245, 172, 267);
      for (let y = 251; y < 512; y += 10) {
        g.fillStyle = "#fff2";
        g.fillRect(105, y, 162, 2);
      }
    },
    [1, 1],
  );
  let ground = new T.Mesh(
    new T.PlaneGeometry(3145, 3554, 96, 96),
    new T.MeshLambertMaterial({
      map: texture(
        "satellite",
        (g) => {
          g.fillStyle = "#585858";
          g.fillRect(0, 0, 512, 512);
        },
        [1, 1],
      ),
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(127.5, -0.15, -179.9);
  ground.receiveShadow = true;
  scene.add(ground);
  const asphalt = new T.MeshStandardMaterial({
    map: grain,
    roughness: 0.83,
    metalness: 0.08,
  });
  const wall = new T.MeshLambertMaterial({ map: facade });
  const lamp = new T.MeshBasicMaterial({ color: 0xffe1a5 });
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
      segments.push({ a, b, dx, dz, len, width, name });
      box(
        (a + x) / 2,
        -0.034 + (index++ % 9) * 0.0004,
        (z + b) / 2,
        width,
        0.06,
        len + 1.8,
        asphalt,
        r,
      );
      for (let j = 3; j < len; j += 10) {
        let X = a + dx * j,
          Z = b + dz * j;
        if (width >= 10) box(X, 0.004, Z, 0.105, 0.008, 3.8, 0xe4d5b8, r);
        for (let s of [-1, 1]) {
          let l = s * (width / 2 - 0.35);
          if (j + 5 < len)
            box(X + dz * l, 0.003, Z - dx * l, 0.1, 0.01, 9.95, 0xc7bc9c, r);
        }
      }
      for (let j = 17; j < len - 6; j += 42) {
        let X = a + dx * j + dz * (width / 2 + 1),
          Z = b + dz * j - dx * (width / 2 + 1);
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
    box(x, h / 2, z, w, h, d, wall, r);
    box(x, h, z, w + 0.6, 0.5, d + 0.6, 0x394650, r);
    box(x, h + 1, z, 4, 2, 6, 0x878b8e, r);
    obstacle(x, z, w, d, r);
  }
  // Follow surveyed edges. Use thin collision surfaces so concave yards remain open.
  for (let pts of data.buildings) {
    let h = 7 + (pts.length % 9);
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
      let n = Math.ceil(l / 17);
      for (let j = 0; j < n; j++)
        box(
          x + ((a - x) * (j + 0.5)) / n,
          h / 2,
          z + ((b - z) * (j + 0.5)) / n,
          0.25,
          h,
          l / n + 0.02,
          wall,
          r,
        );
    });
  }
  // Fill unmapped lots without blocking roads.
  for (let x = -1360; x < 1610; x += 75)
    for (let z = -1840; z < 1540; z += 67) {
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
  for (let x of [29, 153, 437, 792]) {
    let z = 17 - x * 0.017;
    if (!clear(x, z, 8)) continue;
    box(x, 2.6, z, 12, 3.1, 2.6, 0xe3ddcd);
    box(x - 7, 1.85, z, 2, 3.7, 2.5, 0xb63418);
    for (let j of [-5, 0, 5]) box(x + j, 2.59, z, 0.07, 3.06, 2.66, 0x9198a0);
    box(x, 1.32, z, 12, 0.12, 2.7, 0xe8822e);
    box(x - 7, 3.79, z, 1.75, 0.32, 2.38, 0xcf4427);
    box(x - 8.05, 1.08, z, 0.15, 0.85, 2.46, 0x242a30);
    for (let side of [-1, 1]) {
      box(x - 8.15, 0.96, z + 0.89 * side, 0.09, 0.25, 0.52, 0xffefc9);
      box(x - 7.83, 2.58, z + 1.38 * side, 0.32, 0.52, 0.18, 0x252830);
    }
    box(x - 7, 2.6, z, 2.06, 1.1, 2.56, 0x223344);
    box(x, 1, z, 15, 0.45, 2.6, 0x1c2024);
    for (let j of [-7, -4, 3, 4.2, 5.4])
      for (let s of [-1, 1]) {
        let tire = new T.Mesh(
          new T.CylinderGeometry(0.55, 0.55, 0.34, 18),
          mats[0x1c2024],
        );
        tire.position.set(x + j, 0.54, z + s * 1.19);
        tire.rotation.x = Math.PI / 2;
        scene.add(tire);
      }
    obstacle(x - 1, z, 14, 2.7);
    box(x + 9, 0.54, z, 6, 1.08, 5, 0x98918a);
    obstacle(x + 9, z, 6, 5);
  }
  for (let [x, z] of poles) obstacle(x, z, 0.24, 0.24);
  const geo = new T.BoxGeometry();
  for (let { m, arr } of groups.values()) {
    let o = new T.InstancedMesh(geo, m, arr.length);
    arr.forEach((v, i) => o.setMatrixAt(i, v));
    o.castShadow = m === wall;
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
    height(x, z) {
      for (let [a, b] of humps)
        if (abs(z - b) < 4 && abs(x - a) < 0.7)
          return 0.105 * cos((x - a) * 2.244) ** 2;
      return 0;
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
      this.mu = (wet ? 0.68 : 1) * (best > 0 ? 0.65 : 1);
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
