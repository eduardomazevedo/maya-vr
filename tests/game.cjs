// Logic checks without a browser. Rendering and headset input need a Quest test.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

class Vector3 {
  constructor(x=0,y=0,z=0) { this.set(x,y,z); }
  set(x,y,z) { Object.assign(this,{x,y,z}); return this; }
  copy(v) { return this.set(v.x,v.y,v.z); }
  add(v) { return this.addScaledVector(v,1); }
  sub(v) { return this.addScaledVector(v,-1); }
  multiplyScalar(s) { this.x*=s; this.y*=s; this.z*=s; return this; }
  addScaledVector(v,s) { this.x+=v.x*s; this.y+=v.y*s; this.z+=v.z*s; return this; }
  lengthSq() { return this.x**2+this.y**2+this.z**2; }
  normalize() { return this.multiplyScalar(1/(Math.sqrt(this.lengthSq()) || 1)); }
  distanceToSquared(v) { return (this.x-v.x)**2+(this.y-v.y)**2+(this.z-v.z)**2; }
  crossVectors(a,b) { return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x); }
}
function entity() {
  return {
    object3D: {position:new Vector3(), rotation:new Vector3(), add(){}, updateMatrixWorld(){}},
    attrs:{}, children:[],
    setAttribute(key,...args) { this.attrs[key] = args.length===1 ? args[0] : {...this.attrs[key],[args[0]]:args[1]}; },
    appendChild(el) { this.children.push(el); el.parent = this; },
    remove() { if (this.parent) this.parent.children = this.parent.children.filter(child=>child!==this); },
    addEventListener(){}, removeEventListener(){}, cloneNode(){return entity();}
  };
}
function setup() {
  const components = {};
  const wallet = entity(), label = {};
  const scene = entity(), rig = entity();
  const headOffset = new Vector3(0,1.6,0);
  let session = null;
  scene.renderer = {xr:{getSession:()=>session}};
  scene.hasLoaded = true;
  scene.camera = {
    getWorldPosition(out) { return out.copy(rig.object3D.position).add(headOffset); },
    getWorldDirection(out) { return out.set(-Math.sin(rig.object3D.rotation.y),0,-Math.cos(rig.object3D.rotation.y)); }
  };
  rig.sceneEl = scene;
  class Geometry { setAttribute(){} computeVertexNormals(){} }
  const context = {
    AFRAME:{THREE:{Vector3, BufferGeometry:Geometry, Float32BufferAttribute:class{}, Mesh:class{}, MeshStandardMaterial:class{}, MathUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}}, registerComponent:(name,def)=>components[name]=def},
    document:{hidden:false, createElement:entity, querySelector:selector=>({
      '#unicorn-template':{content:{firstElementChild:entity()}}, '#wallet':label, '#vr-wallet':wallet, '#rig':rig
    })[selector]},
    window:{addEventListener(){},removeEventListener(){}}
  };
  vm.runInNewContext(fs.readFileSync('public/game.js','utf8'),context);
  const world = Object.assign({el:scene},components['rainbow-world']); world.init();
  scene.components = {'rainbow-world':world};
  const flight = Object.assign({el:rig},components['flight-controls']); flight.init();
  return {world,flight,rig,wallet,label,headOffset,setSession:value=>session=value};
}

function mazeRoute(m) {
  const queue=[[0,0]], parents=new Map([['0,0',null]]);
  for(let i=0;i<queue.length;i++) {
    const [r,c]=queue[i];
    for(const [nr,nc] of [[r+1,c],[r-1,c],[r,c+1],[r,c-1]]) {
      const key=`${nr},${nc}`;
      if(m.rows[nr]?.[nc]==='.' && !parents.has(key)) { parents.set(key,`${r},${c}`); queue.push([nr,nc]); }
    }
  }
  const route=[];
  const end=`${Math.round((m.z-m.exit.z)/m.size)},${Math.round((m.exit.x-m.x)/m.size)}`;
  for(let key=end;key;key=parents.get(key)) route.unshift(key.split(',').map(Number));
  return route;
}

function solveMaze(world,rig) {
  for(const [r,c] of mazeRoute(world.maze)) {
    rig.object3D.position.set(world.maze.x+c*world.maze.size,0,world.maze.z-r*world.maze.size);
    world.tick(100);
  }
  rig.object3D.position.set(world.maze.exitGate.x,0,world.maze.exitGate.z+.4); world.tick(200);
}

