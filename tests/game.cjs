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
    querySelectorAll() { return this.children.flatMap(child=>[...(child.attrs.color ? [child] : []),...child.querySelectorAll()]); },
    addEventListener(){}, removeEventListener(){}, cloneNode(){return entity();}
  };
}
function setup() {
  const components = {};
  const wallet = entity(), label = {}, timer = entity(), timerLabel = {}, results = {};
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
  let seed=12345;
  const math=Object.create(Math);
  math.random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  const context = {
    Math:math,
    AFRAME:{THREE:{Vector3, BufferGeometry:Geometry, Float32BufferAttribute:class{}, Mesh:class{}, MeshStandardMaterial:class{}, MathUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}}, registerComponent:(name,def)=>components[name]=def},
    document:{hidden:false, createElement:entity, querySelector:selector=>({
      '#unicorn-template':{content:{firstElementChild:entity()}}, '#wallet':label, '#vr-wallet':wallet, '#rig':rig,
      '#fashion-timer':timerLabel, '#vr-timer':timer, '#fashion-results':results
    })[selector]},
    window:{addEventListener(){},removeEventListener(){}}
  };
  vm.runInNewContext(fs.readFileSync('public/game.js','utf8')+';globalThis.__judge=judgeOutfit;globalThis.__themes=THEMES;',context);
  const world = Object.assign({el:scene},components['rainbow-world']); world.init();
  scene.components = {'rainbow-world':world};
  const flight = Object.assign({el:rig},components['flight-controls']); flight.init();
  return {world,flight,rig,wallet,label,timer,timerLabel,results,headOffset,judge:context.__judge,themes:context.__themes,setSession:value=>session=value};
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

test('all 51 accessories and potions can be bought, reset, and re-equipped for free', () => {
  const {world,rig} = setup();
  const items = world.shopItems.filter(item=>item.id!=='reset' && item.id!=='round');
  assert.equal(items.length,51);
  world.money=500;
  for (const item of items) {
    rig.object3D.position.copy(item.point).add(new Vector3(0,-1.6,0)); world.buyNearby();
  }
  const balance = 500-items.reduce((sum,item)=>sum+item.price,0);
  assert.equal(world.money,balance); assert.equal(world.equipped.size,51);
  assert.equal(world.accessoryGroups.length,306);
  const reset = world.shopItems.find(item=>item.id==='reset');
  rig.object3D.position.copy(reset.point).add(new Vector3(0,-1.6,0)); world.buyNearby();
  assert.equal(world.equipped.size,0); assert.equal(world.owned.size,51);
  assert.equal(world.pet.children.length,0); assert.equal(world.accessoryGroups.length,0);
  assert.equal(world.money,balance);
  world.buyNearby(); assert.equal(world.money,balance);
  for (const item of items) {
    rig.object3D.position.copy(item.point).add(new Vector3(0,-1.6,0)); world.buyNearby();
  }
  assert.equal(world.equipped.size,51); assert.equal(world.money,balance);
  assert.equal(world.pet.children.length,51); assert.equal(world.accessoryGroups.length,306);
  world.buyNearby(); assert.equal(world.equipped.size,50); assert.equal(world.accessoryGroups.length,300);
  world.buyNearby(); assert.equal(world.equipped.size,51); assert.equal(world.money,balance);
});

