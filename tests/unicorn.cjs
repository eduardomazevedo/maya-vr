const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup(offset = 0) {
  class Color {
    set(hex) { this.value = Number.parseInt(hex.slice(1), 16); return this; }
    lerp(other, amount) { this.value += (other.value - this.value) * amount; return this; }
  }
  let component;
  const context = vm.createContext({AFRAME: {registerComponent(name, definition) { component = definition; }}});
  vm.runInContext(fs.readFileSync('public/unicorn.js', 'utf8'), context);
  const palettes = vm.runInContext('UNICORN_PALETTES', context);
  return {palettes, instance: {...component, paletteOffset: offset, coatColor: new Color(),
    colorTarget: new Color(), paletteMaterials: Array.from({length:7}, (_,hair)=>({hair,material:{color:new Color()}}))}};
}
const hex = color => Number.parseInt(color.slice(1),16);

test('unicorn colors hold, blend continuously, and wrap through all palettes', () => {
  const {instance:u, palettes:p} = setup();
  u.applyPalette(0);
  assert.equal(u.coatColor.value,hex(p[0].coat));
  u.applyPalette(20000);
  assert.equal(u.coatColor.value,hex(p[0].coat));
  u.applyPalette(22000);
  assert.equal(u.coatColor.value,(hex(p[0].coat)+hex(p[1].coat))/2);
  for(let i=1;i<=p.length;i++) {
    u.applyPalette(i*24000);
    assert.equal(u.coatColor.value,hex(p[i%p.length].coat));
    u.paletteMaterials.forEach(({material,hair})=>assert.equal(material.color.value,hex(p[i%p.length].hair[hair])));
  }
});

test('unicorns retain independent color state while starting in different palettes', () => {
  const a=setup(0), b=setup(3);
  a.instance.applyPalette(0);b.instance.applyPalette(0);
  assert.notEqual(a.instance.coatColor.value,b.instance.coatColor.value);
  const before=b.instance.coatColor.value;
  a.instance.applyPalette(24000);
  assert.equal(b.instance.coatColor.value,before);
});

test('removing a contestant disposes only its private color materials', () => {
  const {instance:u}=setup();let disposed=0, removed=false;
  u.el={removeObject3D(key){assert.equal(key,'unicorn');removed=true;}};
  u.paletteMaterials.forEach(entry=>entry.material.dispose=()=>disposed++);
  u.remove();
  assert.equal(disposed,7);assert.equal(removed,true);assert.equal(u.disposed,true);
});
