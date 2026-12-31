import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import { trailer } from "./district.js";

// Local metres along the surveyed roads. Frontage lengths and setbacks are
// estimates from the supplied view and descriptions, not geocoded addresses.
const yonca = -Math.atan(0.157),
  ali = -Math.atan(0.48);
function frame(x, z, r) {
  const c = Math.cos(r),
    s = Math.sin(r);
  return (u, v) => [x + c * u + s * v, z - s * u + c * v];
}
export function islandHeight(x, z) {
  for (const [a, b, r, len, w] of islands) {
    const dx = x - a,
      dz = z - b;
    if (
      Math.abs(dx * Math.cos(r) - dz * Math.sin(r)) < w / 2 &&
      Math.abs(dx * Math.sin(r) + dz * Math.cos(r)) < len / 2
    )
      return 0.13;
  }
  const dx = x + 222.3;
  const u = dx * Math.cos(yonca) - z * Math.sin(yonca),
    v = dx * Math.sin(yonca) + z * Math.cos(yonca);
  if (u >= 9.75 && u <= 11.85 && walks.some(([a, b]) => v >= a && v <= b))
    return 0.076;
  return 0;
}
const walks = [
  [5.5, 38],
  [44, 55],
  [65, 78],
  [84, 110],
  [126, 166.5],
];
const islands = [
  [-235.8, 86, yonca, 158, 2.25],
  [-193.8, -78, ali, 72, 1.65],
];
export function landmarks(
  scene,
  box,
  obstacle,
  mat,
  trees,
  shrubs,
  lawn,
  pave,
  poles,
  sign,
) {
  const steel = 0x43494d,
    white = 0xe3e1d9,
    glass = new T.MeshStandardMaterial({
      color: 0x24565f,
      roughness: 0.17,
      metalness: 0.46,
    });
  // Drawing and collision share the same local axes.
  function site(x, z, r) {
    const point = frame(x, z, r);
    function panel(u, y, v, w, h, d, m, solid = false) {
      const [X, Z] = point(u, v);
      box(X, y, Z, w, h, d, m, r);
      if (solid) obstacle(X, Z, w, d, r);
    }
    function fence(u, v, w) {
      panel(u, 0.21, v, w, 0.48, 0.26, 0xb6b5aa, true);
      for (let j = -w / 2; j <= w / 2; j += 0.19)
        panel(u + j, 1.18, v, 0.035, 1.56, 0.035, steel);
      for (let y of [0.62, 1.78]) panel(u, y, v, w, 0.07, 0.08, steel);
    }
    return { panel, fence, point };
  }
  for (const [x, z, r, len, w] of islands) {
    const { point, panel } = site(x, z, r);
    panel(0, 0.025, 0, w, 0.21, len, lawn);
    for (const s of [-1, 1])
      panel(s * (w / 2 - 0.08), 0.04, 0, 0.16, 0.18, len, 0xbab5a8);
    for (let i = 4; i < len; i += 9) {
      const p = point(0, i - len / 2);
      trees.push([...p, r === yonca ? 4.1 : 6.8, 0.13]);
      obstacle(...p, 0.18, 0.18);
    }
    if (r === yonca)
      for (let v = 1; v < len; v += 0.65)
        for (const u of [-0.55, 0, 0.55])
          shrubs.push([...point(u, v - len / 2), 0.76, 0.13]);
  }
  const road = site(-222.3, 0, yonca),
    p = road.panel;
  // East side, looking north towards Mustafa Karaer.
  for (const [from, to] of walks)
    p(10.8, 0.006, (from + to) / 2, 2.1, 0.14, to - from, pave);
  for (const v of [16, 51, 101, 148]) {
    poles.push(road.point(10.5, v));
    p(10.5, 4.5, v, 0.12, 9, 0.12, 0x818786);
    p(9.3, 9, v, 2.5, 0.1, 0.1, steel);
    p(8.16, 8.94, v, 0.77, 0.14, 0.29, white);
  }
  p(36, 4.4, 21, 36, 8.8, 35, white, true);
  p(36, 8.5, 21, 36.5, 0.91, 35.5, 0xb42926);
  p(17.94, 5.6, 21, 0.2, 1.35, 31, mat.windows);
  p(33, 3.1, 59, 34, 6.2, 33, 0x898f94, true);
  for (let v = 43; v < 76; v += 1.55)
    p(15.97, 3.1, v, 0.085, 6.2, 0.058, steel);
  for (let v of [43, 75]) p(16, 3.15, v, 0.6, 6.4, 1.16, 0xe2b62c);
  p(15.92, 2.15, 60, 0.24, 4.35, 6.2, mat.garage);
  p(44, 4.6, 117, 30, 9.2, 76, 0xbcbdbb, true);
  p(25, 5.85, 118, 9, 11.7, 43, 0xc5b29a, true);
  for (let y of [3.87, 7.7, 11.48]) p(25, y, 118, 9.24, 0.19, 43.2, 0xa49784);
  for (let y of [2, 5.8, 9.56]) {
    for (let s of [-1, 1])
      for (let j of [9, 13, 17]) {
        p(20.44, y, 118 + s * j, 0.17, 2.06, 1.87, white);
        p(20.33, y, 118 + s * j, 0.09, 1.79, 1.57, 0x394854);
      }
    for (let u of [21.7, 23.85, 26, 28.15]) {
      p(u, y, 139.57, 1.41, 2, 0.16, white);
      p(u, y, 139.67, 1.16, 1.76, 0.08, glass);
    }
  }
  p(20.05, 5.9, 118, 1, 11.8, 13, 0xb5b6ad, true);
  p(19.5, 5.15, 118, 0.17, 10.3, 10.8, glass);
  for (let i = -3; i <= 3; i++)
    p(19.36, 5.15, 118 + 1.8 * i, 0.08, 10.3, 0.075, steel);
  for (let y = 1.7; y < 10.4; y += 1.7)
    p(19.36, y, 118, 0.08, 0.07, 10.8, steel);
  let [x, z] = road.point(19.48, 118);
  sign(
    scene,
    "ŞAHİNKUL",
    x,
    11.03,
    z,
    10.6,
    1.34,
    yonca - Math.PI / 2,
    "#c7c6b9",
    "#153882",
  );
  for (let v of [97, 132]) {
    p(14, 0.01, v, 4, 0.16, 27, lawn);
    p(15, 1.21, v, 0.24, 2.5, 27, white, true);
    for (let i = -11; i <= 11; i += 4.4) {
      p(13.95, 1.38, v + i, 1.8, 2.65, 4.05, 0x51462a, true);
      for (let j = -1.6; j < 2; j += 0.83)
        shrubs.push([...road.point(13.05, v + i + j), 2.6, 0.12]);
    }
  }
  const truck = trailer(
    new T.MeshStandardMaterial({ color: 0xad4040, roughness: 0.8 }),
  );
  for (const v of [91, 137]) {
    const o = truck.clone();
    o.rotation.y = yonca - Math.PI / 2;
    const [X, Z] = road.point(8.35, v);
    o.position.set(X, 0, Z);
    scene.add(o);
    obstacle(...road.point(8.35, v - 1.4), 2.56, 15.2, yonca);
  }
  // Gül Sokağı, frontage facing south.
  const office = site(12, -216, -0.009),
    b = office.panel;
  b(0, 5.9, 0, 44, 11.8, 18, 0xc1c5c5, true);
  for (let y of [2, 5.8, 9.67]) {
    b(0, y, 9.07, 42, 2.42, 0.22, glass);
    for (let i = -21; i <= 21; i += 2.1) b(i, y, 9.22, 0.11, 2.5, 0.11, steel);
    b(0, y + 1.75, 0, 44.8, 1.16, 18.9, white);
  }
  b(0, 2, 10, 8, 4, 2, glass, true);
  b(0, 4, 10, 10, 0.3, 5, steel);
  [x, z] = office.point(0, 9.56);
  sign(
    scene,
    "DOSAB BÖLGE MÜDÜRLÜĞÜ",
    x,
    11.34,
    z,
    21,
    1.34,
    -0.009,
    "#354550",
  );
  b(0, -0.04, 18, 62, 0.08, 17, mat.asphalt);
  for (let i = 5; i < 30; i += 2.6) b(i, 0.008, 13, 0.1, 0.015, 5, white);
  for (const side of [-1, 1]) {
    office.fence(side * 18, 26, 26);
    b(side * 18, 0.001, 23, 26, 0.13, 5, lawn);
    for (let j = 7; j < 31; j += 6) {
      const pt = office.point(j * side, 23);
      trees.push([...pt, 5.6, 0.07]);
      obstacle(...pt, 0.24, 0.24);
    }
  }
  const cars = [];
  for (let v of [
    36, 39, 42, 45, 51, 54, 57, 63, 66, 84, 87, 90, 93, 99, 102, 105, 108,
  ])
    cars.push([...road.point(-12.35, v), yonca - Math.PI / 2]);
  for (let i of [0, 1, 3, 6, 7])
    cars.push([...office.point(6.3 + 2.6 * i, 13), -0.009]);
  parked(scene, obstacle, cars);
  // Narrow shelter, bench and open driveways on Karaer.
  const stop = site(72, 5.55, 0.021);
  stop.panel(0, 2.63, 0, 4.9, 0.17, 1.8, steel);
  stop.panel(0, 1.31, 0.73, 4.6, 2.56, 0.1, glass, true);
  stop.panel(0, 0.53, 0.32, 3, 0.12, 0.5, steel, true);
  for (let i of [-2.23, 2.23])
    stop.panel(i, 1.3, 0, 0.12, 2.6, 1.5, steel, true);
  for (let i of [56, 87, 164, 202, 238, 271, 307, 344, 376]) {
    site(i, 8.4 - i * 0.019, 0.019).fence(0, 0, 22);
  }
}

