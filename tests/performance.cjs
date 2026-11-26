const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function setup() {
  const components={},label={},hud={setAttribute(key,prop,value){this.text=value;}};
  const context={AFRAME:{THREE:{},registerComponent:(name,value)=>components[name]=value},
    document:{hidden:false,querySelector:selector=>selector==='#performance' ? label : hud}};
  vm.runInNewContext(fs.readFileSync('public/polish.js','utf8'),context);
  return {request:context.requestBestRefreshRate,components,label,hud};
}

test('requests the highest offered rate at or below 120 Hz, never 125',async()=>{
  const {request}=setup();const calls=[];
  const result=await request({supportedFrameRates:[72,90,120,125],updateTargetFrameRate:async rate=>calls.push(rate)});
  assert.equal(result,120);assert.deepEqual(calls,[120]);
});

test('falls back when a high rate is rejected and supports older browsers',async()=>{
  const {request}=setup();const calls=[];
  const result=await request({supportedFrameRates:[72,90,120],updateTargetFrameRate:async rate=>{calls.push(rate);if(rate===120)throw Error('unavailable');}});
  assert.equal(result,90);assert.deepEqual(calls,[120,90]);
  assert.equal(await request({}),null);assert.equal(await request(null),null);
  assert.equal(await request({supportedFrameRates:[120],updateTargetFrameRate:async()=>{throw Error('denied');}}),null);
});

test('FPS display measures callback cadence separately from the requested refresh rate',()=>{
  const {components,label,hud}=setup();
  const component=Object.assign({el:{renderer:{xr:{getSession:()=>({frameRate:120})}},addEventListener(){}}},components['quest-performance']);
  component.init();component.target=120;
  for(let i=0;i<190;i++) component.tick(i*1000/90,1000/90);
  assert.match(label.textContent,/90 app FPS/);assert.match(label.textContent,/target 120 Hz/);
  assert.equal(hud.text,label.textContent);
});
