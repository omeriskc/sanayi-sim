const key = "sanayi-15f4d21ea16d06f6";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) => c.addAll(["./", ...["./app.js","./cars.json","./engine-worklet.js","./game.css","./guncelle.html","./index.html","./manifest.json","./three.txt","./assets/180.png","./assets/192.png","./assets/512.png","./assets/credits.txt","./assets/dosab.json","./assets/draco-license.txt","./assets/fouriesburg_mountain_cloudy.hdr","./assets/industrial_sunset_puresky.hdr","./assets/meshoptimizer.txt","./assets/yard.hdr","./basis/README.md","./basis/basis_transcoder.js","./basis/basis_transcoder.wasm","./draco/draco_decoder.js","./draco/draco_decoder.wasm","./draco/draco_wasm_wrapper.js","./textures/map.json","./textures/shrub_02.png","./textures/tree_small_02.png","./assets/cars/concept.glb","./textures/dosab_asphalt/arm.jpg","./textures/dosab_asphalt/base.jpg","./textures/dosab_asphalt/normal.jpg","./textures/facades/arm.jpg","./textures/facades/base.jpg","./textures/facades/brick.jpg","./textures/facades/doors.jpg","./textures/facades/garage.jpg","./textures/facades/normal.jpg","./textures/facades/trim_01.jpg","./textures/facades/windows.jpg","./textures/ground/arm.jpg","./textures/ground/base.jpg","./textures/ground/normal.jpg","./textures/street/concrete_pavement_02.jpg","./textures/street/grass_ground.jpg","./textures/worn/arm.jpg","./textures/worn/base.jpg","./textures/worn/normal.jpg","./assets/cars/concept/car.json","./assets/cars/g20/car.json","./assets/cars/m340i/car.json","./assets/cars/sahin/car.json"]].map(path => new Request(new URL(path,self.registration.scope), {cache:"reload"}))))
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("sanayi-") && k !== key)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
self.onfetch = (e) => {
  if (
    e.request.method === "GET" &&
    e.request.url.startsWith(self.registration.scope)
  )
    e.respondWith(
      caches
        .open(key)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
};
