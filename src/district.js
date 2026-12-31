import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function sign(
  scene,
  text,
  x,
  y,
  z,
  w,
  h,
  rot,
  bg = "#135049",
  fg = "#f0eee6",
) {
  const el = document.createElement("canvas");
  el.width = 768;
  el.height = 192;
  let g = el.getContext("2d");
  g.fillStyle = bg;
  g.fillRect(0, 0, 768, 192);
  g.strokeStyle = fg;
  g.lineWidth = 6;
  g.strokeRect(9, 9, 750, 174);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.font = "bold 98px Arial";
  g.fillText(text, 384, 131, 696);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  let board = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map }),
  );
  board.position.set(x, y, z);
  board.rotation.y = rot;
  scene.add(board);
}
export function trailer(skin) {
  // Single static draw per material for the articulated vehicle.
  const batches = new Map(),
    group = new T.Group();
  const paint = new T.MeshStandardMaterial({
    color: 0xd9d8ca,
    metalness: 0.36,
    roughness: 0.32,
  });
  const dark = new T.MeshStandardMaterial({ color: 0x171b20, roughness: 0.73 });
  const glass = new T.MeshStandardMaterial({
    color: 0x243140,
    roughness: 0.17,
    metalness: 0.73,
  });
  const alloy = new T.MeshStandardMaterial({
    color: 0xa7a7a3,
    metalness: 0.76,
    roughness: 0.3,
  });
  const amber = new T.MeshStandardMaterial({ color: 0xea7e13 });
  function push(g, m, x, y, z) {
    let arr = batches.get(m) || [];
    arr.push(g.translate(x, y, z));
    batches.set(m, arr);
  }
  function panel(m, x, y, z, w, h, d, r = 0) {
    push(
      r
        ? new RoundedBoxGeometry(w, h, d, 3, r)
        : new T.BoxGeometry(w, h, d).toNonIndexed(),
      m,
      x,
      y,
      z,
    );
  }
  panel(skin, 0, 2.63, 0, 12, 2.88, 2.47);
  panel(dark, -1, 0.98, 0, 14, 0.35, 1.98);
  panel(paint, -7.59, 2.43, 0, 2.49, 2.92, 2.48, 0.24);
  panel(paint, -7.36, 3.87, 0, 2.1, 0.45, 2.41, 0.2);
  panel(glass, -8.03, 2.87, 0, 1.79, 1.07, 2.52, 0.137);
  panel(dark, -8.83, 1.68, 0, 0.12, 0.99, 1.83, 0.046);
  panel(paint, -8.72, 0.84, 0, 0.35, 0.52, 2.44, 0.13);
  for (let i = 0; i < 7; i++)
    panel(alloy, -8.903, 1.29 + i * 0.13, 0, 0.022, 0.024, 1.74);
  for (let s of [-1, 1]) {
    panel(glass, -8.6, 2.75, s * 1.42, 0.165, 0.62, 0.22, 0.065);
    panel(dark, -8.47, 2.72, s * 1.29, 0.18, 0.07, 0.35);
    panel(paint, -8.55, 2.89, s * 1.236, 0.115, 1.18, 0.08);
    panel(alloy, -8.92, 0.93, s * 0.83, 0.06, 0.22, 0.66);
    panel(amber, -8.92, 0.935, s * 1.17, 0.07, 0.22, 0.075);
    for (let i = -6; i <= 6; i++) {
      panel(alloy, i, 2.61, s * 1.245, 0.039, 2.91, 0.04);
      panel(amber, i, 1.26, s * 1.275, 0.17, 0.054, 0.05);
    }
    panel(alloy, 0, 1.17, s * 1.23, 12, 0.1, 0.1);
    panel(alloy, 0, 4.07, s * 1.23, 12, 0.1, 0.1);
    panel(alloy, -1.5, 0.76, s * 1.18, 7, 0.14, 0.085);
    for (let j of [-7.59, -4.65, 2.95, 4.14, 5.33]) {
      push(
        new T.CylinderGeometry(0.55, 0.55, 0.35, 36)
          .rotateX(Math.PI / 2)
          .toNonIndexed(),
        dark,
        j,
        0.54,
        s * 1.056,
      );
      push(
        new T.CylinderGeometry(0.331, 0.331, 0.39, 36)
          .rotateX(Math.PI / 2)
          .toNonIndexed(),
        alloy,
        j,
        0.54,
        s * 1.056,
      );
      for (let i = 0; i < 8; i++)
        push(
          new T.CylinderGeometry(0.04, 0.04, 0.02, 8)
            .rotateX(Math.PI / 2)
            .toNonIndexed(),
          dark,
          j + 0.239 * Math.cos(i * 0.785),
          0.54 + 0.239 * Math.sin(i * 0.785),
          s * 1.259,
        );
    }
  }
  for (let [m, arr] of batches) {
    let o = new T.Mesh(mergeGeometries(arr), m);
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
  }
  return group;
}
export function district(scene, box, obstacle, clear, mat) {
  const truck = trailer(mat.wall);
  for (let x of [29, 153, 437, 792, -219, -412]) {
    let z = 17 - x * 0.017;
    if (!clear(x, z, 8)) continue;
    const t = truck.clone();
    t.position.set(x, 0, z);
    scene.add(t);
    obstacle(x - 1, z, 15.8, 2.55);
    box(x + 9, 0.53, z, 6, 1.1, 5, mat.trim_01);
    obstacle(x + 9, z, 6, 5);
    for (let j = 0; j < 5; j++)
      for (let a of [-1, 1])
        box(x + 9 + j * 0.6 - 1, 1.13, z + a * 2.4, 0.32, 0.04, 0.15, 0xe0b353);
    for (let d of [-1, 1]) {
      for (let level = 0; level < 5; level++) {
        let y = level * 0.165;
        for (let i = -1; i <= 1; i++)
          box(
            x + d * 1.4 + i * 0.49,
            y + 0.048,
            z - 2.9,
            0.097,
            0.11,
            1.14,
            0x735238,
          );
        for (let i = -2; i <= 2; i++)
          box(
            x + d * 1.4,
            y + 0.115,
            z - 2.9 + i * 0.243,
            1.2,
            0.05,
            0.19,
            0x987452,
          );
      }
      obstacle(x + d * 1.4, z - 2.9, 1.2, 1.15);
    }
    for (let j = 0; j < 2; j++) {
      let X = x + 6 + j * 1.8,
        Z = z - 4.3;
      box(X, 0.64, Z, 1.44, 1.13, 0.87, 0x355b53);
      box(X, 1.24, Z, 1.57, 0.13, 0.94, 0x1c3931);
      for (let a = -2; a <= 2; a++)
        box(X + a * 0.29, 0.62, Z - 0.46, 0.056, 0.93, 0.05, 0x203f36);
      obstacle(X, Z, 1.5, 1);
    }
  }
  for (let x of [12, 220, 470]) {
    let z = 6.75 - x * 0.017;
    box(x, 1.72, z, 0.105, 3.5, 0.105, 0x72787c);
    sign(scene, "DOSAB   ↑", x - 0.07, 3.22, z, 2.9, 0.81, -Math.PI / 2);
    sign(
      scene,
      "YÜKLEME   →",
      x - 0.07,
      2.38,
      z,
      2.88,
      0.61,
      -Math.PI / 2,
      "#254269",
    );
    obstacle(x, z, 0.18, 0.18);
  }
  // Service lane bays on vacant plots bordering the main avenue.
  for (let i = 0; i < 22; i++) {
    let x = i * 28 - 90,
      z = -26 - x * 0.017;
    if (!clear(x, z, 10)) continue;
    const fascia = [0x195960, 0xb44726, 0x304563, 0x7a2523, 0x415343][i % 5];
    const h = [8.5, 10.6, 9.4, 11.3][i % 4];
    box(x, h / 2, z, 27.95, h, 15, i % 2 === 0 ? mat.brick : mat.trim_01);
    box(x, h, z, 28.2, 0.44, 15.4, mat.trim_01);
    box(x, h - 1.21, z + 7.57, 27.95, 2.24, 0.18, fascia);
    sign(
      scene,
      [
        "MARMARA METAL",
        "DOKUMA 16",
        "BURSA LOJİSTİK",
        "NİLÜFER MAKİNA",
        "OTO ELEKTRİK",
        "DEMİRTAŞ TEKSTİL",
      ][i % 6],
      x,
      h - 1.16,
      z + 7.71,
      13.3,
      1.7,
      0,
      "#e1e5e1",
      "#22303f",
    );
    if (i % 3 === 2) {
      box(x + 6, h * 0.55, z + 8, 10, h * 0.87, 1.1, mat.windows);
      for (let j = 0; j < 3; j++)
        box(x + 6, 1.1 + j * 3, z + 8.61, 10.2, 0.18, 0.25, fascia);
    }

    for (let d of [-10, -4, 2, 8]) {
      if (i % 3 === 2 && d > 0) continue;
      box(x + d, 2.24, z + 7.6, 5.4, 4.5, 0.13, mat.garage);
      box(x + d, 5.45, z + 7.61, 5.39, 1.87, 0.19, mat.windows);
      box(x + d, 4.51, z + 8, 5.74, 0.16, 1.37, 0x383d3f);
      box(x + d - 2.76, 3.3, z + 7.61, 0.23, 6.6, 0.34, mat.trim_01);
    }
    obstacle(x, z, 28, 15);
    box(x, 0.18, z + 9.3, 27.6, 0.36, 3.5, mat.trim_01);
    for (let j of [-12, 12])
      box(x + j, h / 2, z + 7.83, 0.14, h, 0.19, 0x353b42);
    for (let j = -12; j <= 12; j += 6) {
      box(x + j, 0.45, z + 10, 0.17, 0.9, 0.17, 0xe1a729);
      box(x + j, 0.69, z + 10, 0.185, 0.134, 0.185, 0x1a1b1b);
    }
  }
  for (let i = 0; i < 34; i++) {
    let x = 22 + i * 3.92,
      z = -13.2 - x * 0.017;
    if (!clear(x, z, 0.86)) continue;
    box(x, 0.68, z, 3.91, 0.39, 0.145, 0x737576);
    box(x, 0.71, z - 0.02, 3.91, 0.1, 0.18, 0xa1a6a6);
    box(x, 0.39, z, 0.14, 0.83, 0.14, 0x616466);
    obstacle(x, z, 3.9, 0.18);
  }
}
