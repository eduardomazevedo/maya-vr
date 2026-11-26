const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const components={};
const mathContext={AFRAME:{registerComponent:(name,value)=>components[name]=value}};
vm.runInNewContext(fs.readFileSync('public/realism.js','utf8'),mathContext);

test('sculpted profile surfaces have finite UVs and outward-facing triangles',()=>{
  for(const axis of ['x','y']) {
    const rings=[{x:0,y:0,z:0,ry:1,rz:.7},{x:axis==='x'?1:0,y:axis==='y'?1:0,z:0,ry:1,rz:.7}];
    const mesh=mathContext.horseProfile(rings,24,axis);
    assert.equal(mesh.positions.length,50*3);assert.equal(mesh.indices.length,24*6);
    assert.ok(mesh.positions.every(Number.isFinite));assert.ok(mesh.uv.every(v=>v>=0 && v<=1));
    assert.ok(mesh.indices.every(i=>i>=0 && i<50));
    const [a,b,c]=mesh.indices.slice(0,3).map(i=>mesh.positions.slice(i*3,i*3+3));
    const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
    const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    assert.ok(axis==='x' ? normal[1]>0 : normal[0]>0);
  }
});

test('horse meshes build in the actual bundled THREE engine and share resources',{
  skip:!fs.existsSync('.vendor/aframe-1.8.0.min.js') && 'Run npm run dev once to download the pinned engine'
},()=>{
  const {T,context}=require('./helpers/three.cjs')();
  const definitions={};context.AFRAME={THREE:T,registerComponent:(name,value)=>definitions[name]=value};
  vm.runInNewContext(fs.readFileSync('public/realism.js','utf8'),context);
  const models=[];
  for(let i=0;i<2;i++) definitions['sculpted-unicorn'].init.call({el:{setObject3D:(name,model)=>models.push(model)}});
  assert.notEqual(models[0],models[1]);
  assert.ok(models[0].children.length<=12,'batched model should use at most twelve draw calls');
  const bounds=new T.Box3().setFromObject(models[0]);
  assert.ok(bounds.min.y>=0 && bounds.max.y>2.6 && bounds.max.y<3);
  assert.ok(bounds.min.x< -1.2 && bounds.max.x>1);
  models[0].children.forEach((mesh,i)=>{
    assert.equal(mesh.geometry,models[1].children[i].geometry);
    assert.equal(mesh.material,models[1].children[i].material);
    for(const name of ['position','normal','uv']) assert.ok(mesh.geometry.attributes[name].array.every(Number.isFinite));
    assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius));
  });
});

test('pavilion builds valid batched geometry and changes flowers and silk with the theme',{
  skip:!fs.existsSync('.vendor/aframe-1.8.0.min.js') && 'Run npm run dev once to download the pinned engine'
},()=>{
  const {T,context}=require('./helpers/three.cjs')();
  const definitions={};context.AFRAME={THREE:T,registerComponent:(name,value)=>definitions[name]=value};
  context.THEME_RULES={Pink:{color:'#ff91c7'},Blue:{color:'#82cbef'}};
  vm.runInNewContext(fs.readFileSync('public/realism.js','utf8'),context);
  const world={fashion:{theme:'Pink'}};
  const el={hasLoaded:true,components:{'rainbow-world':world},setObject3D(){}};
  const component=Object.assign({el},definitions['garden-pavilion']);component.init();
  assert.equal(component.flowerMaterial.color.getHexString(),'ff91c7');
  assert.ok(component.model.children.length<=5);
  component.model.traverse(node=>{
    if(!node.isMesh)return;
    for(const name of ['position','normal','uv']) assert.ok(node.geometry.attributes[name].array.every(Number.isFinite));
  });
  world.fashion.theme='Blue';component.applyTheme();
  assert.equal(component.flowerMaterial.color.getHexString(),'82cbef');
  assert.equal(component.silkMaterial.color.getHexString(),'82cbef');
});
