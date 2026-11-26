/* Sculpted, fully 3D horses. Geometry and materials are shared across contestants. */
function horseProfile(rings, segments=24, axis='x') {
  const positions=[],uv=[],indices=[];
  rings.forEach((ring,i)=>{
    for(let j=0;j<=segments;j++) {
      const a=j/segments*Math.PI*2, c=Math.cos(a)*ring.ry, s=Math.sin(a)*ring.rz;
      positions.push(ring.x+(axis==='y' ? c : 0),ring.y+(axis==='x' ? c : 0),ring.z+s);
      uv.push(i/(rings.length-1),j/segments);
      if(i<rings.length-1 && j<segments) {
        const p=i*(segments+1)+j,n=p+segments+1;
        // The transverse basis reverses handedness between vertical and horizontal sweeps.
        if(axis==='x') indices.push(p,p+1,n,p+1,n+1,n);
        else indices.push(p,n,p+1,p+1,n,n+1);
      }
    }
  });
  return {positions,uv,indices};
}

class SculptureBatch {
  constructor(T) {this.T=T;this.parts=new Map();}
  add(geometry,material,position=[0,0,0],scale=[1,1,1],rotation=[0,0,0]) {
    const T=this.T, pose=new T.Object3D();
    pose.position.set(...position);pose.scale.set(...scale);pose.rotation.set(...rotation);pose.updateMatrix();
    const copy=geometry.clone().applyMatrix4(pose.matrix);
    const flat=copy.index ? copy.toNonIndexed() : copy;
    if(!this.parts.has(material)) this.parts.set(material,[]);
    this.parts.get(material).push({position:Array.from(flat.attributes.position.array),
      normal:Array.from(flat.attributes.normal.array),uv:Array.from(flat.attributes.uv.array)});
    if(flat!==copy) flat.dispose();copy.dispose();
  }
  finish() {
    const T=this.T,group=new T.Group();
    for(const [material,parts] of this.parts) {
      const geometry=new T.BufferGeometry();
      for(const [name,size] of [['position',3],['normal',3],['uv',2]]) {
        geometry.setAttribute(name,new T.Float32BufferAttribute(parts.flatMap(part=>part[name]),size));
      }
      geometry.computeBoundingSphere();group.add(new T.Mesh(geometry,material));
    }
    return group;
  }
}