test('coin trail awards once per pickup and updates both wallets', () => {
  const {world,rig,wallet,label} = setup();
  assert.equal(world.dancers.length,5); assert.equal(world.coins.length,22);
  world.tick(0); assert.equal(world.money,0);
  for (const coin of world.coins) {
    rig.object3D.position.copy(coin.point).add(new Vector3(0,-1.6,0));
    world.tick(100); world.tick(120);
    assert.equal(coin.el.object3D.visible,false);
  }
  assert.equal(world.money,22);
  assert.match(label.textContent,/\$22/);
  assert.match(wallet.attrs.sign.text,/\$22/);
});

test('coins keep respawning after five seconds once the player moves away', () => {
  const {world,rig} = setup();
  const coin = world.coins[0];
  rig.object3D.position.copy(coin.point).add(new Vector3(0,-1.6,0));
  world.tick(0); world.tick(6000);
  assert.equal(world.money,1); assert.equal(coin.collected,true);
  rig.object3D.position.set(-15,0,0); world.tick(6010);
  assert.equal(coin.collected,false); assert.equal(coin.el.object3D.visible,true);
  rig.object3D.position.copy(coin.point).add(new Vector3(0,-1.6,0)); world.tick(6020);
  assert.equal(world.money,2);
});

test('maze requires entry and awards ten once per completed run', () => {
  const {world,rig} = setup();
  const end = {x:world.maze.exitGate.x, z:world.maze.exitGate.z+.4};
  rig.object3D.position.set(end.x,0,end.z); world.tick(0);
  assert.equal(world.money,0);
  rig.object3D.position.set(8,0,-4); world.tick(100);
  assert.equal(world.maze.active,true);
  assert.equal(world.mazeAllows(8,-4),true);
  assert.equal(world.mazeAllows(9.6,-5.6),false);
  assert.equal(world.mazeAllows(6,-4),false);
  solveMaze(world,rig); world.tick(210);
  assert.equal(world.money,10); assert.equal(world.maze.active,false);
  rig.object3D.position.set(8,0,-4); world.tick(300);
  solveMaze(world,rig);
  assert.equal(world.money,20);
});

test('shop checks proximity and money, deducts price once, and equips accessories', () => {
  const {world,rig} = setup();
  world.money=20; world.buyNearby(); assert.equal(world.money,20);
  rig.object3D.position.set(-8,0,.1); world.money=4; world.buyNearby();
  assert.equal(world.owned.size,0); assert.equal(world.money,4);
  world.money=20; const before=world.dancers[0].el.children.length;
  world.buyNearby(); assert.equal(world.money,15); assert.equal(world.owned.has('crown'),true);
  assert.equal(world.dancers[0].el.children.length,before+1);
  assert.equal(world.pet.children.length,1);
  world.buyNearby(); assert.equal(world.money,15);
  rig.object3D.position.set(-6,0,.1); world.buyNearby(); assert.equal(world.money,5);
  rig.object3D.position.set(-4,0,.1); world.buyNearby(); assert.equal(world.money,2);
  assert.equal(world.owned.size,3);
});

test('maze flight blocks walls and vertical shortcuts and home cancels the run', () => {
  const {world,flight,rig} = setup();
  rig.object3D.position.set(8,0,-4); world.tick(0);
  flight.keys.add('KeyE'); flight.tick(50,50);
  assert.equal(rig.object3D.position.y,0);
  flight.keys.clear(); flight.keys.add('KeyW');
  for (let i=0;i<40;i++) flight.tick(i*50,50);
  assert.ok(rig.object3D.position.z > -4.8);
  flight.keys.clear(); flight.keys.add('KeyR'); flight.tick(2200,50);
  assert.equal(world.maze.active,false); assert.equal(rig.object3D.position.lengthSq(),0);
});

test('desktop flight stops on release, stays bounded, and home keeps earnings', () => {
  const {flight,world,rig} = setup();
  world.money = 3;
  flight.keys.add('KeyW'); flight.tick(0,50);
  assert.ok(rig.object3D.position.z<0);
  flight.keys.clear(); const z=rig.object3D.position.z; flight.tick(50,50);
  assert.equal(rig.object3D.position.z,z);
  flight.keys.add('KeyE'); flight.tick(100,50); assert.ok(rig.object3D.position.y>0);
  for(let i=0;i<1000;i++) flight.tick(i*50,50);
  assert.equal(rig.object3D.position.y,14);
  flight.keys.clear(); flight.keys.add('KeyR'); flight.tick(200,50);
  assert.equal(rig.object3D.position.lengthSq(),0); assert.equal(world.money,3);
});

