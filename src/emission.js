// Mark emitters in the HDR buffer's otherwise unused alpha channel.
// The lens pass outputs opaque pixels again, before display conversion.
export function emitter(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      "#include <dithering_fragment>\n gl_FragColor.a = 2.0;",
    );
  };
  material.needsUpdate = true;
  return material;
}