let sharedHorse;
function createSculptedHorse(T) {
  const fur=document.createElement('canvas');fur.width=256;fur.height=256;
  const ctx=fur.getContext('2d');ctx.fillStyle='#f6f1ef';ctx.fillRect(0,0,256,256);
  let seed=71;
  for(let i=0;i<12000;i++) {
    seed=(1664525*seed+1013904223)>>>0;const x=seed%256;
    seed=(1664525*seed+1013904223)>>>0;const y=seed%256;
    ctx.strokeStyle=i%2 ? '#e4dcda' : '#ffffff';ctx.lineWidth=.35;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2,y+.6);ctx.stroke();
  }
  const coatTexture=new T.CanvasTexture(fur);coatTexture.colorSpace=T.SRGBColorSpace;
  coatTexture.wrapS=coatTexture.wrapT=T.RepeatWrapping;coatTexture.repeat.set(3,3);
  const material=(color,roughness=.45,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const coat=new T.MeshStandardMaterial({color:'#fce5e9',map:coatTexture,bumpMap:coatTexture,bumpScale:.004,roughness:.62});
  const nose=material('#c795a5',.72),hoof=material('#79606f',.3),gold=material('#eac777',.2,.8);
  const eye=material('#16151c',.08),iris=material('#586b91',.22),inner=material('#daafbd',.75);
  const highlight=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false});
  const mane=[material('#ecc4d8',.3,.1),material('#c4b9dd',.3,.1),material('#f4e6d1',.32,.08)];
  const batch=new SculptureBatch(T),sphere=new T.SphereGeometry(1,24,16);
  const ellipsoid=(pos,scale,mat=coat,rot=[0,0,0])=>batch.add(sphere,mat,pos,scale,rot);
  const profile=(rows,axis='x')=>{
    const data=horseProfile(rows.map(([x,y,ry,rz])=>({x,y,z:0,ry,rz})),24,axis);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));geo.setIndex(data.indices);geo.computeVertexNormals();
    batch.add(geo,coat);geo.dispose();
  };
  profile([[-.86,1.15,0,0],[-.72,1.18,.26,.24],[-.48,1.2,.4,.3],[-.12,1.2,.4,.31],
    [.28,1.19,.38,.3],[.57,1.2,.4,.32],[.77,1.21,.25,.24],[.86,1.22,0,0]]);
  profile([[-.46,1.18,.2,.21],[-.48,1.42,.25,.22],[-.54,1.66,.22,.18],[-.64,1.89,.16,.14],[-.65,2.1,.12,.11]],'y');
  profile([[-1.28,1.9,0,0],[-1.21,1.9,.105,.155],[-1.08,1.95,.13,.16],[-.91,2.04,.17,.155],
    [-.72,2.1,.22,.175],[-.55,2.12,.15,.14],[-.5,2.12,0,0]]);
  ellipsoid([-1.16,1.9,0],[.16,.105,.16],nose);
  ellipsoid([-.71,1.98,0],[.16,.17,.18]);
  // Four tapered limbs with a visible knee/hock, fetlock and shaped hoof.
  for(const x of [-.52,.57]) for(const z of [-.23,.23]) {
    const rear=x>0, knee=x+(rear ? .12 : -.025),ankle=x+(rear ? -.04 : -.01);
    ellipsoid([x,1.0,z],[.16,.29,.13]);
    ellipsoid([knee,.64,z],[.083,.1,.075]);
    const bone=(top,bottom,r1,r2)=>{
      const dx=top[0]-bottom[0],dy=top[1]-bottom[1];
      const geo=new T.CylinderGeometry(r1,r2,Math.hypot(dx,dy),12);
      batch.add(geo,coat,[(top[0]+bottom[0])/2,(top[1]+bottom[1])/2,z],[1,1,1],[0,0,-Math.atan2(dx,dy)]);
      geo.dispose();
    };
    bone([x,1.1],[knee,.64],.095,.075);
    bone([knee,.64],[ankle,.19],.056,.05);
    ellipsoid([ankle,.19,z],[.072,.09,.07]);
    const foot=new T.CylinderGeometry(.075,.105,.15,16);
    batch.add(foot,hoof,[ankle-.025,.1,z],[1.15,1,1],[0,0,-.12]);foot.dispose();
  }
  for(const side of [-1,1]) {
    ellipsoid([-.59,2.32,side*.135],[.075,.19,.055],coat,[side*.25,0,-.2]);
    ellipsoid([-.625,2.33,side*.141],[.025,.12,.039],inner,[side*.25,0,-.2]);
    ellipsoid([-.83,2.09,side*.157],[.063,.046,.035],eye);
    ellipsoid([-.85,2.091,side*.184],[.028,.031,.012],iris);
    ellipsoid([-.855,2.092,side*.194],[.014,.025,.008],eye);
    ellipsoid([-.865,2.108,side*.2],[.01,.01,.006],highlight);
    ellipsoid([-1.205,1.924,side*.128],[.038,.019,.019],eye,[0,0,-.25]);
  }
  const horn=new T.ConeGeometry(.085,.58,24);
  batch.add(horn,gold,[-.82,2.47,0]);horn.dispose();
  const spiral=[];
  for(let i=0;i<=72;i++) {
    const t=i/72,a=t*Math.PI*10,r=.085*(1-t);
    spiral.push(new T.Vector3(-.82+Math.cos(a)*r,2.18+t*.58,Math.sin(a)*r));
  }
  const twist=new T.TubeGeometry(new T.CatmullRomCurve3(spiral),72,.009,5,false);
  batch.add(twist,mane[2]);twist.dispose();
  // Tapered, curved locks instead of round candyfloss blobs.
  for(let i=0;i<15;i++) {
    const t=i/14,z=(i%3-1)*.035;
    const points=[new T.Vector3(-.5-t*.08,2.22-t*.67,z),
      new T.Vector3(-.3-t*.05,2.16-t*.65,.13),
      new T.Vector3(-.23+t*.2,1.96-t*.68,.27),
      new T.Vector3(-.12+t*.22,1.79-t*.59,.29)];
    const lock=new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.036-(i%3)*.005,6,false);
    batch.add(lock,mane[i%3]);lock.dispose();
  }
  for(let i=0;i<12;i++) {
    const t=i/12,a=t*Math.PI*2;
    const points=[new T.Vector3(.77,1.36,0),new T.Vector3(1.04,1.21,Math.sin(a)*.07),
      new T.Vector3(1.16+Math.cos(a)*.04,.64,Math.sin(a)*.11),new T.Vector3(1.02+Math.cos(a)*.08,.24,Math.sin(a)*.12)];
    const strand=new T.TubeGeometry(new T.CatmullRomCurve3(points),16,.034,6,false);
    batch.add(strand,mane[i%3]);strand.dispose();
  }
  sphere.dispose();
  return batch.finish();
}