test('all twelve accessories can be bought, reset for free, and re-equipped without paying again', () => {
  const {world,rig} = setup();
  const items = world.shopItems.filter(item=>item.id!=='reset');
  assert.equal(items.length,12);
  world.money=100;
  for (const item of items) {
    rig.object3D.position.copy(item.point).add(new Vector3(0,-1.6,0)); world.buyNearby();
  }
  const balance = 100-items.reduce((sum,item)=>sum+item.price,0);
  assert.equal(world.money,balance); assert.equal(world.equipped.size,12);
  assert.equal(world.accessoryGroups.length,72);
  const reset = world.shopItems.find(item=>item.id==='reset');
  rig.object3D.position.copy(reset.point).add(new Vector3(0,-1.6,0)); world.buyNearby();
  assert.equal(world.equipped.size,0); assert.equal(world.owned.size,12);
  assert.equal(world.pet.children.length,0); assert.equal(world.accessoryGroups.length,0);
  assert.equal(world.money,balance);
  world.buyNearby(); assert.equal(world.money,balance);
  for (const item of items) {
    rig.object3D.position.copy(item.point).add(new Vector3(0,-1.6,0)); world.buyNearby(); world.buyNearby();
  }
  assert.equal(world.equipped.size,12); assert.equal(world.money,balance);
  assert.equal(world.pet.children.length,12); assert.equal(world.accessoryGroups.length,72);
});

test('hard maze has a reachable long solution, many dead ends, and fits the flight bounds', () => {
  const {world,flight,rig} = setup();
  const m=world.maze;
  assert.equal(m.rows.length,21); assert.equal(m.rows[0].length,21);
  const queue=[[0,0]], distances=new Map([['0,0',0]]), parents=new Map();
  let deadEnds=0;
  for (let i=0;i<queue.length;i++) {
    const [r,c]=queue[i];
    const next=[[r+1,c],[r-1,c],[r,c+1],[r,c-1]].filter(([nr,nc])=>m.rows[nr]?.[nc]==='.');
    if(next.length===1) deadEnds++;
    for(const [nr,nc] of next) if(!distances.has(`${nr},${nc}`)) {
      distances.set(`${nr},${nc}`,distances.get(`${r},${c}`)+1);
      parents.set(`${nr},${nc}`,`${r},${c}`); queue.push([nr,nc]);
    }
  }
  const endKey=`${Math.round((m.z-m.exit.z)/m.size)},${Math.round((m.exit.x-m.x)/m.size)}`;
  assert.ok(distances.get(endKey)>=150); assert.ok(deadEnds>=10);
  // Walk the solved route through the same corridor-footprint checks used by flight.
  const route=[];
  for(let key=endKey;key;key=parents.get(key)) route.unshift(key.split(',').map(Number));
  for(const [r,c] of route) {
    const x=m.x+c*m.size,z=m.z-r*m.size;
    assert.ok(world.mazeAllows(x,z));
    rig.object3D.position.set(x,0,z); world.tick(100); flight.tick(100,16);
    assert.equal(rig.object3D.position.x,x); assert.equal(rig.object3D.position.z,z);
  }
  // The visible gold finish tile pays immediately; walking mode lasts to the door.
  assert.equal(world.money,10); assert.equal(m.active,true);
  assert.ok(world.mazeAllows(m.exitGate.x,m.exitGate.z));
  assert.equal(world.mazeAllows(m.exitGate.x-1.6,m.exitGate.z),false);
  // No rendered perimeter wall may cover the marked exit doorway.
  for(const el of world.el.children) {
    if(el.attrs.height!==3.2) continue;
    const [x,,z]=el.attrs.position.split(' ').map(Number);
    assert.ok(Math.abs(x-m.exitGate.x)>=el.attrs.width/2 || Math.abs(z-m.exitGate.z)>=el.attrs.depth/2);
  }
  flight.keys.add('KeyS');
  for(let i=0;i<25;i++) { flight.tick(200+i*50,50); world.tick(200+i*50); }
  flight.keys.clear();
  assert.ok(rig.object3D.position.z>m.exitGate.z+.25);
  assert.equal(world.money,10); assert.equal(m.active,false);
  world.tick(2000); assert.equal(world.money,10);
});

test('expanded shop and reset stand are reachable within the flight bounds', () => {
  const {world,rig,flight} = setup();
  for(const item of world.shopItems) {
    rig.object3D.position.copy(item.point).add(new Vector3(0,-1.6,0));
    flight.tick(0,16);
    assert.equal(rig.object3D.position.x,item.point.x);
    assert.equal(rig.object3D.position.z,item.point.z);
  }
});

