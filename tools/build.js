import { build } from "esbuild";
import fs from "node:fs";
import crypto from "node:crypto";
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist/draco", { recursive: true });
for (let path of [
  "index.html",
  "guncelle.html",
  "game.css",
  "manifest.json",
  "assets",
  "textures",
])
  fs.cpSync(path, "dist/" + path, { recursive: true });
const cars = fs
  .readdirSync("assets/cars", { recursive: true })
  .filter((f) => /\.gl(tf|b)$/i.test(f))
  .map((f) => f.replaceAll("\\", "/"));
fs.writeFileSync("dist/cars.json", JSON.stringify(cars));
fs.copyFileSync("src/engine-worklet.js", "dist/engine-worklet.js");
fs.cpSync("node_modules/three/examples/jsm/libs/basis", "dist/basis", {
  recursive: true,
});
let three = "node_modules/three/";
fs.copyFileSync(three + "LICENSE", "dist/three.txt");
for (let f of [
  "draco_decoder.js",
  "draco_decoder.wasm",
  "draco_wasm_wrapper.js",
])
  fs.copyFileSync(
    three + "examples/jsm/libs/draco/gltf/" + f,
    "dist/draco/" + f,
  );
await build({
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  format: "esm",
  outfile: "dist/app.js",
});
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((f) => fs.statSync("dist/" + f).isFile());
const hash = crypto.createHash("sha256");
for (let f of [...files.map((f) => "dist/" + f), "tools/sw-template.js"])
  hash.update(f).update(fs.readFileSync(f));
fs.writeFileSync(
  "dist/sw.js",
  fs
    .readFileSync("tools/sw-template.js", "utf8")
    .replace("VERSION", hash.digest("hex").slice(0, 16))
    .replace(
      "FILES",
      JSON.stringify(files.map((f) => "./" + f.replaceAll("\\", "/"))),
    ),
);
// The repository can be served directly by branch-based Pages as well as Actions.
for (const path of [
  "app.js",
  "engine-worklet.js",
  "sw.js",
  "basis",
  "draco",
  "three.txt",
  "cars.json",
])
  fs.cpSync("dist/" + path, path, { recursive: true });
