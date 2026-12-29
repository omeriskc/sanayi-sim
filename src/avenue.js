import * as T from "three";
const PI = Math.PI;
const roadsZ = (x) => (x < 130 ? 0.19 - x * 0.021 : -2.55 - (x - 130) * 0.018);
const divider = (x) =>
  x < 130 ? -3.945 - x * 0.022 : -6.82 - (x - 130) * 0.015;
export const inAvenue = (x, z) =>
  x > -68 && x < 401 && Math.abs(z - divider(x)) < 11;
function pavement(file, repeat) {
  const tex = new T.TextureLoader().load("./textures/street/" + file + ".jpg");
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(...repeat);
  tex.anisotropy = 4;
  return new T.MeshStandardMaterial({ map: tex });
}
// Planters and kerbs use the same elevations as the four independent wheel contacts.
export function kerb(x, z) {
  if (x < -67 || x > 400 || Math.abs(x - 130) < 9) return 0;
  const inside = Math.abs(z - divider(x));
  const rise = (d) => Math.max(0, Math.min(1, d / 0.17));
  if (inside < 0.69) return 0.125 * rise(0.69 - inside);
  const side = z - roadsZ(x);
  if (Math.abs(x - 30) < 10 || Math.abs(((x + 10) % 68) - 34) < 5) return 0;
  if (side > 4.14 && side < 6.86)
    return 0.145 * rise(Math.min(side - 4.14, 6.86 - side));
  return 0;
}
function grove(scene, file, items, shrub = false) {
  const tex = new T.TextureLoader().load("./textures/" + file + ".png");
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshLambertMaterial({
    map: tex,
    side: T.DoubleSide,
    alphaTest: 0.36,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: 0.32,
  });
  const geo = new T.PlaneGeometry(1, 1);
  if (shrub) {
    const uv = geo.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, 0.01 + uv.getX(j) * 0.23, 0.36 + uv.getY(j) * 0.29);
  }
  const cells = new Map(),
    helper = new T.Object3D();
  for (let [x, z, height, base] of items) {
    const key = Math.floor(x / 160) + "," + Math.floor(z / 160);
    if (!cells.has(key)) cells.set(key, []);
    const row = cells.get(key);
    for (let i = 0; i < 2; i++) {
      helper.rotation.y = (i * PI) / 2 + x * 1.34;
      helper.position.set(x, height * 0.49 + base, z);
      helper.scale.set((shrub ? 0.94 : 1.19) * height, height, 1);
      helper.updateMatrix();
      row.push(helper.matrix.clone());
    }
  }
  for (let arr of cells.values()) {
    const obj = new T.InstancedMesh(geo, mat, arr.length);
    arr.forEach((m, i) => obj.setMatrixAt(i, m));
    obj.castShadow = !shrub;
    obj.receiveShadow = true;
    scene.add(obj);
  }
}
function industrialSkyline(scene, box, mat, x, z) {
  const steel = new T.MeshStandardMaterial({
    color: 0xb3b5b9,
    metalness: 0.52,
    roughness: 0.5,
    map: mat.trim_01.map,
  });
  for (let j = 0; j < 3; j++) {
    const X = x + j * 6.8,
      h = 17 + (j % 2) * 3;
    const cyl = new T.Mesh(new T.CylinderGeometry(3.22, 3.22, h, 32), steel);
    cyl.position.set(X, h / 2, z);
    scene.add(cyl);
    cyl.castShadow = true;
    const cap = new T.Mesh(new T.ConeGeometry(3.3, 2, 32), steel);
    cap.position.set(X, h + 1, z);
    scene.add(cap);
    for (let a of [0, 1]) {
      const ring = new T.Mesh(
        new T.CylinderGeometry(3.29, 3.29, 0.39, 32),
        new T.MeshStandardMaterial({ color: 0x914428 }),
      );
      ring.position.set(X, h - 1 - a * 0.78, z);
      scene.add(ring);
    }
    box(X, 11, z, 0.21, 22, 0.21, 0x61686e);
    box(X - 3, 10, z - 1, 0.22, 20, 0.22, 0x9c9c97);
  }
  box(x + 7, 21.74, z, 19, 0.45, 0.9, 0x646764);
  box(x + 7, 22.6, z, 19, 0.07, 0.08, 0xdea73c);
  for (let i = -2; i < 17; i += 2)
    box(x + i, 22.12, z, 0.08, 1, 0.08, 0xdea73c);
}
function arrows(scene, locations) {
  const g = new T.Shape();
  g.moveTo(-0.1, 0);
  g.lineTo(-0.1, 2.05);
  g.lineTo(-0.51, 1.68);
  g.lineTo(0, 3.47);
  g.lineTo(0.51, 1.68);
  g.lineTo(0.1, 2.05);
  g.lineTo(0.1, 0);
  const geo = new T.ShapeGeometry(g),
    mark = new T.MeshLambertMaterial({ color: 0xd6d4c4, side: T.DoubleSide });
  const obj = new T.InstancedMesh(geo, mark, locations.length);
  locations.forEach(([x, z, r], i) => {
    let matrix = new T.Matrix4()
      .makeRotationY(r)
      .multiply(new T.Matrix4().makeRotationX(-PI / 2));
    matrix.setPosition(x, 0.019, z);
    obj.setMatrixAt(i, matrix);
  });
  scene.add(obj);
}
export function avenue(
  scene,
  box,
  obstacle,
  clear,
  mat,
  segments,
  poles,
  lamp,
  sign,
) {
  workshop(scene, box, obstacle, mat, sign);
  for (let [x, z] of [
    [14, 15.2],
    [82, -15.8],
    [249, 10.5],
  ]) {
    flag(scene, box, x, z);
    obstacle(x, z, 0.09, 0.09);
  }
  const trees = [],
    shrubs = [],
    marks = [];
  for (let i of [2.1, 9.5])
    for (let j = -2; j <= 2; j++) shrubs.push([i + j, 14.82, 1.32, 0.52]);
  const lawn = pavement("grass_ground", [1, 2]),
    pave = pavement("concrete_pavement_02", [1, 1.45]);
  const steel = 0x5a6268,
    white = 0xd2cdbf,
    gold = 0xdc9c31;
  const grassShadow = new T.MeshBasicMaterial({
    color: 0x151e0d,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  for (let x = -66; x < 400; x += 2) {
    if (Math.abs(x - 130) < 10) continue;
    let z = divider(x),
      r = PI / 2 + (x < 130 ? 0.022 : 0.015);
    box(x, 0.028, z, 1.22, 0.18, 2.04, lawn, r);
    for (let s of [-1, 1]) {
      box(
        x,
        0.05,
        z + s * 0.57,
        0.21,
        0.195,
        2,
        x % 4 === 0 ? white : 0x505453,
        r,
      );
      box(x, 0.003, z + s * 0.88, 0.09, 0.009, 2.02, 0xe2ddd3, r);
    }
    if (x % 12 === 0) {
      trees.push([x, z, 6.6 + 1.36 * Math.sin(x), 0.12]);
      obstacle(x, z, 0.19, 0.19);
      box(x, 0.123, z, 1.05, 0.004, 1.81, grassShadow, r);
    } else shrubs.push([x, z, 0.8 + 0.19 * Math.sin(x * 0.4), 0.1]);
    let side = roadsZ(x);
    if (!kerb(x, side + 5)) continue;
    box(x, 0.028, side + 5.5, 2.64, 0.226, 2.02, pave, r);
    box(x, 0.077, side + 4.22, 0.18, 0.18, 2, 0xa9a9a1, r);
    box(x, 0.146, side + 5.04, 0.22, 0.008, 2.01, 0xd2a14c, r);
    if (x % 14 === 0 && Math.abs(x - 12) > 3 && Math.abs(x) > 4) {
      box(x, 0.153, side + 6.1, 1.22, 0.026, 1.67, lawn, r);
      trees.push([x, side + 6.1, 7.7 + 1.3 * Math.sin(x), 0.14]);
      obstacle(x, side + 6.1, 0.22, 0.22);
    }
  }
  for (let x of [-49, -13, 23, 59, 95, 157, 193, 229, 265, 301, 337, 373]) {
    const z = divider(x);
    poles.push([x, z]);
    box(x, 4.82, z, 0.153, 9.5, 0.153, steel);
    box(x, 9.43, z, 0.135, 0.11, 4.84, steel);
    for (let s of [-1, 1]) {
      box(x, 9.43, z + s * 2.38, 0.42, 0.17, 1.23, steel);
      box(x, 9.32, z + s * 2.38, 0.37, 0.07, 1.09, lamp);
    }
  }
  for (let x of [15, 52, 112, 163, 245, 311, 388]) {
    for (let a of [-1.8, 1.8]) {
      marks.push([x, roadsZ(x) + a, -PI / 2 - 0.02]);
      marks.push([x + 4, divider(x) - 4 + a, PI / 2 - 0.02]);
    }
  }
  // Break the repetitive road edges at intersections and mark pedestrian crossings.
  for (let x of [47, 118, 142, 388]) {
    for (let i = 0; i < 19; i++)
      box(
        x,
        0.012,
        divider(x) + i * 0.79 - 7.1,
        3.23,
        0.008,
        0.385,
        0xd3d3c7,
        0.021,
      );
    box(x - 2.9, 0.012, roadsZ(x), 0.36, 0.014, 7.1, white, 0.021);
  }
  for (let x of [53, 148, 394]) {
    const z = roadsZ(x);
    for (let s of [-1, 1]) {
      const l = s < 0 ? divider(x) : z + 4.65;
      box(x, 2.26, l, 0.12, 4.6, 0.12, steel);
      box(x, 3.65, l, 0.42, 1.42, 0.56, 0x191e21);
      for (let j = 0; j < 3; j++)
        box(
          x - 0.23,
          4.08 - j * 0.43,
          l,
          0.044,
          0.26,
          0.26,
          j === 2 ? 0x13bf86 : 0x35292a,
        );
      obstacle(x, l, 0.14, 0.14);
    }
  }
  // Landmark signs face eastbound drivers.
  for (let x of [32, 278]) {
    let z = roadsZ(x);
    box(x, 3.31, z + 4.79, 0.21, 6.62, 0.21, steel);
    box(x, 6.4, z + 0.64, 0.21, 0.23, 8.43, steel);
    box(x, 5.67, z, 0.16, 1.78, 7.26, 0x243036);
    sign(
      scene,
      "↑  DOSAB  /  Merkez",
      x - 0.1,
      5.7,
      z - 1.57,
      3.86,
      1.54,
      -PI / 2,
      "#105147",
    );
    sign(
      scene,
      "Yükleme  ↗",
      x - 0.1,
      5.7,
      z + 1.91,
      2.94,
      1.54,
      -PI / 2,
      "#214877",
    );
    obstacle(x, z + 4.79, 0.24, 0.24);
  }
  // Secondary streets get shorter tree lines and independent crossing markings.
  for (const seg of segments) {
    const { a, b, dx, dz, width, len } = seg;
    if (len < 25 || width < 9) continue;
    const rot = Math.atan2(dx, dz);
    for (let j = 12; j < len - 7; j += 22) {
      let x = a + dx * j,
        z = b + dz * j;
      if (inAvenue(x, z)) continue;
      let u = x - dz * (width * 0.5 + 2.15),
        v = z + dx * (width * 0.5 + 2.15);
      if (!clear(u, v, 1.4)) continue;
      trees.push([u, v, 6.2 + Math.sin(x) * 1.49, 0]);
      box(u, 0.034, v, 2.2, 0.135, 3.6, lawn, rot);
      obstacle(u, v, 0.21, 0.21);
    }
    if (len > 60 && !inAvenue(a, b)) {
      marks.push([a + dx * 15 - dz * 2, b + dz * 15 + dx * 2, rot + PI]);
      for (let i = -5; i <= 5; i++)
        box(
          a + dx * 8 + dz * i * 0.8,
          0.012,
          b + dz * 8 - dx * i * 0.8,
          0.35,
          0.012,
          2.86,
          white,
          rot,
        );
    }
  }
  for (let [x, z] of [
    [83, 33],
    [227, -46],
    [352, 48],
    [-110, 55],
    [-344, -104],
    [518, -114],
  ]) {
    if (clear(x + 7, z, 11)) {
      industrialSkyline(scene, box, mat, x, z);
      obstacle(x + 7, z, 20, 6.6);
    }
  }
  arrows(scene, marks);
  grove(scene, "tree_small_02", trees);
  grove(scene, "shrub_02", shrubs, true);
}

// Corner workshop with a glazed showroom, inspection bays and signed forecourt.
function workshop(scene, box, obstacle, mat, sign) {
  const steel = 0x272e33,
    red = 0xb33123;
  const glass = new T.MeshStandardMaterial({
    metalness: 0.68,
    roughness: 0.18,
    color: 0x658297,
  });
  box(27, 4.65, 26.4, 26, 9.5, 11, mat.trim_01);
  obstacle(27, 26.4, 26, 11);
  box(27, 9.48, 26.4, 26.6, 0.31, 11.6, steel);
  box(27, 8.08, 20.74, 26.2, 2.46, 0.32, steel);
  box(27, 6.92, 20.42, 26.4, 0.16, 0.73, red);
  sign(
    scene,
    "SANAYİ  16",
    21.32,
    8.19,
    20.54,
    11.4,
    1.93,
    PI,
    "#b12d1d",
    "#f8f1e3",
  );
  sign(
    scene,
    "SERVİS   /   YEDEK PARÇA",
    33.7,
    8.19,
    20.54,
    10.78,
    1.55,
    PI,
    "#1f2529",
  );
  for (let i = 0; i < 15; i++) {
    let x = 15 + i * 1.72;
    box(x, 5.8, 20.79, 1.61, 1.64, 0.22, glass);
    if (i < 7) box(x, 2.44, 20.66, 1.62, 4.72, 0.24, glass);
  }
  for (let n = 0; n < 3; n++) {
    let x = 28.4 + 4.45 * n;
    box(x, 2.35, 20.74, 4.13, 4.77, 0.31, mat.garage);
    box(x, 4.9, 20.17, 4.21, 0.21, 1.6, steel);
    sign(scene, "0" + (n + 1), x, 4.87, 19.34, 1.5, 0.59, PI, "#a1281b");
  }
  box(20, 4.84, 19.58, 12.32, 0.29, 2.62, steel);
  box(20, 4.81, 18.24, 12.36, 0.14, 0.13, red);
  for (let x of [14.31, 25.7]) box(x, 2.38, 18.47, 0.18, 4.77, 0.18, steel);
  for (let i = 0; i < 9; i++) {
    let z = 21.6 + i * 1.21;
    box(13.91, 4.43, z, 0.2, 6.23, 1.12, glass);
    box(13.78, 8.06, z, 0.41, 2.21, 1.24, steel);
  }
  sign(
    scene,
    "16  /  SERVİS",
    13.55,
    8.11,
    26.21,
    9.38,
    1.72,
    -PI / 2,
    "#232e39",
  );
  for (let i = 0; i < 5; i++)
    box(2.2 + i * 2.69, 0.012, 11.48, 0.107, 0.01, 5.68, 0xe8e5ce, 0.38);
  for (let i = 0; i < 2; i++) {
    box(2.1 + i * 7.4, 0.26, 14.82, 5.48, 0.53, 1.16, mat.trim_01);
    box(2.1 + i * 7.4, 0.54, 14.82, 5.28, 0.06, 0.91, mat.brick);
    obstacle(2.1 + i * 7.4, 14.82, 5.42, 1.15);
  }
}
function flag(scene, box, x, z) {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 256;
  const g = canvas.getContext("2d");
  g.fillStyle = "#cc1423";
  g.fillRect(0, 0, 384, 256);
  for (const [cx, r, col] of [
    [128, 64, "#fff"],
    [144, 51.2, "#cc1423"],
  ]) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(cx, 128, r, 0, PI * 2);
    g.fill();
  }
  g.fillStyle = "white";
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    let r = i % 2 ? 12.25 : 32,
      theta = PI + (i * PI) / 5;
    g.lineTo(225 + r * Math.cos(theta), 128 + r * Math.sin(theta));
  }
  g.fill();
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(3.6, 2.4, 22, 5);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 1.8;
    p.setXYZ(
      i,
      u,
      p.getY(i) - 0.16 * u,
      0.15 * Math.sin(3 * u + p.getY(i) * 0.3),
    );
  }
  geo.computeVertexNormals();
  let o = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide }),
  );
  o.position.set(x, 10.17, z);
  o.rotation.y = -2.12;
  scene.add(o);
  box(x, 5.85, z, 0.076, 11.7, 0.076, 0x929698);
}