// Batch parked cars across the two forecourts. Keep their contact rectangles
// in the same transform as their wheels, including the angled factory row.
function parked(scene, obstacle, positions) {
  const batches = new Map();
  function part(color, g, x, y, z) {
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color).push(g.translate(x, y, z));
  }
  const rubber = 0x232629,
    body = 0xe4e4de;
  const panel = (m, x, y, z, w, h, d, r) =>
    part(m, new RoundedBoxGeometry(w, h, d, 1, r), x, y, z);
  panel(body, 0, 0.58, 0, 1.78, 0.68, 4.38, 0.16);
  panel(0x34414c, 0, 1.12, 0.14, 1.57, 0.64, 2.67, 0.24);
  panel(body, 0, 1.42, 0.16, 1.42, 0.09, 2.18, 0.04);
  for (const side of [-1, 1]) {
    panel(body, 0.77 * side, 1.15, 0.2, 0.05, 0.52, 0.09, 0.02);
    panel(0x912522, side * 0.61, 0.73, 2.19, 0.42, 0.15, 0.04, 0.02);
    panel(0xfaf3d5, side * 0.61, 0.73, -2.19, 0.42, 0.15, 0.04, 0.02);
    for (const v of [-1.32, 1.32]) {
      for (const [m, r, x] of [
        [rubber, 0.325, 0.816],
        [0x999b99, 0.196, 0.83],
      ])
        part(
          m,
          new T.CylinderGeometry(r, r, 0.22, 18)
            .rotateZ(Math.PI / 2)
            .toNonIndexed(),
          side * x,
          0.325,
          v,
        );
    }
  }
  for (const [m, geos] of batches) {
    const mesh = new T.InstancedMesh(
      mergeGeometries(geos),
      new T.MeshStandardMaterial({
        color: m,
        metalness: 0.32,
        roughness: 0.41,
      }),
      positions.length,
    );
    positions.forEach(([x, z, r], i) => {
      mesh.setMatrixAt(
        i,
        new T.Matrix4().makeRotationY(r).setPosition(x, 0, z),
      );
      if (m === body && i % 4 === 1)
        mesh.setColorAt(i, new T.Color(i % 8 === 1 ? 0x818587 : 0x843a30));
    });
    mesh.castShadow = true;
    scene.add(mesh);
  }
  for (const [x, z, r] of positions) obstacle(x, z, 1.8, 4.38, r);
}
