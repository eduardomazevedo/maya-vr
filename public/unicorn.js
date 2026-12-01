/* One parsed model shared by all contestants; clones reuse GPU geometry and textures. */
const UNICORN_PALETTES = [
  {name: 'Chestnut sunset', coat: '#a96640', hair: ['#dc5359','#ee9250','#f5cd68','#7ab778','#64abd0','#9582ca','#ce78aa']},
  {name: 'Pearl rainbow', coat: '#efe7db', hair: ['#e7859c','#edb388','#eedb98','#a4ccb0','#9bc8e2','#b8a7d6','#dbadd0']},
  {name: 'Rose garden', coat: '#d99eb3', hair: ['#be526f','#da7e9b','#edc28b','#91bb9c','#8cbad1','#aa8bc5','#d29abd']},
  {name: 'Lilac dream', coat: '#b8a5d5', hair: ['#ce7baf','#dca0c0','#e8d3a5','#9ac1ad','#86b8d8','#8c7dbd','#b992cc']},
  {name: 'Blue lagoon', coat: '#97c2d7', hair: ['#db8eae','#e5bca1','#e8d5a1','#83bda7','#6da9cb','#9b96cf','#c7a1d0']},
  {name: 'Mint meadow', coat: '#a5cbb5', hair: ['#d78c9e','#e9b48f','#e4d49a','#78b59c','#86b9ce','#a49bcb','#ccacc7']}
];
const UNICORN_HAIR = ['Ruby','Tangerine','Gold','Leaf','Azure','Violet','Rose'];
let unicornInstance = 0;
let unicornAsset;
function loadUnicorn(scene) {
  if (unicornAsset) return unicornAsset;
  unicornAsset = new Promise((resolve, reject) => {
    const source = document.createElement('a-entity');
    source.setAttribute('visible', false);
    source.addEventListener('model-loaded', () => resolve(source.getObject3D('mesh')), {once: true});
    source.addEventListener('model-error', reject, {once: true});
    source.setAttribute('gltf-model', './models/unicorn.glb');
    scene.appendChild(source);
  });
  return unicornAsset;
}
AFRAME.registerComponent('unicorn-model', {
  init() {
    this.disposed = false;
    this.paletteOffset = unicornInstance++ % UNICORN_PALETTES.length;
    this.paletteMaterials = [];
    this.coatColor = new AFRAME.THREE.Color();
    this.colorTarget = new AFRAME.THREE.Color();
    this.nextPaletteUpdate = 0;
    loadUnicorn(this.el.sceneEl).then(source => {
      if (this.disposed) return;
      const model = source.clone(true);
      // Only color-changing materials are private. Geometry and texture maps stay shared.
      const copies = new Map();
      model.traverse(part => {
        if (!part.isMesh) return;
        const copy = original => {
          const hair = UNICORN_HAIR.findIndex(name => original.name === `Game Mane ${name}`);
          const coat = original.name === 'Baked chestnut coat';
          if (!coat && hair < 0) return original;
          if (copies.has(original)) return copies.get(original);
          const material = original.clone();
          if (coat) {
            // Recolor the baked coat's light/dark detail, including its darker muzzle.
            // Simple multiplication would keep pearl and mint coats brown.
            material.onBeforeCompile = shader => {
              shader.uniforms.unicornCoat = {value: this.coatColor};
              shader.fragmentShader = 'uniform vec3 unicornCoat;\n' + shader.fragmentShader;
              shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
                '#include <map_fragment>\n' +
                'float coatShade = clamp(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.095, 0.18, 1.2);\n' +
                'diffuseColor.rgb = unicornCoat * coatShade;');
            };
            material.customProgramCacheKey = () => 'unicorn-coat-palette-v1';
          }
          copies.set(original, material);
          this.paletteMaterials.push({material, hair, coat});
          return material;
        };
        part.material = Array.isArray(part.material) ? part.material.map(copy) : copy(part.material);
      });
      this.applyPalette(0);
      // Match the existing shop and runway accessory coordinate system.
      model.scale.multiplyScalar(.86);
      this.el.setObject3D('unicorn', model);
      this.el.querySelector('.unicorn-fallback')?.setAttribute('visible', false);
      const status = document.querySelector('#model-status');
      if (status) status.textContent = 'Studio unicorns loaded: six gently changing coat and rainbow-hair palettes.';
    }).catch(() => {
      if (this.disposed) return;
      const status = document.querySelector('#model-status');
      if (status) status.textContent = 'Using classic unicorns. Restart npm run dev and refresh to load the studio model.';
    });
  },
  applyPalette(time) {
    // Hold each palette for 20 seconds, then blend to the next over four seconds.
    const cycle = time / 24000 + this.paletteOffset;
    const index = Math.floor(cycle);
    let blend = Math.max(0, ((cycle - index) * 24 - 20) / 4);
    blend = blend * blend * (3 - 2 * blend);
    const from = UNICORN_PALETTES[index % UNICORN_PALETTES.length];
    const to = UNICORN_PALETTES[(index + 1) % UNICORN_PALETTES.length];
    this.coatColor.set(from.coat).lerp(this.colorTarget.set(to.coat), blend);
    for (const entry of this.paletteMaterials) {
      if (entry.hair >= 0) entry.material.color.set(from.hair[entry.hair])
        .lerp(this.colorTarget.set(to.hair[entry.hair]), blend);
    }
  },
  tick(time) {
    if (time < this.nextPaletteUpdate || !this.paletteMaterials.length) return;
    this.nextPaletteUpdate = time + 100;
    this.applyPalette(time);
  },
  remove() {
    this.disposed = true;
    this.el.removeObject3D('unicorn');
    for (const {material} of this.paletteMaterials) material.dispose();
    // Shared geometry and textures belong to the scene, not individual contestants.
  }
});
