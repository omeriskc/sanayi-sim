import { Vehicle } from "../src/physics.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const c = JSON.parse(fs.readFileSync("assets/cars/concept/car.json")),
  env = { mu: 1, height: () => 0 };
for (let grip of [1, 0.67]) {
  let a = new Vehicle(c),
    k = { gas: 0, brake: 0, clutch: 0, hand: 0, steer: 0 };
  env.mu = grip;
  function run(s) {
    for (let i = 0; i < s * 240; i++) a.step(1 / 240, k, env);
  }
  run(1);
  assert(Math.abs(a.w[0].load - c.mass * 9.81 * c.front * 0.5) < 3);
  k.gas = 1;
  run(6);
  console.log(grip, a.speed, a.gear, a.rpm);
  assert(a.speed > 13);
  k.gas = 0;
  k.brake = 1;
  run(0.3);
  assert(a.w[0].load > a.w[2].load);
  run(8);
  console.log(a.speed);
  assert(a.speed < 0.3);
  k.brake = 0;
  k.gas = 1;
  k.steer = 0.6;
  run(4);
  assert(Number.isFinite(a.x) && Math.abs(a.yaw) > 0.05);
}
// Exercise actual GLB transforms and damage in Node, without a GPU.
import { Scene } from "three";
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      fillRect() {},
      strokeRect() {},
      beginPath() {},
      arc() {},
      fill() {},
      lineTo() {},
      fillText() {},
      createRadialGradient: () => ({ addColorStop() {} }),
    }),
  }),
};
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 4, height: 4 });
const { rig } = await import("../src/model.js");
let data = fs.readFileSync("assets/cars/concept.glb");
let model = await rig(c, new Blob([data]), "./assets/cars/concept/");
let scene = new Scene();
scene.add(model.root);
assert.equal(Object.keys(model.parts).length, 17);
let a = new Vehicle(c);
a.step(1 / 240, { gas: 0, brake: 0, clutch: 0, steer: 0, hand: 0 }, env);
model.update(a, 0, 0.01);
function vertices() {
  const attr = model.parts.bumper_f.getObjectByProperty("isMesh", true).geometry
    .attributes.position;
  return Array.from({ length: attr.count }, (_, i) =>
    [attr.getX(i), attr.getY(i), attr.getZ(i)].map(Math.fround),
  );
}
let pos = vertices();
model.damage(a, -0.5, -2, 28);
assert.equal(model.parts.bumper_f.parent, scene);
assert.equal(scene.children.length, 3);
assert(a.w[0].bend < 0);
assert.notDeepEqual(pos, vertices());
model.restore();
assert.deepEqual(pos, vertices());
assert.equal(scene.children.length, 1);
console.log("17 parts, deformation, wheel damage, detachment and repair OK");
import { torque } from "../src/engine.js";
for (const name of ["concept", "sahin", "g20", "m340i"]) {
  const tune = JSON.parse(fs.readFileSync("assets/cars/" + name + "/car.json"));
  tune.auto = true;
  const a = new Vehicle(tune),
    k = { gas: 1, steer: 0, hand: 0, clutch: 0, brake: 0 };
  env.mu = 1;
  for (let i = 0; i < 240 * 22; i++) a.step(1 / 240, k, env);
  assert(a.gear > 2 && a.speed > 100 / 3.6, name + " failed to upshift");
  console.log(name, a.gear - 1, "gear", Math.round(a.speed * 3.6), "km/h");
  let stock = torque(tune, 4200);
  tune.stage = 2.5;
  assert(torque(tune, 4200) > stock);
  const b = new Vehicle(tune);
  k.brake = 1;
  for (let i = 0; i < 240 * 2; i++) b.step(1 / 240, k, env);
  assert(Math.abs(b.rpm - tune.launch) < 260 && b.speed < 0.02);
}
globalThis.sampleRate = 48000;
globalThis.AudioWorkletProcessor = class {
  port = {};
};
let processor;
globalThis.registerProcessor = (name, p) => {
  processor = new p();
};
await import("../src/engine-worklet.js");
for (let cyl of [4, 6, 8]) {
  processor.port.onmessage({
    data: {
      rpm: 4200,
      cyl,
      cam: 276,
      shift: cyl,
      boost: 1,
      load: 0.89,
      hit: 0.1,
      bump: 0,
      skid: 0.15,
      roll: 0.35,
      pop: 0,
    },
  });
  const output = new Float32Array(128);
  for (let i = 0; i < 150; i++) processor.process([], [[output]]);
  assert(
    output.every(Number.isFinite) && output.some((v) => Math.abs(v) > 0.015),
  );
}
console.log("AudioWorklet • 4/6/8 cylinders OK");

// Drive into a physical sign at 133 km/h and exercise repeated repairs.
import { TextureLoader, Texture } from "three";
import { world } from "../src/world.js";
const fetch0 = globalThis.fetch,
  load0 = TextureLoader.prototype.load;
globalThis.fetch = async (path) => ({
  json: async () => JSON.parse(fs.readFileSync(path, "utf8")),
});
TextureLoader.prototype.load = () => new Texture();
const map = await world(new Scene());
globalThis.fetch = fetch0;
TextureLoader.prototype.load = load0;
const controls = { gas: 0, clutch: 0, steer: 0, hand: 0, brake: 0 };
const orig = model.parts.hood.parent;
for (let cycle = 0; cycle < 10; cycle++) {
  const test = new Vehicle(c);
  Object.assign(test, { x: 9.4, z: 6.55, heading: Math.PI / 2, forward: 37 });
  test.w.forEach((w) => (w.spin = 37 / c.radius));
  let hit = 0;
  for (let i = 0; i < 320; i++) {
    if (i % 4 === 0) map.update(test, cycle % 3, false);
    test.step(1 / 240, controls, map);
    map.collide(test, (x, z, v) => {
      hit = Math.max(hit, v);
      model.damage(test, x, z, v);
    });
    if (i % 4 === 0) model.update(test, 0, 1 / 60);
  }
  assert(hit > 30 && test.x < 9.4 && Number.isFinite(test.speed));
  assert.equal(model.parts.hood.parent, scene);
  for (let i = 0; i < 4; i++) model.damage(test, 0.4, 2.12, 24);
  assert.equal(scene.children.length, 4);
  model.restore();
  assert.equal(model.parts.hood.parent, orig);
  assert.equal(scene.children.length, 1);
  assert.deepEqual(vertices(), pos);
}
console.log("10 sign crashes, reverse impacts and repairs OK");
