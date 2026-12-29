import { Vehicle } from "../src/physics.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const c = JSON.parse(fs.readFileSync("assets/cars/16/car.json")),
  env = { mu: 1, height: () => 0 };
for (let grip of [1, 0.67]) {
  let a = new Vehicle(c),
    k = { gas: 0, brake: 0, clutch: 0, hand: 0, steer: 0 };
  env.mu = grip;
  function run(s) {
    for (let i = 0; i < s * 240; i++) a.step(1 / 240, k, env);
  }
  run(1);
  assert(Math.abs(a.w[0].load - c.mass * 9.81 * 0.26) < 3);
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
      fillText() {},
      createRadialGradient: () => ({ addColorStop() {} }),
    }),
  }),
};
const { rig } = await import("../src/model.js");
let data = fs.readFileSync("assets/cars/16/sedan.glb");
let model = await rig(c, new Blob([data]), "./assets/cars/16/");
let scene = new Scene();
scene.add(model.root);
assert.equal(Object.keys(model.parts).length, 9);
let a = new Vehicle(c);
a.step(1 / 240, { gas: 0, brake: 0, clutch: 0, steer: 0, hand: 0 }, env);
model.update(a, 0, 0.01);
let pos =
  model.parts.bumper_f.children[0].geometry.attributes.position.array.slice();
model.damage(a, 0.5, -2, 28);
assert(!model.parts.bumper_f.visible);
assert.equal(scene.children.length, 3);
assert(a.w[1].bend > 0);
assert.notDeepEqual(
  pos,
  model.parts.bumper_f.children[0].geometry.attributes.position.array,
);
model.restore();
assert.deepEqual(
  pos,
  model.parts.bumper_f.children[0].geometry.attributes.position.array,
);
assert.equal(scene.children.length, 1);
console.log("9 parts, deformation, wheel damage, detachment and repair OK");
