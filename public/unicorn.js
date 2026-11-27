/* One parsed model shared by all contestants; clones reuse GPU geometry and textures. */
let unicornAsset;
function loadUnicorn(scene) {
  if (unicornAsset) return unicornAsset;
  unicornAsset = new Promise((resolve, reject) => {
    const source = document.createElement('a-entity');
    source.setAttribute('visible', false);
    source.addEventListener('model-loaded', () => resolve(source.getObject3D('mesh')), {once: true});
    source.addEventListener('model-error', reject, {once: true});
    source.setAttribute('gltf-model', '/models/unicorn.glb');
    scene.appendChild(source);
  });
  return unicornAsset;
}
AFRAME.registerComponent('unicorn-model', {
  init() {
    this.disposed = false;
    loadUnicorn(this.el.sceneEl).then(source => {
      if (this.disposed) return;
      const model = source.clone(true);
      // Match the existing shop and runway accessory coordinate system.
      model.scale.multiplyScalar(.86);
      this.el.setObject3D('unicorn', model);
      this.el.querySelector('.unicorn-fallback')?.setAttribute('visible', false);
      const status = document.querySelector('#model-status');
      if (status) status.textContent = 'Studio unicorns loaded: chestnut coats and rainbow hair.';
    }).catch(() => {
      if (this.disposed) return;
      const status = document.querySelector('#model-status');
      if (status) status.textContent = 'Using classic unicorns. Restart npm run dev and refresh to load the studio model.';
    });
  },
  remove() {
    this.disposed = true;
    this.el.removeObject3D('unicorn');
    // Shared geometry and materials belong to the scene, not individual contestants.
  }
});
