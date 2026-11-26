const fs=require('node:fs'),vm=require('node:vm');

// The project pins A-Frame 1.8.0. Stop its bundle after THREE initializes, before
// A-Frame's DOM custom elements, to validate actual geometry without a browser.
module.exports=function loadThree() {
  let source=fs.readFileSync('.vendor/aframe-1.8.0.min.js','utf8');
  const cut=source.indexOf('const FE=NE;');
  if(cut<0 || !source.includes('n.d(i,{default:()=>EI})')) throw Error('Update test adapter for the new A-Frame bundle');
  source=source.slice(0,cut)+'globalThis.__THREE=NE;})(),i.default})()));';
  source=source.replace('n.d(i,{default:()=>EI})','n.d(i,{default:()=>globalThis.__THREE})');
  const noop=()=>{};
  const drawing={fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop};
  const document={addEventListener:noop,removeEventListener:noop,baseURI:'file:///tmp/',
    createElement:()=>({width:256,height:256,getContext:()=>drawing})};
  const context={self:{location:{href:'file:///tmp/'}},document,window:{addEventListener:noop,removeEventListener:noop},
    navigator:{userAgent:'node'},console,TextDecoder,TextEncoder,URL,performance};
  vm.runInNewContext(source,context,{timeout:15000});
  return {T:context.__THREE,context};
};
