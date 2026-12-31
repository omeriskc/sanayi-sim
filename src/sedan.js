// Original S16 mesh. Metres, Y up, nose towards -Z.
import * as T from "three";

import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
export function sedan(c) {
  const scale = 4.505 / c.length,
    axle = (c.wheelbase * scale) / 2,
    tyre = c.radius * scale;
  const classic = c.length < 4.35;
  const root = new T.Group(),
    pi = Math.PI;
  function group(name) {
    const g = new T.Group();
    root.add(g);
    g.name = name;
    return g;
  }
  const shell = group("chassis"),
    hood = group("hood"),
    front = group("bumper_f"),
    rear = group("bumper_r");
  function mat(name, color, m = 0.1, r = 0.4) {
    return Object.assign(
      new T.MeshStandardMaterial({ color, metalness: m, roughness: r }),
      { name },
    );
  }
  let paint = mat("paint", 0xbe3821, 0.5, 0.23),
    glass = mat("glass", 0x142437, 0.65, 0.14),
    trim = mat("rubber", 0x14161a, 0, 0.78),
    chrome = mat("chrome", 0xb3bac3, 0.85, 0.23),
    rim = mat("rim", 0xece8de, 0.75, 0.24),
    tail = mat("tail", 0xfa0304),
    lamp = mat("headlight", 0xffe8b6),
    amber = mat("amber", 0xff7300),
    disc = mat("disc", 0x66707a, 0.68);
  function add(parent, g, m, x = 0, y = 0, z = 0) {
    let o = new T.Mesh(g, m);
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function panel(p, m, x, y, z, w, h, d, r = 0.01) {
    return add(p, new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z);
  }
  function profile(points, m, width, r) {
    let s = new T.Shape();
    s.moveTo(...points[0]);
    for (let [z, y] of points.slice(1)) s.lineTo(z, y);
    let g = new T.ExtrudeGeometry(s, {
      depth: width,
      bevelSize: r,
      bevelThickness: r,
      bevelSegments: 6,
    });
    g.translate(0, 0, -width / 2);
    g.rotateY(-pi / 2);
    add(shell, g, m);
  }
  let outline = [
    [-2.13, 0.82],
    [-2.07, 0.89],
    [-1.1, 0.96],
    [1.45, 1],
    [2.13, 0.97],
    [2.15, 0.28],
  ];
  for (let z of [axle, -axle])
    for (let i = 0; i <= 40; i++)
      outline.push([
        z + (tyre + 0.092) * Math.cos((pi * i) / 40),
        0.265 + (2 * tyre - 0.135) * Math.sin((pi * i) / 40),
      ]);
  outline.push([-2.14, 0.28]);
  // Avoid an implicit origin in traced outlines.
  profile(outline, paint, 1.63, 0.042);
  profile(
    [
      [-1.16, 0.95],
      [-0.49, 1.407],
      [0.74, 1.41],
      [1.43, 0.99],
    ],
    glass,
    1.44,
    0.022,
  );
  panel(shell, paint, 0, 1.441, 0.129, 1.51, 0.077, 1.34, 0.038);
  panel(hood, paint, 0, 0.934, -1.63, 1.52, 0.053, 1.04, 0.024).rotation.x =
    -0.061;
  panel(shell, paint, 0, 1.002, 1.75, 1.58, 0.065, 0.76, 0.03);
  panel(shell, trim, 0, 1.056, 2.09, 1.61, 0.055, 0.13, 0.027);
  for (let s of [-1, 1]) {
    let x = s * 0.748;
    for (let [z, a, w] of [
      [-0.83, 0.97, 0.066],
      [0.1, 0, 0.065],
      [1.087, -0.96, 0.16],
    ])
      panel(
        shell,
        a ? paint : trim,
        x,
        1.2,
        z,
        0.07,
        a ? 0.824 : 0.46,
        w,
      ).rotation.x = a;
    panel(shell, chrome, x, 1.005, 0.12, 0.04, 0.023, 2.57);
    panel(shell, trim, s * 0.864, 0.527, 0, 0.014, 0.057, 1.73);
    panel(shell, trim, s * 0.845, 0.24, 0, 0.08, 0.088, 1.7);
    for (let z of [-0.832, 0.1, 0.862])
      panel(shell, trim, s * 0.859, 0.614, z, 0.004, 0.674, 0.009);
    for (let z of [-0.04, 0.714])
      panel(shell, chrome, s * 0.87, 0.854, z, 0.043, 0.039, 0.158, 0.018);
    panel(shell, trim, s * 0.864, 1.063, -0.788, 0.31, 0.132, 0.151, 0.056);
    panel(shell, glass, s * 0.886, 1.073, -0.71, 0.229, 0.091, 0.012);
    for (let p of [rear, front]) {
      let f = p === rear ? 1 : -1;
      if (s === 1) {
        panel(
          p,
          classic ? trim : paint,
          0,
          0.426,
          f * 2.135,
          1.74,
          0.305,
          0.21,
          0.078,
        );
        panel(p, trim, 0, 0.51, f * 2.163, 1.768, 0.117, 0.179, 0.054);
        panel(p, trim, 0, 0.267, f * 2.148, 1.722, 0.094, 0.165, 0.042);
      }
      panel(p, trim, s * 0.605, 0.737, f * 2.175, 0.5, 0.246, 0.076, 0.03);
      panel(
        p,
        f === 1 ? tail : lamp,
        s * 0.567,
        0.753,
        f * 2.218,
        0.361,
        0.148,
        0.049,
        0.018,
      );
      panel(p, amber, s * 0.791, 0.753, f * 2.218, 0.078, 0.148, 0.049);
      for (let j = 0; j < 4; j++)
        panel(
          p,
          trim,
          s * 0.604,
          0.686 + j * 0.041,
          f * 2.245,
          0.453,
          0.006,
          0.004,
        );
    }
  }
  for (let p of [front, rear]) {
    let f = p === rear ? 1 : -1;
    panel(p, trim, 0, 0.728, f * 2.177, 0.788, 0.253, 0.08);
    if (f < 0)
      for (let i = 0; i < 7; i++)
        panel(p, chrome, 0, 0.627 + i * 0.031, f * 2.221, 0.751, 0.008, 0.01);
  }
  for (let x of [0.42, 0.54])
    add(
      rear,
      new T.CylinderGeometry(0.049, 0.049, 0.31, 32),
      chrome,
      x,
      0.199,
      2.09,
    ).rotation.x = pi / 2;
  for (let s of [-1, 1])
    for (let f of [-1, 1]) {
      let g = group("wheel_" + (f < 0 ? "f" : "r") + (s < 0 ? "l" : "r"));
      g.position.set(s * 0.745, tyre, f * axle);
      g.scale.set(1, tyre / 0.317, tyre / 0.317);
      function ring(m, r, t, x) {
        add(g, new T.TorusGeometry(r, t, 14, 64), m, x * s).rotation.y = pi / 2;
      }
      function cyl(m, r, d, x) {
        add(g, new T.CylinderGeometry(r, r, d, 64), m, x * s).rotation.z =
          pi / 2;
      }
      cyl(trim, 0.315, 0.145, 0);
      ring(trim, 0.263, 0.052, 0.049);
      ring(trim, 0.263, 0.052, -0.049);
      for (let i = -2; i <= 2; i++) ring(trim, 0.313, 0.004, i * 0.029);
      cyl(disc, 0.181, 0.023, 0.055);
      ring(chrome, 0.201, 0.014, 0.094);
      ring(rim, 0.192, 0.009, 0.096);
      for (let j = 0; j < 10; j++) {
        let a = (j * pi) / 5;
        panel(
          g,
          rim,
          s * 0.086,
          0.106 * Math.cos(a),
          0.106 * Math.sin(a),
          0.033,
          0.183,
          0.026,
          0.009,
        ).rotation.x = a + 0.085;
        if (j % 2 === 0)
          add(
            g,
            new T.CylinderGeometry(0.009, 0.009, 0.019, 10),
            trim,
            s * 0.111,
            0.034 * Math.cos(a),
            0.034 * Math.sin(a),
          ).rotation.z = pi / 2;
      }
      cyl(rim, 0.053, 0.044, 0.088);
      cyl(trim, 0.02, 0.01, 0.109);
    }
  let steering = group("steering_wheel");
  steering.position.set(-0.38, 1.08, -0.52);
  add(steering, new T.TorusGeometry(0.173, 0.018, 12, 40), trim);
  panel(steering, trim, 0, 0, 0, 0.32, 0.046, 0.04);
  // Interior visible through tinted glazing
  panel(shell, trim, 0, 0.976, -0.79, 1.43, 0.09, 0.45, 0.04);
  panel(shell, trim, 0, 1.01, 0.88, 1.42, 0.13, 0.38, 0.05);
  for (const x of [-0.37, 0.37]) {
    panel(shell, trim, x, 1.018, 0.22, 0.49, 0.35, 0.14, 0.065).rotation.x =
      0.19;
    panel(shell, trim, x, 1.255, 0.26, 0.255, 0.155, 0.125, 0.046);
    panel(rear, trim, x, 0.334, 2.24, 0.13, 0.036, 0.02);
  }
  panel(shell, tail, 0, 1.105, 1.18, 0.34, 0.043, 0.055);
  for (let g of root.children) {
    let batches = new Map();
    for (let o of g.children) {
      o.updateMatrix();
      let a = batches.get(o.material) || [];
      a.push(
        (o.geometry.index
          ? o.geometry.toNonIndexed()
          : o.geometry
        ).applyMatrix4(o.matrix),
      );
      batches.set(o.material, a);
    }
    g.clear();
    for (let [m, a] of batches) {
      const mesh = add(g, mergeVertices(mergeGeometries(a)), m);
      if (m === rim) mesh.name = "rim_" + g.name.slice(-2);
    }
  }
  return root;
}