test('easier maze has a short solution and fits the flight bounds', () => {
  const {world,flight,rig} = setup();
  const m=world.maze;
  assert.equal(m.rows.length,9); assert.equal(m.rows[0].length,9);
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
  assert.ok(distances.get(endKey)>=16 && distances.get(endKey)<=32); assert.ok(deadEnds>=2);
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
  rig.object3D.position.set(12,9,-10);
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

test('25-minute timer appears in both HUDs and starts a show with decorated rivals at zero', () => {
  const {world,timer,timerLabel,rig} = setup();
  const f=world.fashion, start=f.deadline-1500000;
  world.updateFashion(start); assert.match(timerLabel.textContent,/25:00/);
  world.updateFashion(start+61000); assert.match(timer.attrs.sign.text,/23:59/);
  world.updateFashion(f.deadline-1); assert.equal(f.phase,'decorate');
  world.maze.active=true;
  world.updateFashion(f.deadline);
  assert.equal(f.phase,'show'); assert.equal(world.maze.active,false);
  assert.equal(f.contestants.length,25);
  assert.equal(new Set(f.contestants.map(c=>c.name)).size,25);
  assert.equal(f.contestants[1].name,'Cupcake'); assert.equal(f.contestants[2].name,'Starlight');
  assert.ok(f.contestants[1].unicorn.children.length>=2);
  assert.ok(f.contestants[2].unicorn.children.length>=2);
  assert.equal(rig.object3D.position.x,-14); assert.equal(rig.object3D.position.z,-4);
  world.updateFashion(f.showStarted+4000); assert.match(timerLabel.textContent,/Cupcake/);
  world.updateFashion(f.showStarted+8000); assert.match(timerLabel.textContent,/Starlight/);
});

for(const [outfit,place,prize] of [
  [['crown','wings','bow','glasses','potionPink'],1,30],
  [['bow','potionPink','potionBlue'],2,20],
  [[],3,10]
]) test(`fashion show awards ${prize} spendable coins once for place ${place}`, () => {
  const {world,rig,wallet,results} = setup();
  for(const id of outfit) world.equipped.add(id);
  const f=world.fashion;
  world.updateFashion(f.deadline);
  // Isolate payout placement; judging fairness and outfit ratings have separate checks.
  f.contestants.forEach(c=>c.score=0);
  f.contestants[0].score=place===1 ? 100 : place===2 ? 50 : 10;
  f.contestants[1].score=80; f.contestants[2].score=20;
  world.updateFashion(f.showStarted+f.duration);
  assert.equal(f.phase,'results'); assert.equal(f.place,place);
  assert.equal(world.money,prize); assert.equal(world.totalCoins,prize);
  assert.match(wallet.attrs.sign.text,new RegExp(`\\$${prize}`));
  assert.match(results.textContent,/1\..*30 coins.*2\..*20 coins.*3\..*10 coins/);
  world.finishFashionShow(); world.updateFashion(f.showStarted+f.duration+60000);
  assert.equal(world.money,prize);
  const boots=world.shopItems.find(item=>item.id==='boots');
  rig.object3D.position.copy(boots.point).add(new Vector3(0,-1.6,0)); world.buyNearby();
  assert.equal(world.money,prize-9); assert.ok(world.owned.has('boots'));
});

test('show outfits are frozen, and the next-round stand keeps purchases and money', () => {
  const {world,rig,judge} = setup();
  world.money=20; rig.object3D.position.set(-8,0,.1); world.buyNearby();
  const f=world.fashion;
  world.updateFashion(f.deadline);
  assert.equal(f.contestants[0].score,judge(['crown'],f.theme).score);
  rig.object3D.position.set(-6,0,.1); world.buyNearby(); world.resetUnicorn();
  assert.equal(world.money,15); assert.equal(world.equipped.size,1);
  world.startFashionRound(); assert.equal(f.phase,'show');
  world.updateFashion(f.showStarted+f.duration); const balance=world.money;
  const stand=world.shopItems.find(item=>item.id==='round');
  rig.object3D.position.copy(stand.point).add(new Vector3(0,-1.6,0)); world.buyNearby();
  assert.equal(f.phase,'results');
  world.updateFashion(f.intermissionEnds);
  assert.equal(f.phase,'decorate'); assert.equal(f.round,2);
  assert.equal(f.contestants.length,0); assert.equal(world.money,balance);
  assert.ok(world.owned.has('crown')); assert.ok(world.equipped.has('crown'));
  const deadline=f.deadline; world.buyNearby(); assert.equal(f.deadline,deadline);
});

test('style rewards cute coordinated looks and theme fit, rather than quantity or price', () => {
  const {world,judge,themes} = setup();
  const coordinated=['roseTiara','rosePearls','roseBoots'];
  const clashing=['crown','wings','glasses'];
  const all=world.shopItems.filter(item=>!['reset','round'].includes(item.id)).map(item=>item.id);
  assert.ok(judge(coordinated,themes[0]).score>judge(clashing,themes[0]).score);
  assert.ok(judge(coordinated,themes[0]).score>judge(all,themes[0]).score);
  assert.ok(judge(coordinated,themes[0]).score>judge(coordinated,themes[1]).score);
  assert.equal(judge(coordinated,themes[0]).score,judge([...coordinated].reverse(),themes[0]).score);
  assert.equal(judge(['bow','bow'],themes[0]).score,judge(['bow'],themes[0]).score);
  assert.ok(judge(['bow'],themes[0]).score>judge(['crown','wings','glasses'],themes[0]).score);
  assert.equal(judge([],themes[0]).score,0);
  assert.ok(judge(['crown','roseTiara'],themes[0]).clashes>0);
});

test('everyone uses the same judge and tied scores give each unicorn a fair chance', () => {
  const {world,judge} = setup();
  world.updateFashion(world.fashion.deadline);
  const f=world.fashion;
  for(const c of f.contestants) assert.equal(c.score,judge(c.items,f.theme).score);
  const wins=Object.fromEntries(f.contestants.map(c=>[c.name,0]));
  // Fixed-seed random generator makes this repeatable while exercising every draw.
  for(let i=0;i<2500;i++) {
    for(const c of f.contestants) c.score=80;
    f.phase='show'; f.paid=false; world.finishFashionShow(); wins[f.ranking[0].name]++;
  }
  for(const count of Object.values(wins)) assert.ok(count>60 && count<140,JSON.stringify(wins));
});

test('themes and opponent looks vary over rounds without changing the scoring rules', () => {
  const {world,judge} = setup();
  const themes=new Set(),looks=new Set();
  for(let i=0;i<12;i++) {
    const f=world.fashion; themes.add(f.theme); world.updateFashion(f.deadline);
    for(const c of f.contestants.slice(1)) {
      looks.add(c.items.join(',')); assert.equal(c.score,judge(c.items,f.theme).score);
    }
    world.finishFashionShow(); world.startFashionRound(world.fashion.intermissionEnds);
  }
  assert.ok(themes.size>=2); assert.ok(looks.size>=5);
});

test('every one of the 25 contestants gets a runway turn before judging', () => {
  const {world,timerLabel} = setup();
  world.updateFashion(world.fashion.deadline);
  const f=world.fashion;
  assert.equal(f.duration,100000);
  const seen=new Set();
  for(let i=0;i<25;i++) {
    world.updateFashion(f.showStarted+i*4000+2000);
    assert.equal(f.phase,'show');
    assert.match(timerLabel.textContent,new RegExp(`${i+1}/25: ${f.contestants[i].name}`));
    assert.equal(f.contestants[i].stage.object3D.position.x,-14);
    assert.ok(f.contestants[i].stage.object3D.visible);
    assert.ok(f.contestants.filter(c=>c.stage.object3D.visible).length<=3);
    seen.add(f.contestants[i].name);
  }
  assert.equal(seen.size,25); assert.equal(world.money,0);
  world.updateFashion(f.showStarted+f.duration);
  assert.equal(f.phase,'results'); assert.equal(f.ranking.length,25);
  assert.equal(f.contestants.filter(c=>c.stage.object3D.visible).length,3);
});

for(const place of [4,25]) test(`place ${place} earns no coins and preserves a finite wallet`, () => {
  const {world,results} = setup();
  world.money=7; world.totalCoins=7;
  world.updateFashion(world.fashion.deadline);
  const f=world.fashion;
  f.contestants.forEach((c,i)=>c.score=i===0 ? 50 : i<place ? 80 : 20);
  world.updateFashion(f.showStarted+f.duration);
  assert.equal(f.place,place); assert.equal(f.prize,0);
  assert.equal(world.money,7); assert.equal(world.totalCoins,7);
  assert.match(results.textContent,new RegExp(`Maya: ${place} of 25`));
  assert.ok(!results.textContent.includes('undefined'));
  world.finishFashionShow(); assert.equal(world.money,7);
});

test('all 21 themes appear before repeating, with no repeat across cycle boundaries', () => {
  const {world,themes,results} = setup();
  assert.equal(themes.length,21);
  const sequence=[];
  for(let i=0;i<63;i++) {
    const f=world.fashion;
    sequence.push(f.theme);
    assert.ok(results.textContent.includes(f.theme));
    assert.ok(world.themeTip.attrs.sign.text.length>10);
    f.phase='results'; world.startFashionRound();
  }
  for(let start=0;start<63;start+=21) assert.equal(new Set(sequence.slice(start,start+21)).size,21);
  for(let i=1;i<sequence.length;i++) assert.notEqual(sequence[i],sequence[i-1]);
});

test('theme judging follows the announced palette and motifs, with suitable items for every theme', () => {
  const {world,judge,themes} = setup();
  assert.ok(judge(['flowers'],'Pink Garden').theme>judge(['lilacFlowers'],'Pink Garden').theme);
  assert.ok(judge(['lilacWings'],'Lilac Dream').theme>judge(['roseWings'],'Lilac Dream').theme);
  assert.ok(judge(['daisyCrown'],'Peach Picnic').theme>judge(['flowers'],'Peach Picnic').theme);
  const ids=world.shopItems.filter(item=>!['round','reset'].includes(item.id)).map(item=>item.id);
  for(const theme of themes) {
    const scores=ids.map(id=>judge([id],theme).theme);
    assert.ok(scores.includes(50),`${theme} needs a matching item`);
    assert.ok(Math.min(...scores)<50,`${theme} must distinguish looks`);
  }
});

test('new colored themes reward matching mint, sky-blue and honey-gold sets equally',()=>{
  const {judge}=setup();
  for(const [id,theme] of [['mintFlowers','Mint Meadow'],['blueBow','Sky Blue Ball'],['goldWings','Honey Garden']]) {
    const result=judge([id],theme);
    assert.equal(result.theme,50);assert.equal(result.score,100);
  }
  assert.ok(judge(['mintFlowers'],'Mint Meadow').score>judge(['flowers'],'Mint Meadow').score);
});

test('only nearby shop rows render, while all items remain reachable and purchasable',()=>{
  const {world,rig}=setup();
  const first=world.shopItems[0],last=world.shopItems.at(-1);
  rig.object3D.position.copy(first.point).add(new Vector3(0,-1.6,0));world.tick(0);
  assert.equal(first.stand.object3D.visible,true);assert.equal(last.stand.object3D.visible,false);
  rig.object3D.position.copy(last.point).add(new Vector3(0,-1.6,0));world.tick(100);
  assert.equal(first.stand.object3D.visible,false);assert.equal(last.stand.object3D.visible,true);
});

 test('post-show intermission lasts five minutes in both displays and blocks early restart', () => {
  const {world,timerLabel,timer}=setup();
  const f=world.fashion;world.updateFashion(f.deadline);
  const ended=f.showStarted+f.duration;world.updateFashion(ended);
  assert.equal(f.intermissionEnds,ended+300000);
  assert.equal(timerLabel.textContent,'Intermission | 5:00');
  world.startFashionRound(ended+1000);assert.equal(f.phase,'results');
  world.updateFashion(ended+299000);
  assert.equal(timerLabel.textContent,'Intermission | 0:01');
  assert.equal(timer.attrs.sign.text,'Intermission | 0:01');
  assert.equal(f.round,1);
  const balance=world.money;world.updateFashion(ended+300000);
  assert.equal(f.phase,'decorate');assert.equal(f.round,2);
  assert.equal(f.deadline,f.showStarted+1500000);assert.equal(world.money,balance);
});

test('home upgrades charge fairly, enlarge the house, and persist across rounds', () => {
  const {world,rig}=setup();
  rig.object3D.position.set(2.8,0,8);world.money=9;world.buyNearby();
  assert.equal(world.homeLevel,0);assert.equal(world.money,9);
  world.money=200;const original=world.home;
  for(const cost of [10,25,50,100]) {
    const balance=world.money;world.buyNearby();assert.equal(world.money,balance-cost);
  }
  assert.equal(world.homeLevel,4);assert.notEqual(world.home,original);
  world.buyNearby();assert.equal(world.money,15);assert.equal(world.homeLevel,4);
  const f=world.fashion;world.updateFashion(f.deadline);
  world.updateFashion(f.showStarted+f.duration);world.updateFashion(f.intermissionEnds);
  assert.equal(world.homeLevel,4);
});

test('neighbors talk on interaction, cycle their lines, and do not alter coins', () => {
  const {world,rig}=setup();const friend=world.neighbors[0];
  world.money=18;rig.object3D.position.set(friend.x,0,friend.z-4);
  world.buyNearby();const greeting=world.message;assert.match(greeting,/Cupcake:/);
  world.buyNearby();assert.notEqual(world.message,greeting);
  world.buyNearby();world.buyNearby();assert.equal(world.message,greeting);
  assert.equal(world.money,18);
  world.updateFashion(world.fashion.deadline);
  rig.object3D.position.set(friend.x,0,friend.z-4);const line=friend.dialogueIndex;
  world.buyNearby();assert.equal(friend.dialogueIndex,line);
});

test('fashion show start times are 25 minutes apart including intermission', () => {
  const {world}=setup();const f=world.fashion;const first=f.deadline;
  world.updateFashion(first);world.updateFashion(first+f.duration);
  world.updateFashion(f.intermissionEnds);assert.equal(f.deadline,first+1500000);
  world.updateFashion(first+1499999);assert.equal(f.phase,'decorate');
  world.updateFashion(first+1500000);assert.equal(f.phase,'show');
});

test('wall, roof, and bed colors cycle free and survive house expansion', () => {
  const {world,rig}=setup();
  for(const id of ['wall','roof','bed']) {
    const action=world.neighborhoodActions.find(a=>a.kind==='decor' && a.item.id===id);
    rig.object3D.position.copy(action.point).add(new Vector3(0,-1.6,0));
    for(let i=0;i<6;i++) world.buyNearby();
    assert.equal(world.homeStyle[id],0);assert.equal(world.money,0);
    world.buyNearby();assert.equal(world.homeStyle[id],1);
  }
  world.money=20;rig.object3D.position.set(2.8,0,8);world.buyNearby();
  assert.equal(world.homeLevel,1);
  for(const id of ['wall','roof','bed']) assert.equal(world.homeStyle[id],1);
});

test('home furniture purchases cannot overdraw and owned pieces can be put away and replaced free', () => {
  const {world,rig}=setup();
  const pieces=world.neighborhoodActions.filter(a=>a.kind==='decor' && !a.item.free);
  for(const action of pieces) {
    rig.object3D.position.copy(action.point).add(new Vector3(0,-1.6,0));
    world.money=action.item.price-1;world.buyNearby();
    assert.equal(world.money,action.item.price-1);assert.ok(!world.ownedFurniture.has(action.item.id));
    world.money=action.item.price;world.buyNearby();
    assert.equal(world.money,0);assert.ok(world.placedFurniture.has(action.item.id));
    assert.ok(world.home.children.some(c=>c.attrs['data-furniture']===action.item.id));
    world.buyNearby();assert.ok(!world.placedFurniture.has(action.item.id));
    assert.ok(!world.home.children.some(c=>c.attrs['data-furniture']===action.item.id));
    world.buyNearby();assert.ok(world.placedFurniture.has(action.item.id));assert.equal(world.money,0);
  }
  world.money=10;rig.object3D.position.set(2.8,0,8);world.buyNearby();
  assert.equal(world.placedFurniture.size,6);assert.equal(world.ownedFurniture.size,6);
  const f=world.fashion;world.updateFashion(f.deadline);
  const paint=world.neighborhoodActions.find(a=>a.kind==='decor'&&a.item.id==='wall');
  rig.object3D.position.copy(paint.point).add(new Vector3(0,-1.6,0));world.buyNearby();
  assert.equal(world.homeStyle.wall,0);
  world.updateFashion(f.showStarted+f.duration);world.updateFashion(f.intermissionEnds);
  assert.equal(world.placedFurniture.size,6);assert.equal(world.ownedFurniture.size,6);
});
