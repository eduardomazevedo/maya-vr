/* All art is built locally; no models, fonts, or controller downloads. */
const T = AFRAME.THREE;

AFRAME.registerComponent('sign', {
  dependencies: ['geometry', 'material'],
  schema: { text: {type: 'string'}, color: {default: '#6935a0'} },
  init() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 2048; this.canvas.height = 256;
    this.texture = new T.CanvasTexture(this.canvas);
    this.material = new T.MeshBasicMaterial({map: this.texture, transparent: true,
      side: T.DoubleSide, depthTest: this.el.id !== 'vr-wallet', depthWrite: false});
    this.el.getObject3D('mesh').material = this.material;
    if (this.el.id === 'vr-wallet') this.el.getObject3D('mesh').renderOrder = 1000;
  },
  update() {
    const ctx = this.canvas.getContext('2d');
    ctx.clearRect(0, 0, 2048, 256);
    ctx.font = 'bold 132px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // A translucent backing keeps the wallet readable against sky and clouds.
    ctx.fillStyle = '#fff7f0dd'; ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = this.data.color;
    ctx.fillText(this.data.text, 1024, 128, 2000);
    this.texture.needsUpdate = true;
  },
  remove() { this.texture.dispose(); this.material.dispose(); }
});

function pathPoint(t) {
  return new T.Vector3(4 * Math.sin(t * Math.PI * 2), 3.8 * Math.sin(t * Math.PI), -4 - 32 * t);
}

function make(tag, attributes, parent) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  parent.appendChild(el);
  return el;
}

