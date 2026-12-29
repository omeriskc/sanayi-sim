import * as T from "three";
export async function surfaces(scene) {
  const slots = await (await fetch("./textures/map.json")).json();
  const loader = new T.TextureLoader();
  function load(path, srgb = true) {
    let map = loader.load("./textures/" + path);
    if (srgb) map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    return map;
  }
  function surface(folder, repeat = 1) {
    let m = new T.MeshStandardMaterial(),
      maps = new Map();
    for (let key of ["map", "normalMap", "roughnessMap", "aoMap"]) {
      let name = slots[folder]?.[key];
      if (!name) continue;
      if (!maps.has(name))
        maps.set(name, load(folder + "/" + name, key === "map"));
      m[key] = maps.get(name);
      m[key].repeat.set(repeat, repeat);
    }
    m.normalScale.setScalar(0.49);
    return m;
  }
  const wall = surface("facades");
  const asphalt = surface("dosab_asphalt"),
    patch = surface("worn");
  // Project at metre scale even for long instanced segments.
  for (const m of [asphalt, patch]) {
    m.normalScale.setScalar(0.44);
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <uv_vertex>",
        `
 #include <uv_vertex>
 vec2 planeUV=(instanceMatrix*vec4(position,1.)).xz*.143;
 vMapUv=planeUV;
 #ifdef USE_NORMALMAP
 vNormalMapUv=planeUV;
 #endif
 #ifdef USE_ROUGHNESSMAP
 vRoughnessMapUv=planeUV;
 #endif
 #ifdef USE_AOMAP
 vAoMapUv=planeUV;
 #endif`,
      );
    };
  }
  const groundMat = slots.satellite
    ? new T.MeshStandardMaterial({ map: load("ground/" + slots.satellite) })
    : surface("ground", 210);
  const ground = new T.Mesh(
    new T.PlaneGeometry(3145, 3554, 128, 128),
    groundMat,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(127.5, -0.082, -179.9);
  ground.receiveShadow = true;
  scene.add(ground);
  const extra = {};
  for (let name of ["brick", "garage", "doors", "windows", "trim_01"]) {
    let m = new T.MeshStandardMaterial({
      map: load("facades/" + name + ".jpg"),
    });
    if (name === "windows") {
      m.map.repeat.set(1, 0.7);
      m.metalness = 0.46;
      m.roughness = 0.34;
    }
    if (name === "garage") m.map.repeat.y = 0.55;
    if (name === "brick") m.map.repeat.set(4, 3);
    extra[name] = m;
  }
  return { asphalt, patch, wall, ...extra };
}
