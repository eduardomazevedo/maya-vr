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
    this.totalCoins = 0;
    this.owned = new Set();
    this.shopItems = [];
    this.message = 'Fly into gold coins!';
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
    this.buildMaze();
    this.buildShop();
  },
  notice(text) {
    this.message = text;
    document.querySelector('#wallet').textContent = `Coins collected: ${this.totalCoins} · Maya money: $${this.money} (pretend) · ${text}`;
    document.querySelector('#vr-wallet').setAttribute('sign', 'text', `$${this.money} | ${text}`);
  },
  buildMaze() {
    this.maze = {active: false, size: 1.6, x: 8, z: -4, rows: [
      '....###', '.##.###', '.#...##', '###.###', '#...###', '#.#####', '#......'
    ]};
    const m = this.maze;
    make('a-box', {position: '12.8 -.18 -8.8', width: 12, height: .3, depth: 12, color: '#ffe8b5'}, this.el);
    make('a-plane', {position: '11 3 -2.9', width: 6, height: .75, sign: 'text: COIN MAZE - Get out = 10 coins!'}, this.el);
    make('a-plane', {position: '8 .02 -4', rotation: '-90 0 0', width: 1.4, height: 1.4, color: '#94f5ca'}, this.el);
    make('a-plane', {position: '8 2.2 -4', width: 2.5, height: .31, sign: 'text: START - fly into green tile'}, this.el);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      if (m.rows[r][c] === '#') make('a-box', {position: `${m.x+c*m.size} 1.1 ${m.z-r*m.size}`,
        width: m.size, height: 2.2, depth: m.size, color: (r+c)%2 ? '#c6a0ef' : '#f0a6d5'}, this.el);
    }
    // Outside walls keep the challenge enclosed; the green start is the entrance.
    make('a-box', {position: '6.4 1.1 -8.8', width: 1.6, height: 2.2, depth: 12.8, color: '#c6a0ef'}, this.el);
    make('a-box', {position: '19.2 1.1 -8.8', width: 1.6, height: 2.2, depth: 12.8, color: '#c6a0ef'}, this.el);
    make('a-box', {position: '13.6 1.1 -2.4', width: 9.6, height: 2.2, depth: 1.6, color: '#c6a0ef'}, this.el);
    make('a-box', {position: '12 1.1 -15.2', width: 11.2, height: 2.2, depth: 1.6, color: '#c6a0ef'}, this.el);
    make('a-plane', {position: '17.6 .03 -13.6', rotation: '-90 0 0', width: 1.3, height: 1.3, color: '#ffd438'}, this.el);
    make('a-plane', {position: '17.6 2.4 -14.2', width: 2, height: .25, sign: 'text: EXIT +10 coins!'}, this.el);
    make('a-plane', {position: '12 3.5 -1.8', width: 5, height: .625, sign: 'text: In the maze: no flying over walls. X / R to leave.'}, this.el);
  },
  mazeAllows(x, z) {
    const m = this.maze;
    // Check the four edges of the player's small collision footprint.
    for (const dx of [-.18,.18]) for (const dz of [-.18,.18]) {
      const c = Math.floor((x + dx - m.x) / m.size + .5);
      const r = Math.floor((m.z - z - dz) / m.size + .5);
      if (m.rows[r]?.[c] !== '.') return false;
    }
    return true;
  },
  buildShop() {
    make('a-box', {position: '-6 -.2 -1', width: 8, height: .3, depth: 5, color: '#ffe3f2'}, this.el);
    make('a-plane', {position: '-6 3.4 -2', width: 5, height: .625, sign: 'text: UNICORN ACCESSORY SHOP'}, this.el);
    make('a-plane', {position: '-6 2.9 -2', width: 5, height: .625, sign: 'text: Stand by an item. Press A / B to buy.'}, this.el);
    const items = [{id: 'crown', name: 'Golden crown', price: 5},
      {id: 'wings', name: 'Fairy wings', price: 10}, {id: 'bow', name: 'Pink bow', price: 3}];
    items.forEach((item, i) => {
      const x = -8 + i * 2;
      const stand = make('a-entity', {position: `${x} 0 -1`}, this.el);
      make('a-cylinder', {position: '0 .5 0', radius: .55, height: 1, color: '#d3b0f2'}, stand);
      this.addAccessory(stand, item.id, true);
      const label = make('a-plane', {position: '0 1.9 .1', width: 1.9, height: .2375,
        sign: `text: ${item.name} - $${item.price}`}, stand);
      this.shopItems.push({...item, point: new T.Vector3(x, 1.6, .1), label});
    });
    const petStage = make('a-entity', {position: '-6 0 -4', rotation: '0 90 0'}, this.el);
    this.pet = document.querySelector('#unicorn-template').content.firstElementChild.cloneNode(true);
    petStage.appendChild(this.pet);
    make('a-plane', {position: '-6 2.5 -3.5', width: 3, height: .375, sign: 'text: Maya\'s unicorn - dress me up!'}, this.el);
  },
  addAccessory(unicorn, id, display = false) {
    const group = make('a-entity', {position: display ? (id === 'crown' ? '0 -.9 0' : '0 -.2 0') : '0 0 0'}, unicorn);
    if (id === 'crown') {
      make('a-torus', {position: '-.65 2.27 0', rotation: '90 0 0', radius: .2, 'radius-tubular': .04, color: '#ffcf42'}, group);
      for (let i=0;i<3;i++) make('a-cone', {position: `${-.83+i*.17} 2.43 0`, 'radius-bottom': .075, height: .26, color: '#ffcf42'}, group);
    } else if (id === 'wings') {
      for (const side of [-1,1]) make('a-sphere', {position: `0 1.65 ${side*.55}`, scale: '.45 .65 .1', rotation: `${side*35} 0 0`, color: '#9cecff', 'segments-width': 12, 'segments-height': 8}, group);
    } else {
      for (const side of [-1,1]) make('a-sphere', {position: `-.46 1.64 ${side*.24}`, scale: '.16 .16 .22', color: '#f2389d'}, group);
      make('a-sphere', {position: '-.46 1.64 0', radius: .13, color: '#b54bd5'}, group);
    }
  },
  buyNearby() {
    if (!this.viewer || !this.shopItems) return;
    this.el.camera.getWorldPosition(this.viewer);
    const item = this.shopItems.filter(item => this.viewer.distanceToSquared(item.point) < 1.4**2)
      .sort((a,b) => this.viewer.distanceToSquared(a.point) - this.viewer.distanceToSquared(b.point))[0];
    if (!item) { this.notice('Visit the pink shop to buy!'); return; }
    if (this.owned.has(item.id)) { this.notice('Already wearing that!'); return; }
    if (this.money < item.price) { this.notice(`Need $${item.price} for ${item.name}`); return; }
    this.money -= item.price; this.owned.add(item.id);
    for (const unicorn of [this.pet, ...this.dancers.map(d => d.el)]) this.addAccessory(unicorn, item.id);
    item.label.setAttribute('sign', 'text', `${item.name} - OWNED`);
    this.notice(`${item.name} equipped!`);
  },
  tick(time) {
    const camera = this.el.camera;
    if (!camera || !this.viewer) return;
    camera.getWorldPosition(this.viewer);
    for (const dancer of this.dancers) {
      const beat = time / 120 + dancer.phase;
      dancer.el.object3D.position.y = .08 + Math.abs(Math.sin(beat)) * .28;
      dancer.el.object3D.rotation.z = Math.sin(beat) * .13;
      dancer.el.object3D.rotation.y = Math.sin(beat * .5) * .35;
    }
    for (const coin of this.coins) {
      if (coin.collected) {
        // Wait until the player leaves the spot so a respawn cannot auto-farm.
        if (time >= coin.respawnAt && this.viewer.distanceToSquared(coin.point) > 1.5**2) {
          coin.collected = false; coin.el.object3D.visible = true;
        }
        continue;
      }
      coin.el.object3D.rotation.y = time / 650 + coin.index;
      if (this.viewer.distanceToSquared(coin.point) < .85 * .85) {
        coin.collected = true;
        coin.respawnAt = time + 5000;
        coin.el.object3D.visible = false;
        this.money++; this.totalCoins++;
        this.notice('+1 coin!');
      }
    }
    const m = this.maze;
    if (!m.active && Math.hypot(this.viewer.x-m.x, this.viewer.z-m.z) < .55 && this.viewer.y < 2.5) {
      m.active = true;
      this.notice('Maze started! Find the gold exit.');
    }
    if (m.active && Math.hypot(this.viewer.x-17.6, this.viewer.z+13.6) < .55) {
      m.active = false; this.money += 10; this.totalCoins += 10;
      this.notice('Maze complete! +10 coins!');
    }
  }
});

