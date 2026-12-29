import { build } from "esbuild";
import fs from "node:fs";
import crypto from "node:crypto";
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist/draco", { recursive: true });
for (let path of ["index.html", "manifest.json", "assets", "textures"])
  fs.cpSync(path, "dist/" + path, { recursive: true });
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
for (let f of [...files.map((f) => "dist/" + f), "sw.js"])
  hash.update(f).update(fs.readFileSync(f));
fs.writeFileSync(
  "dist/sw.js",
  fs
    .readFileSync("sw.js", "utf8")
    .replace("VERSION", hash.digest("hex").slice(0, 16))
    .replace("FILES", JSON.stringify(files.map(f=>"./"+f.replaceAll("\\","/")))),
);