test('flying into any part of the maze starts at the entrance and disables rising', () => {
  const {world,rig,flight,headOffset} = setup();
  rig.object3D.position.set(25,9,-20);
  flight.keys.add('KeyE'); flight.tick(0,50);
  assert.equal(world.maze.active,true);
  assert.equal(rig.object3D.position.x,8); assert.equal(rig.object3D.position.z,-4);
  assert.equal(rig.object3D.position.y+headOffset.y,1.6);
  for(let i=0;i<100;i++) flight.tick(i*50,50);
  assert.equal(rig.object3D.position.y+headOffset.y,1.6);
  // Physical headset height and room-scale movement cannot bypass the maze rules.
  headOffset.y=2.2; headOffset.z=-2;
  world.tick(6000); flight.tick(6000,50);
  assert.ok(Math.abs(rig.object3D.position.y+headOffset.y-1.6)<.0001);
  assert.equal(rig.object3D.position.z+headOffset.z,-4);
  assert.equal(world.money,0);
});

test('jumping across walls to the exit is rejected and cannot pay a reward', () => {
  const {world,rig} = setup();
  rig.object3D.position.set(8,0,-4); world.tick(0);
  rig.object3D.position.set(world.maze.exit.x,10,world.maze.exit.z); world.tick(100);
  assert.equal(rig.object3D.position.x,8); assert.equal(rig.object3D.position.z,-4);
  assert.equal(rig.object3D.position.y,0); assert.equal(world.money,0);
});

test('controller movement can solve the maze, pays at the gold tile, and can spend the reward', () => {
  const {world,rig,flight,wallet} = setup();
  const route=mazeRoute(world.maze);
  rig.object3D.position.set(8,0,-4); world.tick(0);
  for(const [r,c] of route.slice(1)) {
    const target={x:world.maze.x+c*world.maze.size,z:world.maze.z-r*world.maze.size};
    // Drive both axes to each turn using the actual movement component.
    for(let i=0;i<60;i++) {
      const p=rig.object3D.position;
      const dx=target.x-p.x,dz=target.z-p.z;
      flight.keys.clear();
      if(Math.abs(dx)>.045) flight.keys.add(dx>0 ? 'KeyD' : 'KeyA');
      if(Math.abs(dz)>.045) flight.keys.add(dz>0 ? 'KeyS' : 'KeyW');
      if(!flight.keys.size) break;
      flight.tick(100,50); world.tick(100);
    }
    assert.ok(Math.abs(rig.object3D.position.x-target.x)<.05);
    assert.ok(Math.abs(rig.object3D.position.z-target.z)<.05);
  }
  flight.keys.clear(); world.tick(200);
  assert.equal(world.money,10); assert.equal(world.totalCoins,10);
  assert.match(wallet.attrs.sign.text,/\$10.*MAZE WON/);
  world.tick(1000); assert.equal(world.money,10);
  // Leave the maze with the home control, then buy a crown using the prize.
  flight.keys.add('KeyR'); flight.tick(1100,50); flight.keys.clear();
  rig.object3D.position.set(-8,0,.1); world.buyNearby();
  assert.equal(world.money,5); assert.equal(world.owned.has('crown'),true);
});

test('Quest sticks fly, snap once until released, and pause when session loses focus', () => {
  const {flight,rig,setSession} = setup();
  const left={handedness:'left',gamepad:{axes:[0,0,0,-1],buttons:[]}};
  const right={handedness:'right',gamepad:{axes:[0,0,1,-1],buttons:[]}};
  const session={visibilityState:'visible',inputSources:[left,right]}; setSession(session);
  flight.tick(0,50);
  assert.ok(rig.object3D.position.y>0); assert.ok(rig.object3D.position.z<0);
  const angle=rig.object3D.rotation.y; flight.tick(50,50);
  assert.equal(rig.object3D.rotation.y,angle);
  right.gamepad.axes[2]=0; flight.tick(100,50);
  right.gamepad.axes[2]=1; flight.tick(150,50);
  assert.equal(rig.object3D.rotation.y,angle*2);
  session.visibilityState='visible-blurred'; const before={...rig.object3D.position}; flight.tick(200,50);
  assert.deepEqual({...rig.object3D.position},before);
  session.visibilityState='visible'; left.gamepad.buttons[4]={pressed:true}; flight.tick(250,50);
  assert.equal(rig.object3D.position.lengthSq(),0);
});
