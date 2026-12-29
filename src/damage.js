import * as T from "three";

// Prepare writable, non-interleaved position buffers before the first frame.
// Shared indices, UVs and authored shading remain untouched at impact.
export function crumpleZone(body) {
  const entries = [],
    local = new T.Vector3(),
    center = new T.Vector3();
  let available = 450000;
  body.updateWorldMatrix(true, true);
  body.traverse((mesh) => {
    const g = mesh.geometry,
      src = g?.attributes?.position;
    if (
      !mesh.isMesh ||
      mesh.isSkinnedMesh ||
      !src ||
      src.count > available ||
      g.morphAttributes.position?.length
    )
      return;
    available -= src.count;
    const writable = new T.BufferGeometry();
    writable.setIndex(g.index);
    for (const [name, attr] of Object.entries(g.attributes))
      writable.setAttribute(name, attr);
    writable.groups = g.groups.slice();
    writable.setDrawRange(g.drawRange.start, g.drawRange.count);
    const position = new T.BufferAttribute(
      new Float32Array(src.count * 3),
      3,
    ).setUsage(T.DynamicDrawUsage);
    const rest = new Float32Array(src.count * 3);
    const toCar = mesh.matrixWorld,
      fromCar = toCar.clone().invert();
    const bounds = new T.Box3();
    for (let i = 0; i < src.count; i++) {
      local.fromBufferAttribute(src, i);
      position.setXYZ(i, local.x, local.y, local.z);
      local.applyMatrix4(toCar);
      local.toArray(rest, 3 * i);
      bounds.expandByPoint(local);
    }
    mesh.geometry = writable.setAttribute("position", position);
    entries.push({
      position,
      src,
      strength: new Float32Array(src.count),
      rest,
      bounds,
      fromCar,
      dirty: false,
    });
  });
  const delta = new T.Vector3();
  return {
    reset() {
      for (const entry of entries) {
        if (!entry.dirty) continue;
        const { position, src } = entry;
        for (let i = 0; i < src.count; i++)
          position.setXYZ(i, src.getX(i), src.getY(i), src.getZ(i));
        position.needsUpdate = true;
        entry.strength.fill(0);
        entry.dirty = false;
      }
    },
    dent(x, z, speed) {
      center.set(x, 0.65, z);
      const radius = 1.28,
        depth = Math.min(0.28, speed * 0.014);
      for (const entry of entries) {
        const { bounds, rest, position, fromCar } = entry;
        if (bounds.distanceToPoint(center) > radius) continue;
        let changed = false;
        for (let j = 0; j < rest.length; j += 3) {
          const dx = rest[j] - x,
            dy = rest[j + 1] - 0.65,
            dz = rest[j + 2] - z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= radius * radius) continue;
          const crush = depth * (1 - Math.sqrt(d2) / radius) ** 2;
          delta
            .set(
              rest[j] - crush * x,
              rest[j + 1] + crush * Math.sin(rest[j] * 17) * 0.44,
              rest[j + 2] - crush * z,
            )
            .applyMatrix4(fromCar);
          const i = j / 3;
          if (crush > entry.strength[i]) {
            entry.strength[i] = crush;
            position.setXYZ(i, delta.x, delta.y, delta.z);
            changed = true;
          }
        }
        if (changed) {
          position.needsUpdate = true;
          entry.dirty = true;
        }
      }
    },
  };
}