AFRAME.registerComponent('rainbow-world', {
  init() {
    this.coins = []; this.dancers = [];
    this.build = this.build.bind(this);
    if (this.el.hasLoaded) this.build();
    else this.el.addEventListener('loaded', this.build, {once: true});
  },
  build() {
    this.coins = [];
    this.dancers = [];
    this.money = 0;
    this.viewer = new T.Vector3();
    const colors = ['#ff8bb7', '#ffb77e', '#ffe888', '#a8ecb6', '#8cdbff', '#b8a0ff', '#e7a4f3'];
    // Seven ribbons form a broad, gently rising rainbow road through the sky.
    colors.forEach((color, lane) => {
      const vertices = [];
      for (let i = 0; i < 100; i++) {
        const a = pathPoint(i / 100), b = pathPoint((i + 1) / 100);
        const l = (lane - 3.5) * .55, r = l + .55;
        vertices.push(a.x+l,a.y,a.z, b.x+l,b.y,b.z, a.x+r,a.y,a.z,
          a.x+r,a.y,a.z, b.x+l,b.y,b.z, b.x+r,b.y,b.z);
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      geometry.computeVertexNormals();
      this.el.object3D.add(new T.Mesh(geometry, new T.MeshStandardMaterial({color, side: T.DoubleSide, roughness: .9})));
    });
    [0.13, .34, .56, .78, .96].forEach((t, index) => {
      const point = pathPoint(t);
      const stage = make('a-entity', {position: `${point.x} ${point.y + .05} ${point.z}`}, this.el);
      const unicorn = document.querySelector('#unicorn-template').content.firstElementChild.cloneNode(true);
      unicorn.setAttribute('scale', '.7 .7 .7');
      stage.appendChild(unicorn);
      // Low-poly candyfloss puffs around the body and mane.
      for (let i = 0; i < 9; i++) {
        const angle = i * Math.PI * 2 / 9;
        make('a-sphere', {position: `${Math.cos(angle)*.61} ${1.22 + Math.sin(angle)*.28} .12`,
          radius: .25, 'segments-width': 8, 'segments-height': 6, color: i % 2 ? '#ffd6ef' : '#ffb3e1'}, unicorn);
      }
      this.dancers.push({el: unicorn, phase: index * 1.3});
    });
    // First coin directly ahead, followed by a trail above the rainbow.
    const points = [new T.Vector3(0, 1.6, -1.7)];
    for (let i = 0; i <= 20; i++) points.push(pathPoint(i / 20).add(new T.Vector3(0, 1.6, 0)));
    points.forEach((point, index) => {
      const coin = make('a-entity', {position: `${point.x} ${point.y} ${point.z}`}, this.el);
      make('a-cylinder', {radius: .24, height: .075, rotation: '90 0 0', color: '#ffc831', metalness: .35, roughness: .3, 'segments-radial': 20}, coin);
      make('a-plane', {position: '0 0 .042', width: .34, height: .12, sign: 'text: $; color: #925800'}, coin);
      this.coins.push({el: coin, point, index, collected: false});
    });
    // Fluffy clouds beside the course, kept sparse for Quest 2.
    for (let i = 0; i < 12; i++) {
      const p = pathPoint(i / 11);
      const cloud = make('a-entity', {position: `${p.x + (i % 2 ? 6 : -6)} ${p.y - 1} ${p.z}`}, this.el);
      for (let j = 0; j < 3; j++) make('a-sphere', {position: `${j*.9} ${j%2*.3} 0`, scale: '1.2 .65 .8', color: '#fff5fc', 'segments-width': 10, 'segments-height': 8}, cloud);
    }
  },
  tick(time) {
    const camera = this.el.camera;
    if (!camera || !this.viewer) return;
    camera.getWorldPosition(this.viewer);
    for (const dancer of this.dancers) {
      const beat = time / 240 + dancer.phase;
      dancer.el.object3D.position.y = .08 + Math.abs(Math.sin(beat)) * .28;
      dancer.el.object3D.rotation.z = Math.sin(beat) * .13;
      dancer.el.object3D.rotation.y = Math.sin(beat * .5) * .35;
    }
    for (const coin of this.coins) {
      if (coin.collected) continue;
      coin.el.object3D.rotation.y = time / 650 + coin.index;
      if (this.viewer.distanceToSquared(coin.point) < .85 * .85) {
        coin.collected = true;
        coin.el.object3D.visible = false;
        this.money++;
        document.querySelector('#wallet').textContent = `Coins: ${this.money} · Maya money: $${this.money} (pretend)`;
        document.querySelector('#vr-wallet').setAttribute('sign', 'text',
          this.money === this.coins.length ? `All ${this.money} coins! Maya money: $${this.money}` : `Coins: ${this.money} | Maya money: $${this.money}`);
      }
    }
  }
});

AFRAME.registerComponent('flight-controls', {
  init() {
    this.keys = new Set();
    this.forward = new T.Vector3(); this.right = new T.Vector3();
    this.up = new T.Vector3(0, 1, 0); this.move = new T.Vector3();
    this.snapped = false;
    this.keydown = event => {
      if (['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyR','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) {
        event.preventDefault(); this.keys.add(event.code);
      }
    };
    this.keyup = event => this.keys.delete(event.code);
    this.clear = () => this.keys.clear();
    window.addEventListener('keydown', this.keydown);
    window.addEventListener('keyup', this.keyup);
    window.addEventListener('blur', this.clear);
    this.el.sceneEl.addEventListener('enter-vr', this.clear);
    this.el.sceneEl.addEventListener('exit-vr', this.clear);
  },
  tick(time, delta) {
    const scene = this.el.sceneEl;
    if (!scene.camera || !delta || document.hidden) return;
    const deadzone = v => Math.abs(v || 0) > .18 ? v : 0;
    let x = 0, z = 0, y = 0, turn = 0, home = false;
    const session = scene.renderer.xr.getSession();
    if (session) {
      if (session.visibilityState !== 'visible') return;
      for (const source of session.inputSources) {
        const pad = source.gamepad;
        if (!pad) continue;
        if (source.handedness === 'left') {
          x = deadzone(pad.axes[2]); z = -deadzone(pad.axes[3]);
          home = !!pad.buttons[4]?.pressed;
        } else if (source.handedness === 'right') {
          y = -deadzone(pad.axes[3]); turn = deadzone(pad.axes[2]);
        }
      }
    } else {
      const held = (...codes) => codes.some(code => this.keys.has(code)) ? 1 : 0;
      x = held('KeyD','ArrowRight') - held('KeyA','ArrowLeft');
      z = held('KeyW','ArrowUp') - held('KeyS','ArrowDown');
      y = held('KeyE') - held('KeyQ'); home = !!held('KeyR');
    }
    if (home) { this.el.object3D.position.set(0, 0, 0); this.el.object3D.rotation.set(0, 0, 0); return; }
    if (Math.abs(turn) > .65 && !this.snapped) {
      // Turn around the viewer, preserving their current physical position.
      const before = new T.Vector3(); scene.camera.getWorldPosition(before);
      this.el.object3D.rotation.y -= Math.sign(turn) * Math.PI / 6;
      this.el.object3D.updateMatrixWorld(true);
      const after = new T.Vector3(); scene.camera.getWorldPosition(after);
      this.el.object3D.position.add(before.sub(after));
      this.snapped = true;
    }
    if (Math.abs(turn) < .3) this.snapped = false;
    scene.camera.getWorldDirection(this.forward);
    this.right.crossVectors(this.forward, this.up).normalize();
    this.move.copy(this.forward).multiplyScalar(z).addScaledVector(this.right, x).addScaledVector(this.up, y);
    if (this.move.lengthSq() > 1) this.move.normalize();
    this.el.object3D.position.addScaledVector(this.move, Math.min(delta, 50) / 1000 * 1.8);
    // Keep flight in a compact play area; releasing the controls stops immediately.
    const p = this.el.object3D.position;
    p.x = T.MathUtils.clamp(p.x, -20, 20);
    p.y = T.MathUtils.clamp(p.y, 0, 14);
    p.z = T.MathUtils.clamp(p.z, -45, 8);
  },
  remove() {
    window.removeEventListener('keydown', this.keydown);
    window.removeEventListener('keyup', this.keyup);
    window.removeEventListener('blur', this.clear);
    this.el.sceneEl.removeEventListener('enter-vr', this.clear);
    this.el.sceneEl.removeEventListener('exit-vr', this.clear);
  }
});