AFRAME.registerComponent('sculpted-unicorn',{
  init() {
    if(!sharedHorse) sharedHorse=createSculptedHorse(AFRAME.THREE);
    this.el.setObject3D('sculpted-unicorn',sharedHorse.clone(true));
  },
  remove() {this.el.removeObject3D('sculpted-unicorn');}
});

AFRAME.registerComponent('garden-pavilion',{
  init() {
    this.ready=()=>{
      const T=AFRAME.THREE,batch=new SculptureBatch(T);
      const stone=new T.MeshStandardMaterial({color:'#e7d9c6',roughness:.9});
      const gold=new T.MeshStandardMaterial({color:'#c9ab70',metalness:.65,roughness:.28});
      const leaf=new T.MeshStandardMaterial({color:'#62866b',roughness:.9});
      this.flowerMaterial=new T.MeshStandardMaterial({color:'#e8acc9',roughness:.7});
      this.silkMaterial=new T.MeshStandardMaterial({color:'#edc6dd',roughness:.48,side:T.DoubleSide});
      const cylinder=new T.CylinderGeometry(.12,.16,3.8,12),ball=new T.SphereGeometry(1,12,8);
      for(const x of [-19.5,-8.5]) for(const z of [-12,-6.5]) {
        batch.add(cylinder,stone,[x,1.8,z]);
        batch.add(ball,gold,[x,3.8,z],[.19,.15,.19]);
      }
      const beam=new T.BoxGeometry(11.4,.14,.16);
      for(const z of [-12,-6.5]) batch.add(beam,stone,[-14,3.55,z]);
      const rail=new T.BoxGeometry(.14,.14,5.8);
      for(const x of [-19.5,-8.5]) batch.add(rail,stone,[x,3.55,-9.25]);
      // Pleated fabric panels frame the outdoor runway without blocking its front.
      const curtain=new T.PlaneGeometry(1.3,3,12,12);
      const position=curtain.attributes.position;
      for(let i=0;i<position.count;i++) position.setZ(i,Math.sin(position.getX(i)*22)*.07);
      curtain.computeVertexNormals();
      for(const x of [-18.7,-9.3]) batch.add(curtain,this.silkMaterial,[x,1.95,-12]);
      const petal=new T.SphereGeometry(1,8,6);
      // Flower beds sit outside the runway and shop approach.
      for(let i=0;i<50;i++) {
        const x=i<25 ? -19.6 : -8.4,z=-12+(i%25)*.23;
        batch.add(ball,leaf,[x,.22,z],[.3,.23,.24]);
        for(let j=0;j<4;j++) {
          const a=j*Math.PI/2;
          batch.add(petal,this.flowerMaterial,[x+Math.cos(a)*.085,.47,z+Math.sin(a)*.085],[.085,.04,.07]);
        }
        batch.add(ball,gold,[x,.5,z],[.035,.025,.035]);
      }
      for(const geo of [cylinder,ball,beam,rail,petal,curtain]) geo.dispose();
      this.model=batch.finish();this.el.setObject3D('garden-pavilion',this.model);
      this.materials=[stone,gold,leaf,this.flowerMaterial,this.silkMaterial];
      this.applyTheme();
    };
    if(this.el.hasLoaded) this.ready();else this.el.addEventListener('loaded',this.ready,{once:true});
  },
  applyTheme() {
    const world=this.el.components['rainbow-world'];
    if(!world?.fashion || !this.flowerMaterial) return;
    this.flowerMaterial.color.set(THEME_RULES[world.fashion.theme].color);
    this.silkMaterial.color.set(THEME_RULES[world.fashion.theme].color);
  },
  remove() {
    this.el.removeEventListener('loaded',this.ready);
    this.model?.traverse(node=>node.geometry?.dispose());
    this.materials?.forEach(material=>material.dispose());this.el.removeObject3D('garden-pavilion');
  }
});
