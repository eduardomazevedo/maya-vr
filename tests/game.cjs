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
    appendChild(el) { this.children.push(el); },
    addEventListener(){}, removeEventListener(){}, cloneNode(){return entity();}
  };
}
function setup() {
  const components = {};
  const wallet = entity(), label = {};
  const scene = entity(), rig = entity();
  let session = null;
  scene.renderer = {xr:{getSession:()=>session}};
  scene.hasLoaded = true;
  scene.camera = {
    getWorldPosition(out) { return out.copy(rig.object3D.position).add(new Vector3(0,1.6,0)); },
    getWorldDirection(out) { return out.set(-Math.sin(rig.object3D.rotation.y),0,-Math.cos(rig.object3D.rotation.y)); }
  };
  rig.sceneEl = scene;
  class Geometry { setAttribute(){} computeVertexNormals(){} }
  const context = {
    AFRAME:{THREE:{Vector3, BufferGeometry:Geometry, Float32BufferAttribute:class{}, Mesh:class{}, MeshStandardMaterial:class{}, MathUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}}, registerComponent:(name,def)=>components[name]=def},
    document:{hidden:false, createElement:entity, querySelector:selector=>({
      '#unicorn-template':{content:{firstElementChild:entity()}}, '#wallet':label, '#vr-wallet':wallet
    })[selector]},
    window:{addEventListener(){},removeEventListener(){}}
  };
  vm.runInNewContext(fs.readFileSync('public/game.js','utf8'),context);
  const world = Object.assign({el:scene},components['rainbow-world']); world.init();
  const flight = Object.assign({el:rig},components['flight-controls']); flight.init();
  return {world,flight,rig,wallet,label,setSession:value=>session=value};
}

test('coin trail awards once per coin, updates both wallets, and can be completed', () => {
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
  assert.match(wallet.attrs.sign.text,/All 22 coins/);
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
