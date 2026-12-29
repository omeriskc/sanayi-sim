import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
import * as T from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const lens = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    speed: { value: 0 },
  },
  vertexShader:
    "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `uniform sampler2D tDiffuse;
 uniform float time,speed;varying vec2 v;
 void main(){
 vec2 d=v-.5;float edge=dot(d,d);
 vec2 offset=d*edge*.003;
 vec3 c=texture2D(tDiffuse,v).rgb;
 c.r=texture2D(tDiffuse,v+offset).r;
 c.b=texture2D(tDiffuse,v-offset).b;
 vec2 stepUV=d*edge*speed*.016;
 if(speed>.04){
 c=(c*2.+texture2D(tDiffuse,v-stepUV).rgb+texture2D(tDiffuse,v-stepUV*2.).rgb)/4.;
 }
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy+time,vec2(.06711,.005837))));
 c*=1.-.52*edge;
 c+=(grain-.5)*.022*sqrt(max(c,vec3(.001)));
 gl_FragColor=vec4(c,1.);
 }`,
};
export async function display() {
  const lite = new URLSearchParams(location.search).get("lite") === "1";
  const mobile = matchMedia("(pointer:coarse)").matches;
  const renderer = new T.WebGLRenderer({
    powerPreference: "high-performance",
    antialias: false,
  });
  document.body.prepend(renderer.domElement);
  renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    document.getElementById("garage").close();
    document.getElementById("gpu").showModal();
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(
      54,
      1,
      0.21,
      lite ? 208 : mobile ? 320 : 450,
    );
  const pm = new T.PMREMGenerator(renderer);
  pm.compileEquirectangularShader();
  const [sky, clouds, dusk] = await Promise.all(
    ["yard", "fouriesburg_mountain_cloudy", "industrial_sunset_puresky"].map(
      (name) => new RGBELoader().loadAsync("./assets/" + name + ".hdr"),
    ),
  );
  clouds.mapping = dusk.mapping = T.EquirectangularReflectionMapping;
  sky.mapping = T.EquirectangularReflectionMapping;
  scene.background = clouds;
  scene.backgroundBlurriness = 0;
  const base = pm.fromEquirectangular(sky);
  scene.environment = base.texture;
  const light = new T.DirectionalLight(0xffe3c6, 2),
    ambient = new T.HemisphereLight(0xe6efff, 0x8f877c, 0.48);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(lite ? 1024 : 2048);
  Object.assign(light.shadow.camera, {
    left: -26,
    right: 26,
    bottom: -26,
    top: 26,
    near: 0.5,
    far: 150,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.016;
  light.shadow.bias = -0.00018;
  const beam = new T.SpotLight(0xe5efff, 1800, 64, 0.53, 0.52);
  scene.add(beam, beam.target, light, light.target, ambient);
  const hdr = !lite && renderer.extensions.has("EXT_color_buffer_float");
  const composer = hdr ? new EffectComposer(renderer) : null;
  const post = new ShaderPass(lens);
  const bloom = hdr
    ? new UnrealBloomPass(new T.Vector2(256, 144), 0.23, 0.32, 1.48)
    : null;
  const aa = hdr ? new ShaderPass(FXAAShader) : null;
  if (hdr) {
    bloom.materialHighPassFilter.fragmentShader =
      bloom.materialHighPassFilter.fragmentShader.replace(
        "float v = luminance( texel.xyz );",
        "float v = texel.a > 1.01 ? max(texel.r,max(texel.g,texel.b)) : 0.0;",
      );
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloom);
    composer.addPass(post);
    composer.addPass(new OutputPass());
    composer.addPass(aa);
  }
  // Low-frequency local reflections. Keep the sky probe on phones.
  const local = hdr && !mobile && navigator.hardwareConcurrency >= 4;
  const cube = local
    ? new T.CubeCamera(
        0.25,
        180,
        new T.WebGLCubeRenderTarget(64, { type: T.HalfFloatType }),
      )
    : null;
  let probe,
    px = Infinity,
    pz = 0,
    scale = 1,
    slow = 0,
    mode = 0;
  function lighting(value) {
    mode = value;
    px = Infinity;
    const night = mode === 2;
    scene.fog = new T.FogExp2(
      [0xafb5b8, 0xcab9a6, 0x101721][mode],
      lite ? 0.0108 : night ? 0.009 : 0.0066,
    );
    scene.background = mode === 1 ? dusk : clouds;
    scene.backgroundIntensity = [0.76, 0.72, 0.014][mode];
    scene.environmentIntensity = [0.77, 0.58, 0.105][mode];
    light.color.set([0xfff4e9, 0xffcb94, 0x8ca4c9][mode]);
    light.intensity = [1.65, 2.25, 0.24][mode];
    ambient.intensity = [0.45, 0.26, 0.1][mode];
    renderer.toneMappingExposure = [0.88, 0.96, 1.18][mode];
    if (bloom) bloom.strength = night ? 0.33 : 0.19;
  }
  lighting(0);
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    let ratio =
      Math.min(
        devicePixelRatio,
        1.6,
        (lite ? 940 : mobile ? 1250 : 1820) / Math.max(innerWidth, innerHeight),
      ) * scale;
    renderer.setPixelRatio(ratio);
    if (aa)
      aa.uniforms.resolution.value.set(
        1 / (innerWidth * ratio),
        1 / (innerHeight * ratio),
      );
    renderer.setSize(innerWidth, innerHeight);
    composer?.setSize(
      Math.floor(innerWidth * ratio),
      Math.floor(innerHeight * ratio),
    );
    bloom?.setSize(
      Math.floor(innerWidth * ratio * 0.58),
      Math.floor(innerHeight * ratio * 0.58),
    );
  }
  addEventListener("resize", resize);
  resize();
  let look,
    arrival = 0.47;
  function draw(a, view, dt, car) {
    slow = Math.max(0, slow + (dt > 0.041 ? 1 : -0.4));
    if (slow > 29 && scale > 0.67) {
      scale *= 0.82;
      resize();
      slow = 0;
    }
    const { x, z, y, heading } = a;
    if (look == null || !dt || Math.abs(look - heading) > Math.PI)
      look = heading;
    look += (heading - look) * Math.min(1, dt * 8);
    const speed = Math.min(1, a.speed / 63);
    if (a.speed > 0.35) arrival *= Math.exp(-dt * 3.4);
    camera.fov = (camera.aspect < 1 ? 73 : 52) + speed * 9;
    camera.updateProjectionMatrix();
    let angle = look + [arrival, 0, Math.PI + 0.59, 0][view];
    const d = [6.85, 10.4, 5.9, 1.32][view] * (camera.aspect < 1 ? 1.24 : 1),
      h = [1.86, 4.6, 1.49, 1.57][view];
    const sx = Math.sin(angle),
      sz = Math.cos(angle),
      kick = (a.bump * 0.022 + a.hit * 0.085) * Math.sin(a.time * 85);
    camera.position.set(x - sx * d, h + y + kick, z + sz * d);
    const focus = [1.22, 3.8, 0, 6][view];
    camera.lookAt(
      x + sx * focus,
      y + [0.53, 0.5, 0.63, 1.02][view],
      z - sz * focus,
    );
    light.position.set(x - 28, [48, 16, 44][mode], z + 23);
    light.target.position.set(x, 0, z);
    beam.visible = a.lights;
    beam.position.set(
      x + Math.sin(heading) * 2.5,
      y + 0.78,
      z - Math.cos(heading) * 2.5,
    );
    beam.target.position.set(
      x + Math.sin(heading) * 19,
      0,
      z - Math.cos(heading) * 19,
    );
    if (cube && Math.hypot(x - px, z - pz) > 38) {
      px = x;
      pz = z;
      car.visible = false;
      cube.position.set(x, 1.25, z);
      scene.environment = base.texture;
      cube.update(renderer, scene);
      probe = pm.fromCubemap(cube.renderTarget.texture, probe);
      scene.environment = probe.texture;
      car.visible = true;
    }
    renderer.shadowMap.needsUpdate = true;
    post.uniforms.time.value = a.time % 30;
    post.uniforms.speed.value = speed;
    if (composer) composer.render(dt);
    else renderer.render(scene, camera);
  }
  return { scene, renderer, draw, lighting };
}