AFRAME.registerComponent('flight-controls', {
  init() {
    this.keys = new Set();
    this.forward = new T.Vector3(); this.right = new T.Vector3();
    this.up = new T.Vector3(0, 1, 0); this.move = new T.Vector3();
    this.snapped = false;
    this.buyPressed = false;
    this.keydown = event => {
      if (['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyR','KeyB','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) {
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
    let x = 0, z = 0, y = 0, turn = 0, home = false, buy = false;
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
          buy = !!pad.buttons[4]?.pressed;
        }
      }
    } else {
      const held = (...codes) => codes.some(code => this.keys.has(code)) ? 1 : 0;
      x = held('KeyD','ArrowRight') - held('KeyA','ArrowLeft');
      z = held('KeyW','ArrowUp') - held('KeyS','ArrowDown');
      y = held('KeyE') - held('KeyQ'); home = !!held('KeyR');
      buy = !!held('KeyB');
    }
    const world = scene.components['rainbow-world'];
    if (buy && !this.buyPressed) world?.buyNearby();
    this.buyPressed = buy;
    if (home) {
      this.el.object3D.position.set(0, 0, 0); this.el.object3D.rotation.set(0, 0, 0);
      if (world?.maze) world.maze.active = false;
      return;
    }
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
    this.move.multiplyScalar(Math.min(delta, 50) / 1000 * 1.8);
    if (world?.maze?.active) {
      const head = new T.Vector3(); scene.camera.getWorldPosition(head);
      const p = this.el.object3D.position;
      // Keep the viewer inside the corridors, even when looking up or using rise.
      p.y += 1.6 - head.y;
      if (world.mazeAllows(head.x + this.move.x, head.z)) p.x += this.move.x;
      const movedHead = new T.Vector3(); scene.camera.getWorldPosition(movedHead);
      if (world.mazeAllows(movedHead.x, head.z + this.move.z)) p.z += this.move.z;
    } else this.el.object3D.position.add(this.move);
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
