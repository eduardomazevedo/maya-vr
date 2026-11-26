// Request only frame rates actually offered by this headset/browser.
async function requestBestRefreshRate(session) {
  if(!session?.updateTargetFrameRate || !session.supportedFrameRates) return null;
  const rates=[...session.supportedFrameRates].filter(rate=>Number.isFinite(rate) && rate>0 && rate<=120).sort((a,b)=>b-a);
  for(const rate of rates) {
    try { await session.updateTargetFrameRate(rate); return rate; }
    catch { /* Older browsers may advertise a mode they cannot currently enter. */ }
  }
  return null;
}

AFRAME.registerComponent('quest-performance', {
  init() {
    this.frames=0; this.elapsed=0; this.target=null;
    this.enter=async()=>{
      this.frames=0; this.elapsed=0;
      const xr=this.el.renderer?.xr;
      const session=xr?.getSession();
      if(!session) return;
      try { xr.setFoveation?.(.5); } catch { /* Optional compositor feature. */ }
      const rate=await requestBestRefreshRate(session);
      if(xr.getSession()===session) this.target=rate;
    };
    this.exit=()=>{this.target=null;this.frames=0;this.elapsed=0;};
    this.el.addEventListener('enter-vr',this.enter);
    this.el.addEventListener('exit-vr',this.exit);
  },
  tick(time,delta) {
    if(!delta || delta>1000 || document.hidden) {this.frames=0;this.elapsed=0;return;}
    this.frames++; this.elapsed+=delta;
    if(this.elapsed<2000) return;
    const fps=Math.round(this.frames*1000/this.elapsed);
    const session=this.el.renderer?.xr.getSession();
    const rate=this.target || session?.frameRate;
    const text=`${session ? 'VR' : 'Preview'}: ${fps} app FPS${rate ? ` | target ${rate} Hz` : ''}`;
    const label=document.querySelector('#performance');
    if(label) label.textContent=text;
    document.querySelector('#vr-performance')?.setAttribute('sign','text',text);
    this.frames=0;this.elapsed=0;
  },
  remove() {
    this.el.removeEventListener('enter-vr',this.enter);
    this.el.removeEventListener('exit-vr',this.exit);
  }
});

AFRAME.registerComponent('world-finish', {
  init() {
    this.ready=()=>{
      const T=AFRAME.THREE;
      // Procedural daylight and grass textures stay local and avoid image downloads.
      const sky=document.createElement('canvas'); sky.width=512;sky.height=256;
      const ctx=sky.getContext('2d');
      const gradient=ctx.createLinearGradient(0,0,0,256);
      gradient.addColorStop(0,'#6fa9d7');gradient.addColorStop(.5,'#d8eafa');gradient.addColorStop(1,'#f6decf');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,512,256);
      const sun=ctx.createRadialGradient(365,74,1,365,74,28);
      sun.addColorStop(0,'rgba(255,250,225,1)');sun.addColorStop(.18,'rgba(255,245,214,0.85)');sun.addColorStop(1,'rgba(255,239,218,0)');
      ctx.fillStyle=sun;ctx.fillRect(330,39,70,70);
      this.skyTexture=new T.CanvasTexture(sky);this.skyTexture.colorSpace=T.SRGBColorSpace;
      this.skyGeometry=new T.SphereGeometry(95,32,16);
      this.skyMaterial=new T.MeshBasicMaterial({map:this.skyTexture,side:T.BackSide,fog:false});
      this.el.setObject3D('daylight-sky',new T.Mesh(this.skyGeometry,this.skyMaterial));
      // Shared reflection lighting makes coats, satin and metal read as materials.
      const generator=new T.PMREMGenerator(this.el.renderer);
      this.environment=generator.fromEquirectangular(this.skyTexture);generator.dispose();
      this.el.object3D.environment=this.environment.texture;
      const grass=document.createElement('canvas');grass.width=256;grass.height=256;
      const g=grass.getContext('2d');g.fillStyle='#b6cba0';g.fillRect(0,0,256,256);
      let seed=17;
      for(let i=0;i<6000;i++) {
        seed=(seed*1664525+1013904223)>>>0;const x=seed%256;
        seed=(seed*1664525+1013904223)>>>0;const y=seed%256;
        g.fillStyle=i%2 ? '#c7d6ae' : '#9ebc8c';g.fillRect(x,y,1,2);
      }
      this.groundTexture=new T.CanvasTexture(grass);this.groundTexture.colorSpace=T.SRGBColorSpace;
      this.groundTexture.wrapS=this.groundTexture.wrapT=T.RepeatWrapping;this.groundTexture.repeat.set(60,60);
      const mesh=this.el.querySelector('#ground')?.getObject3D('mesh');
      if(mesh) {mesh.material.map=this.groundTexture;mesh.material.roughness=1;mesh.material.needsUpdate=true;}
    };
    if(this.el.hasLoaded) this.ready();
    else this.el.addEventListener('loaded',this.ready,{once:true});
  },
  remove() {
    this.el.removeEventListener('loaded',this.ready);
    this.el.removeObject3D('daylight-sky');
    this.skyTexture?.dispose();this.skyGeometry?.dispose();this.skyMaterial?.dispose();this.groundTexture?.dispose();
    if(this.environment) {this.el.object3D.environment=null;this.environment.dispose();}
  }
});

let contactTexture;
AFRAME.registerComponent('soft-contact', {
  init() {
    const T=AFRAME.THREE;
    if(!contactTexture) {
      const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
      const ctx=canvas.getContext('2d');
      const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
      gradient.addColorStop(0,'rgba(55,42,62,0.28)');gradient.addColorStop(1,'rgba(55,42,62,0)');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
      contactTexture=new T.CanvasTexture(canvas);
    }
    this.geometry=new T.PlaneGeometry(2.3,1.15);
    this.material=new T.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false});
    const mesh=new T.Mesh(this.geometry,this.material);mesh.rotation.x=-Math.PI/2;mesh.position.y=.025;
    this.el.setObject3D('soft-contact',mesh);
  },
  remove() { this.el.removeObject3D('soft-contact');this.geometry.dispose();this.material.dispose(); }
});
