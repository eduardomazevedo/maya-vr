/* All art is built locally; no models, fonts, or controller downloads. */
const T = AFRAME.THREE;

// Game fashion ratings describe the toy's look, never the person playing.
// [body area, palette, cute-detail motif, cuteness rating out of 10]
const STYLE = {
  crown:['head','gold','princess',8], wings:['back','blue','fairy',9], bow:['neck','pink','bows',10],
  glasses:['face','purple','pop',7], hat:['head','blue','party',7], saddle:['back','rainbow','rainbow',8],
  necklace:['neck','gold','princess',9], boots:['feet','pink','princess',8], flowers:['head','pink','flowers',10],
  cape:['back','purple','hero',8], headphones:['face','blue','pop',8], tailbow:['tail','rainbow','bows',9],
  potionPink:['charm','pink','bows',10], potionBlue:['charm','blue','fairy',9], potionGold:['charm','gold','princess',9]
};
const EXTRA_ITEMS = [
  ['roseTiara','Rose tiara',6,'crown','pink','princess',10],
  ['lavenderTiara','Lavender tiara',6,'crown','purple','princess',10],
  ['peachBow','Peach bow',3,'bow','peach','bows',10],
  ['lilacBow','Lilac bow',3,'bow','purple','bows',10],
  ['roseWings','Rose fairy wings',9,'wings','pink','fairy',10],
  ['lilacWings','Lilac fairy wings',9,'wings','purple','fairy',10],
  ['daisyCrown','Daisy crown',7,'flowers','peach','flowers',10],
  ['lilacFlowers','Lilac flower crown',7,'flowers','purple','flowers',10],
  ['rosePearls','Rose pearls',5,'necklace','pink','princess',10],
  ['lilacPearls','Lilac pearls',5,'necklace','purple','princess',10],
  ['roseBoots','Rose glitter boots',7,'boots','pink','princess',9],
  ['lilacBoots','Lilac glitter boots',7,'boots','purple','princess',9],
  ['roseTail','Rose tail ribbon',3,'tailbow','pink','bows',10],
  ['lilacTail','Lilac tail ribbon',3,'tailbow','purple','bows',10],
  ['peachSaddle','Peach picnic saddle',6,'saddle','peach','flowers',9],
  ['roseCape','Rose princess cape',8,'cape','pink','princess',9],
  ['lilacPotion','Lilac dream potion',3,'potionBlue','purple','fairy',10],
  ['peachPotion','Peach blossom potion',3,'potionPink','peach','flowers',10]
].map(([id,name,price,base,palette,motif,cute])=>({id,name,price,base,palette,motif,cute}));
for(const [key,label] of [['mint','Mint'],['blue','Sky'],['gold','Honey']]) {
  for(const [suffix,name,base,motif,price] of [
    ['Tiara','tiara','crown','princess',5], ['Wings','wings','wings','fairy',7],
    ['Bow','bow','bow','bows',3], ['Flowers','flower crown','flowers','flowers',5],
    ['Pearls','pearls','necklace','princess',4], ['Potion','potion','potionBlue','fairy',3]
  ]) EXTRA_ITEMS.push({id:key+suffix,name:`${label} ${name}`,price,base,palette:key,motif,cute:10});
}
for(const item of EXTRA_ITEMS) STYLE[item.id]=[STYLE[item.base][0],item.palette,item.motif,item.cute];
const PALETTES = {pink:['#ff9fce','#ffe1ef','#ff72ba'], purple:['#c9a3f5','#f0e1ff','#a777de'],
  peach:['#ffc79e','#fff0d6','#ffe29c'], mint:['#a2e5c5','#e4fff2','#71c9ae'],
  blue:['#9ad5f5','#e4f6ff','#71b4e8'], gold:['#f3d27d','#fff1be','#d4a743']};
const THEME_RULES = {
  'Princess tea party': {palettes:['pink','gold','purple'], motifs:['princess','bows'], hint:'Pink, gold or lilac with princess details and bows', color:'#f6bee8'},
  'Pastel fairy garden': {palettes:['pink','purple','blue'], motifs:['fairy','flowers'], hint:'Pastel wings, flowers and fairy potions', color:'#c8e8d4'},
  'Bows and blossoms': {palettes:['pink','peach','purple'], motifs:['bows','flowers'], hint:'Match soft colors with bows and flowers', color:'#f9cfdf'},
  'Pink Garden': {palettes:['pink'], motifs:['flowers','bows'], hint:'Pink flowers and rosy bows', color:'#ffc4e1'},
  'Lilac Dream': {palettes:['purple'], motifs:['fairy','princess'], hint:'Lilac wings, tiaras and dreamy potions', color:'#d7c3f6'},
  'Peach Picnic': {palettes:['peach'], motifs:['flowers','bows'], hint:'Peach bows, daisies and picnic saddles', color:'#ffddbc'},
  'Rainbow Party': {palettes:['rainbow','blue','pink'], motifs:['rainbow','party'], hint:'Rainbow ribbons, colorful saddles and party hats', color:'#d3e6ff'},
  'Golden Royalty': {palettes:['gold'], motifs:['princess'], hint:'Golden crowns, pearls and sunshine potions', color:'#ffe7a0'},
  'Cloud Castle': {palettes:['blue'], motifs:['fairy','princess'], hint:'Cloud-blue wings and magical royal details', color:'#c3edff'},
  'Rose Tea Party': {palettes:['pink'], motifs:['princess','flowers'], hint:'Rose tiaras, pink pearls and flower crowns', color:'#ffc9d7'},
  'Glitter Pop Star': {palettes:['pink','purple'], motifs:['pop','princess'], hint:'Pink or lilac sparkle with glasses and pearls', color:'#e6c4fa'},
  'Moonlight Magic': {palettes:['purple','blue'], motifs:['fairy','princess'], hint:'Blue and lilac wings, tiaras and dream potions', color:'#c9c9f9'},
  'Sunset Blossom': {palettes:['peach','gold'], motifs:['flowers','princess'], hint:'Peach flowers and warm golden details', color:'#ffcfb1'},
  'Butterfly Ball': {palettes:['pink','purple','blue'], motifs:['fairy','bows'], hint:'Fairy wings with matching bows and potions', color:'#eed0ff'},
  'Candy Ribbon': {palettes:['pink','peach','rainbow'], motifs:['bows','rainbow'], hint:'Candy-colored bows, ribbons and rainbow saddles', color:'#ffdae7'},
  'Mint Meadow': {palettes:['mint'], motifs:['flowers','fairy'], hint:'Mint flowers, wings and magical potions', color:'#bde9d5'},
  'Sky Blue Ball': {palettes:['blue'], motifs:['princess','bows'], hint:'Sky-blue tiaras, pearls and bows', color:'#c9e7fa'},
  'Honey Garden': {palettes:['gold'], motifs:['flowers','fairy'], hint:'Honey-gold flowers, wings and potions', color:'#f5df9f'},
  'Mermaid Lagoon': {palettes:['mint','blue'], motifs:['fairy','princess'], hint:'Sea-blue and mint wings, pearls and tiaras', color:'#b6e7e3'},
  'Rose and Mint': {palettes:['pink','mint'], motifs:['bows','flowers'], hint:'Rose and mint bows and flower crowns', color:'#e3eccc'},
  'Golden Fairy': {palettes:['gold'], motifs:['princess','fairy'], hint:'Golden tiaras, wings and pearls', color:'#f4dda6'}
};
const THEMES = Object.keys(THEME_RULES);
const RUNWAY_TURN_MS = 4000;
const RIVAL_NAMES = ['Cupcake','Starlight','Peaches','Luna','Blossom','Twinkle',
  'Rosie','Buttercup','Marshmallow','Daisy','Pearl','Poppy','Glitter','Bluebell',
  'Honey','Clover','Lilac','Snowdrop','Cherry','Moonbeam','Sugarplum','Flora',
  'Sparkle','Velvet'];

function judgeOutfit(ids, theme) {
  const items=[...new Set(ids)].map(id=>STYLE[id]).filter(Boolean);
  if(!items.length) return {score:0,cute:0,coordination:0,theme:0,balance:0};
  const countBy=index=>items.reduce((all,item)=>(all[item[index]]=(all[item[index]]||0)+1,all),{});
  const palettes=Object.values(countBy(1)), motifs=Object.values(countBy(2)), slots=Object.values(countBy(0));
  const cute=Math.round(items.reduce((sum,item)=>sum+item[3],0)/items.length*2);
  const coordination=Math.round(Math.max(...palettes)/items.length*20);
  const rule=THEME_RULES[theme] || THEME_RULES[THEMES[0]];
  const themePoints=Math.round(items.reduce((sum,item)=>sum+
    (rule.palettes.includes(item[1]) ? 25 : 0)+(rule.motifs.includes(item[2]) ? 25 : 0),0)/items.length);
  const balance=Math.round(Math.max(...motifs)/items.length*10);
  // Overlapping hats, necklaces, etc. clash. Buying more never directly earns points.
  const clashes=slots.reduce((sum,n)=>sum+Math.max(0,n-1),0)*15;
  return {score:Math.max(0,Math.min(100,cute+coordination+themePoints+balance-clashes)),
    cute,coordination,theme:themePoints,balance,clashes};
}

function shuffled(values, random=Math.random) {
  const result=[...values];
  for(let i=result.length-1;i>0;i--) { const j=Math.floor(random()*(i+1)); [result[i],result[j]]=[result[j],result[i]]; }
  return result;
}

AFRAME.registerComponent('sign', {
  dependencies: ['geometry', 'material'],
  schema: { text: {type: 'string'}, color: {default: '#6935a0'} },
  init() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024; this.canvas.height = 128;
    this.texture = new T.CanvasTexture(this.canvas);
    const hud = ['vr-wallet','vr-timer','vr-performance'].includes(this.el.id);
    this.material = new T.MeshBasicMaterial({map: this.texture, transparent: true,
      side: T.DoubleSide, depthTest: !hud, depthWrite: false});
    this.el.getObject3D('mesh').material = this.material;
    if (hud) this.el.getObject3D('mesh').renderOrder = 1000;
  },
  update() {
    const ctx = this.canvas.getContext('2d');
    ctx.clearRect(0, 0, 1024, 128);
    ctx.font = 'bold 66px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // A translucent backing keeps the wallet readable against sky and clouds.
    ctx.fillStyle = '#fff7f0dd'; ctx.fillRect(0, 0, 1024, 128);
    ctx.fillStyle = this.data.color;
    ctx.fillText(this.data.text, 512, 64, 1000);
    this.texture.needsUpdate = true;
  },
  remove() { this.texture.dispose(); this.material.dispose(); }
});

function pathPoint(t) {
  return new T.Vector3(4 * Math.sin(t * Math.PI * 2), 3.8 * Math.sin(t * Math.PI), -4 - 32 * t);
}

function make(tag, attributes, parent) {
  const el = document.createElement(tag);
  if(tag==='a-sphere') { el.setAttribute('segments-width',12); el.setAttribute('segments-height',8); }
  if(tag==='a-cylinder' || tag==='a-cone') el.setAttribute('segments-radial',12);
  if(tag!=='a-plane' && tag!=='a-entity' && !attributes.material) el.setAttribute('material','roughness: 0.55; metalness: 0.04');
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
    this.equipped = new Set();
    this.accessoryGroups = [];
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
      const stage = make('a-entity', {position: `${point.x} ${point.y + .05} ${point.z}`, 'soft-contact':''}, this.el);
      const unicorn = document.querySelector('#unicorn-template').content.firstElementChild.cloneNode(true);
      unicorn.setAttribute('scale', '.7 .7 .7');
      stage.appendChild(unicorn);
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
    this.buildFashion();
    this.buildNeighborhood();
  },
  buildNeighborhood() {
    this.homeLevel = 0;
    this.homeCosts = [10, 25, 50, 100];
    this.homeNames = ['Little cottage', 'Cozy home', 'Garden villa', 'Grand manor', 'Rainbow palace'];
    this.neighborhoodActions = [];
    this.homeColors = [
      {name:'Rose',wall:'#e2b8d0',roof:'#a586b6'},
      {name:'Lilac',wall:'#c4b7e4',roof:'#7c74a8'},
      {name:'Mint',wall:'#acd6bf',roof:'#648e81'},
      {name:'Sky',wall:'#aed4e8',roof:'#638eaf'},
      {name:'Honey',wall:'#ecd79f',roof:'#a88058'},
      {name:'Pearl',wall:'#eee6da',roof:'#ac8e9e'}
    ];
    this.homeStyle = {wall:0,roof:0,bed:0};
    this.ownedFurniture = new Set();
    this.placedFurniture = new Set();
    this.homeDecorItems = [];
    make('a-plane', {position:'0 3 -2.5',width:5,height:.625,
      sign:'text: Your house & unicorn friends are behind spawn!'},this.el);
    this.homeLabel = make('a-plane', {position:'0 4.6 9.8',rotation:'0 180 0',width:6,height:.75,
      sign:'text: Maya\'s little cottage'},this.el);
    const upgrade = make('a-entity',{position:'2.8 0 8'},this.el);
    make('a-cylinder',{radius:.5,height:.6,color:'#e3c37a'},upgrade);
    this.homeUpgradeLabel=make('a-plane',{position:'0 1.25 0',rotation:'0 180 0',width:3.2,height:.4,
      sign:'text: Bigger house: $10 | A / B'},upgrade);
    this.neighborhoodActions.push({kind:'home',point:new T.Vector3(2.8,1.6,8)});
    this.drawHome();
    this.buildHomeDecor();
    const neighbors=[
      {name:'Cupcake',x:-10,z:12,color:'#e6afc9',lines:[
        'Welcome to our neighborhood! Your little cottage is next door.',
        'Collect coins on the rainbow or finish the maze to grow your house.',
        'My favorite thing is visiting friends between fashion shows!']},
      {name:'Starlight',x:10,z:12,color:'#b8addf',lines:[
        'Hello, Maya! I am Starlight. Come chat whenever you like.',
        'Fashion shows start every 25 minutes. There is plenty of time to explore.',
        'A matching bow and crown make a lovely outfit. What will you wear?']},
      {name:'Minty',x:-10,z:24,color:'#a6d2b8',lines:[
        'Hi! I am Minty. I love my peaceful green cottage.',
        'The gold dots in the maze lead to ten coins at the exit.',
        'Your house keeps its upgrades between fashion rounds!']},
      {name:'Sunny',x:10,z:24,color:'#e7cf8d',lines:[
        'Good to see you! I am Sunny. Welcome to my garden.',
        'The stand by your front door makes your house bigger.',
        'I like watching our coats change color in the sunshine!']}
    ];
    this.neighbors=neighbors;
    for(const friend of neighbors) {
      this.makeHouse(friend.x,friend.z,4,3,4,friend.color);
      const stage=make('a-entity',{position:`${friend.x} 0 ${friend.z-3.5}`,'soft-contact':''},this.el);
      const horse=document.querySelector('#unicorn-template').content.firstElementChild.cloneNode(true);
      horse.setAttribute('scale','.75 .75 .75');stage.appendChild(horse);
      make('a-plane',{position:'0 3 0',rotation:'0 180 0',width:4,height:.5,
        sign:`text: ${friend.name} | A / B to talk`},stage);
      friend.dialogueIndex=0;
      this.neighborhoodActions.push({kind:'talk',friend,point:new T.Vector3(friend.x,1.6,friend.z-4)});
    }
    this.conversation=make('a-plane',{position:'0 3.8 7.8',rotation:'0 180 0',width:9,height:1.125,
      sign:'text: Welcome home! Use A / B near a friend to chat.'},this.el);
  },
  makeHouse(x,z,width,height,depth,color,roofColor='#a586b6',bedColor='#fff0d6') {
    // Open front and visible doorway make the home easy to fly into and explore.
    const house=make('a-entity',{position:`${x} 0 ${z}`},this.el);
    make('a-box',{position:'0 -.1 0',width:width+.5,height:.2,depth:depth+.5,color:'#e6d5ba'},house);
    for(const side of [-1,1]) make('a-box',{position:`${side*width/2} ${height/2} 0`,
      width:.16,height,depth,color},house);
    make('a-box',{position:`0 ${height/2} ${depth/2}`,width,height,depth:.16,color},house);
    for(const side of [-1,1]) {
      make('a-box',{position:`${side*(width/4+.45)} ${height/2} ${-depth/2}`,
        width:width/2-.9,height,depth:.16,color},house);
      make('a-box',{position:`${side*(width/4+.45)} ${height*.57} ${-depth/2-.1}`,
        width:.7,height:.8,depth:.08,color:'#9bd8e2',material:'roughness: .2; metalness: .1'},house);
    }
    make('a-box',{position:`0 ${height-.25} ${-depth/2}`,width:1.8,height:.5,depth:.16,color},house);
    make('a-cone',{position:`0 ${height+.6} 0`,height:1.5,'radius-bottom':Math.max(width,depth)*.76,
      'radius-top':0,'segments-radial':4,rotation:'0 45 0',color:roofColor},house);
    make('a-box',{position:`${width*.3} .35 ${depth*.2}`,width:1.5,height:.5,depth:1.8,color:'#d8acd0'},house);
    make('a-box',{position:`${width*.3} .65 ${depth*.2}`,width:1.4,height:.12,depth:1.7,color:bedColor},house);
    make('a-box',{position:`${width*.3} .78 ${depth*.2+.55}`,width:1.1,height:.18,depth:.45,color:'#fff7ed'},house);
    make('a-box',{position:`${width*.3} .64 ${depth*.2+.98}`,width:1.5,height:.8,depth:.12,color:'#b58575'},house);
    return house;
  },
  drawHome() {
    this.home?.remove();
    const level=this.homeLevel,width=4+level*1.2,depth=4+level;
    const colors=this.homeColors;
    this.home=this.makeHouse(0,10+depth/2,width,2.7+level*.4,depth,
      colors[this.homeStyle.wall].wall,colors[this.homeStyle.roof].roof,colors[this.homeStyle.bed].wall);
    this.drawFurniture(width,depth);
    // Each expansion adds a visible tower, so growth is recognizable from outside.
    for(let i=0;i<level;i++) {
      const x=(i%2?1:-1)*(width/2-.45),z=1+Math.floor(i/2)*1.5;
      make('a-cylinder',{position:`${x} ${2+i*.25} ${z}`,radius:.6,height:4+i*.5,color:colors[this.homeStyle.wall].wall},this.home);
      make('a-cone',{position:`${x} ${4.5+i*.5} ${z}`,'radius-bottom':.85,height:1.2,color:colors[this.homeStyle.roof].roof},this.home);
    }
    this.homeLabel.setAttribute('sign','text',`Maya's ${this.homeNames[level]} | Level ${level+1}/5`);
    this.homeLabel.setAttribute('position',`0 ${4.6+level*.4} 9.0`);
    this.homeUpgradeLabel.setAttribute('sign','text',level<4 ? `Bigger house: $${this.homeCosts[level]} | A / B` : 'Rainbow palace complete!');
  },
  buildHomeDecor() {
    make('a-plane',{position:'21 3.2 5.5',rotation:'0 180 0',width:8,height:1,
      sign:'text: HOME DECOR | A / B: buy once, place or put away free'},this.el);
    const choices=[
      {id:'wall',name:'Wall paint',free:true}, {id:'roof',name:'Roof paint',free:true},
      {id:'bed',name:'Bed covers',free:true}, {id:'shelves',name:'Bookshelves',price:6},
      {id:'sofa',name:'Cozy sofa',price:8}, {id:'rug',name:'Round rug',price:3},
      {id:'lamp',name:'Bedside lamp',price:4}, {id:'plant',name:'Potted flowers',price:2},
      {id:'table',name:'Tea table',price:5}
    ];
    choices.forEach((item,i)=>{
      const x=18+(i%3)*3.2,z=8+Math.floor(i/3)*3.2;
      const stand=make('a-entity',{position:`${x} 0 ${z}`},this.el);
      make('a-cylinder',{radius:.5,height:.5,color:item.free?'#abd4c0':'#d6bfde'},stand);
      make('a-sphere',{position:'0 .85 0',radius:.22,color:this.homeColors[i%6].wall},stand);
      item.label=make('a-plane',{position:'0 1.55 0',rotation:'0 180 0',width:3,height:.375,sign:'text: Home decor'},stand);
      this.homeDecorItems.push(item);
      this.neighborhoodActions.push({kind:'decor',item,point:new T.Vector3(x,1.6,z)});
    });
    this.updateHomeDecorLabels();
  },
  updateHomeDecorLabels() {
    for(const item of this.homeDecorItems) {
      const state=item.free ? `${this.homeColors[this.homeStyle[item.id]].name} - change FREE`
        : this.placedFurniture.has(item.id) ? 'PLACED - put away FREE'
        : this.ownedFurniture.has(item.id) ? 'Place FREE' : `$${item.price}`;
      item.label.setAttribute('sign','text',`${item.name}: ${state}`);
    }
  },
  decorateHome(item) {
    if(item.free) {
      this.homeStyle[item.id]=(this.homeStyle[item.id]+1)%this.homeColors.length;
      this.notice(`${item.name}: ${this.homeColors[this.homeStyle[item.id]].name}!`);
    } else {
      if(!this.ownedFurniture.has(item.id)) {
        if(this.money<item.price) {this.notice(`Need $${item.price} for ${item.name}.`);return;}
        this.money-=item.price;this.ownedFurniture.add(item.id);
      }
      if(this.placedFurniture.has(item.id)) {this.placedFurniture.delete(item.id);this.notice(`${item.name} put away. Place it again free!`);}
      else {this.placedFurniture.add(item.id);this.notice(`${item.name} placed in your house!`);}
    }
    this.drawHome();this.updateHomeDecorLabels();
  },
  drawFurniture(width,depth) {
    const box=(position,w,h,d,color,parent=this.home)=>make('a-box',{position,width:w,height:h,depth:d,color},parent);
    for(const id of this.placedFurniture) {
      const group=make('a-entity',{'data-furniture':id},this.home);
      if(id==='shelves') {
        group.setAttribute('position',`-.65 0 ${depth/2-.27}`);
        for(const x of [-.85,.85]) box(`${x} 1.1 0`,.1,2.2,.4,'#aa8064',group);
        for(const y of [.15,.8,1.45,2.1]) box(`0 ${y} 0`,1.8,.1,.45,'#c6a17d',group);
        for(let i=0;i<10;i++) box(`${-.65+(i%5)*.3} ${i<5?1.05:1.7} 0`,.18,.4,.25,this.homeColors[i%6].roof,group);
      } else if(id==='sofa') {
        group.setAttribute('position',`${-width/2+.55} 0 -.3`);
        box('0 .45 0',.85,.5,1.6,'#b8a2d6',group);
        box('-.35 .9 0',.18,.9,1.6,'#9f85bf',group);
        for(const z of [-.7,.7]) box(`0 .75 ${z}`,.85,.45,.15,'#9f85bf',group);
      } else if(id==='rug') {
        make('a-cylinder',{position:'0 .025 -.6',radius:.8,height:.025,color:this.homeColors[this.homeStyle.bed].roof},group);
      } else if(id==='table') {
        box('0 .65 .35',.85,.1,.7,'#d1ac7f',group);
        for(const x of [-.3,.3]) for(const z of [.1,.6]) box(`${x} .3 ${z}`,.07,.6,.07,'#a17c5a',group);
        make('a-cylinder',{position:'0 .78 .35',radius:.1,height:.16,color:'#fff3dc'},group);
      } else if(id==='lamp') {
        group.setAttribute('position',`${width/2-.35} 0 -1.3`);
        make('a-cylinder',{position:'0 .7 0',radius:.035,height:1.4,color:'#bda16b'},group);
        make('a-cone',{position:'0 1.5 0','radius-bottom':.27,'radius-top':.15,height:.35,
          color:'#fff0be',material:'roughness: .8; emissive: #ffda88; emissiveIntensity: .3'},group);
      } else if(id==='plant') {
        group.setAttribute('position',`${-width/2+.35} 0 ${-depth/2+.4}`);
        make('a-cylinder',{position:'0 .22 0',radius:.22,height:.4,color:'#c48b70'},group);
        for(let i=0;i<3;i++) {
          make('a-cylinder',{position:`${(i-1)*.1} .65 0`,radius:.018,height:.55,color:'#64986a'},group);
          make('a-sphere',{position:`${(i-1)*.15} ${.9+i*.1} 0`,radius:.12,color:this.homeColors[i].wall},group);
        }
      }
    }
  },
  interactNeighborhood() {
    const action=this.neighborhoodActions?.filter(a=>this.viewer.distanceToSquared(a.point)<1.5**2)
      .sort((a,b)=>this.viewer.distanceToSquared(a.point)-this.viewer.distanceToSquared(b.point))[0];
    if(!action) return false;
    if(this.fashion?.phase==='show') {this.notice('Enjoy the show! Visit your friends after judging.');return true;}
    if(action.kind==='decor') {this.decorateHome(action.item);}
    else if(action.kind==='talk') {
      const f=action.friend,text=`${f.name}: ${f.lines[f.dialogueIndex++%f.lines.length]}`;
      this.conversation.setAttribute('position',`${f.x} 3.8 ${f.z-4.2}`);
      this.conversation.setAttribute('sign','text',text);this.notice(text);
    } else {
      const cost=this.homeCosts[this.homeLevel];
      if(cost===undefined) this.notice('Your rainbow palace is fully grown!');
      else if(this.money<cost) this.notice(`Need $${cost} to enlarge your house. Collect coins or complete the maze!`);
      else {this.money-=cost;this.homeLevel++;this.drawHome();this.notice(`Welcome to your ${this.homeNames[this.homeLevel]}!`);}
    }
    return true;
  },
  notice(text) {
    this.message = text;
    document.querySelector('#wallet').textContent = `Coins collected: ${this.totalCoins} · Maya money: $${this.money} (pretend) · ${text}`;
    document.querySelector('#vr-wallet').setAttribute('sign', 'text', `$${this.money} | ${text}`);
  },
  buildMaze() {
    this.maze = {active: false, size: 1.6, x: 8, z: -4, rows: [
      '.....#...',
      '####.###.',
      '...#...#.',
      '##.###.#.',
      '...#...#.',
      '.#.#.###.',
      '.#.#.#...',
      '.###.###.',
      '.........'
    ]};
    const m = this.maze;
    m.exit = {x: m.x + (m.rows[0].length-1) * m.size, z: m.z - 0 * m.size};
    m.exitGate = {x: m.exit.x, z: m.exit.z + m.size};
    const trail = [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [2, 5], [2, 6], [3, 6], [4, 6], [4, 5], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [8, 5], [8, 6], [8, 7], [8, 8], [7, 8], [6, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
    trail.filter((_,i)=>i%2===0).forEach(([r,c])=>make('a-circle', {position: `${m.x+c*m.size} .025 ${m.z-r*m.size}`, rotation: '-90 0 0', radius: .11, color: '#e5aa35', material: 'shader: flat'}, this.el));
    const width = m.rows[0].length * m.size;
    const depth = m.rows.length * m.size;
    const cx = m.x + (width - m.size)/2, cz = m.z - (depth-m.size)/2;
    make('a-box', {position: `${cx} -.18 ${cz}`, width: width+2, height: .3, depth: depth+2, color: '#ffe8b5'}, this.el);
    make('a-plane', {position: '12 4 -2.9', width: 8, height: 1, sign: 'text: COIN MAZE - Get out = 10 coins!'}, this.el);
    make('a-plane', {position: '8 .02 -4', rotation: '-90 0 0', width: 1.4, height: 1.4, color: '#94f5ca'}, this.el);
    make('a-plane', {position: '8 2.2 -4', width: 2.5, height: .31, sign: 'text: START - fly into green tile'}, this.el);
    // Merge adjacent wall cells to keep the larger maze light on Quest.
    for (let r = 0; r < m.rows.length; r++) for (let c = 0; c < m.rows[r].length;) {
      if (m.rows[r][c] !== '#') { c++; continue; }
      const first = c;
      while (m.rows[r][c] === '#') c++;
      make('a-box', {position: `${m.x+(first+c-1)*m.size/2} 1.6 ${m.z-r*m.size}`,
        width: (c-first)*m.size, height: 3.2, depth: m.size, color: '#c6a0ef'}, this.el);
    }
    // Tall perimeter walls with an entrance at column 0 and a real exit at column 20.
    for (const x of [m.x-m.size, m.x+width]) make('a-box', {position: `${x} 1.6 ${cz}`, width: m.size, height: 3.2, depth: depth+2*m.size, color: '#c6a0ef'}, this.el);
    make('a-box', {position: `${cx} 1.6 ${m.z-depth}`, width, height: 3.2, depth: m.size, color: '#c6a0ef'}, this.el);
    make('a-box', {position: `${cx} 1.6 ${m.z+m.size}`, width: width-2*m.size, height: 3.2, depth: m.size, color: '#c6a0ef'}, this.el);
    make('a-plane', {position: `${m.exit.x} .03 ${m.exit.z}`, rotation: '-90 0 0', width: 1.3, height: 1.3, color: '#ffd438'}, this.el);
    make('a-box', {position: `${m.exit.x} -.18 ${m.exitGate.z+.5}`, width: 3.2, height: .3, depth: 4, color: '#a5efc9'}, this.el);
    for (const side of [-1,1]) make('a-box', {position: `${m.exit.x+side*.74} 1.3 ${m.exitGate.z}`, width: .12, height: 2.6, depth: .2, color: '#5bdf99'}, this.el);
    make('a-box', {position: `${m.exit.x} 2.65 ${m.exitGate.z}`, width: 1.6, height: .2, depth: .2, color: '#5bdf99'}, this.el);
    make('a-plane', {position: `${m.exit.x} 3.1 ${m.exitGate.z}`, rotation: '0 180 0', width: 3, height: .375, sign: 'text: EXIT - Gold tile gives 10 coins!'}, this.el);
    make('a-plane', {position: '12 3 -1.8', width: 6, height: .75, sign: 'text: Follow the gold dots! X / R to leave.'}, this.el);
  },
  mazeAllows(x, z) {
    const m = this.maze;
    // Check the four edges of the player's small collision footprint.
    for (const dx of [-.18,.18]) for (const dz of [-.18,.18]) {
      const c = Math.floor((x + dx - m.x) / m.size + .5);
      const r = Math.floor((m.z - z - dz) / m.size + .5);
      const exitPassage = (r === -1 || r === -2) && c === m.rows[0].length-1;
      if (!exitPassage && m.rows[r]?.[c] !== '.') return false;
    }
    return true;
  },
  placeMazeViewer(x, y, z) {
    const rig = document.querySelector('#rig').object3D;
    this.el.camera.getWorldPosition(this.viewer);
    rig.position.add(new T.Vector3(x-this.viewer.x, y-this.viewer.y, z-this.viewer.z));
    rig.updateMatrixWorld(true);
    this.viewer.set(x,y,z);
  },
  updateMaze() {
    const m = this.maze;
    if (!m || !this.el.camera) return;
    this.el.camera.getWorldPosition(this.viewer);
    const v = this.viewer;
    // Catch every entrance, including flying in high or skipping the small start tile.
    const inside = v.x > m.x-m.size/2 && v.x < m.x+(m.rows[0].length-.5)*m.size &&
      v.z < m.z+m.size/2 && v.z > m.z-(m.rows.length-.5)*m.size;
    const entrance = Math.abs(v.x-m.x) < .75 && v.z > m.z-.8 && v.z < m.z+2.4;
    if (!m.active && (inside || entrance)) {
      m.active = true; m.rewarded = false;
      this.placeMazeViewer(m.x,1.6,m.z);
      m.last = new T.Vector3(m.x,1.6,m.z);
      this.notice('Maze started! Walking only. Find EXIT for 10 coins.');
    }
    if (!m.active) return;
    // Validate the entire move, including physical headset movement, against walls.
    // This also catches landing inside a wall or crossing one between frames.
    const last = m.last;
    const dx=v.x-last.x, dz=v.z-last.z;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
    let blocked=false;
    for(let i=1;i<=steps;i++) {
      if(!this.mazeAllows(last.x+dx*i/steps,last.z+dz*i/steps)) { blocked=true; break; }
    }
    if (blocked) this.placeMazeViewer(last.x,1.6,last.z);
    else this.placeMazeViewer(v.x,1.6,v.z);
    m.last.copy(this.viewer);
    // Award on the broad, visible gold finish pad, rather than a tiny hidden trigger.
    if (!m.rewarded && Math.abs(v.x-m.exit.x) < .62 && Math.abs(v.z-m.exit.z) < .62) {
      m.rewarded = true; this.money += 10; this.totalCoins += 10;
      this.notice('MAZE WON! +10 coins added to your wallet!');
    }
    // Stay in walking mode until through the doorway, so the reward cannot unlock a shortcut.
    if (m.rewarded && Math.abs(v.x-m.exitGate.x) < .62 && v.z > m.exitGate.z-.1) {
      m.active = false;
    }
  },
  buildShop() {
    make('a-box', {position: '-6 -.2 25', width: 8, height: .3, depth: 57, color: '#efe0db'}, this.el);
    make('a-plane', {position: '-6 3.4 -2', width: 5, height: .625, sign: 'text: UNICORN ACCESSORY SHOP'}, this.el);
    make('a-plane', {position: '-6 2.9 -2', width: 5, height: .625, sign: 'text: A on Quest / B on keyboard. Reset is free!'}, this.el);
    const items = [{id: 'crown', name: 'Golden crown', price: 5},
      {id: 'wings', name: 'Fairy wings', price: 10}, {id: 'bow', name: 'Pink bow', price: 3},
      {id: 'glasses', name: 'Cool sunglasses', price: 4}, {id: 'hat', name: 'Party hat', price: 6},
      {id: 'saddle', name: 'Rainbow saddle', price: 8}, {id: 'necklace', name: 'Pearl necklace', price: 7},
      {id: 'boots', name: 'Glitter boots', price: 9},
      {id: 'flowers', name: 'Flower crown', price: 12}, {id: 'cape', name: 'Superhero cape', price: 11},
      {id: 'headphones', name: 'Music headphones', price: 8}, {id: 'tailbow', name: 'Rainbow tail bow', price: 4},
      {id: 'potionPink', name: 'Love potion', price: 2}, {id: 'potionBlue', name: 'Cloud potion', price: 3},
      {id: 'potionGold', name: 'Sunshine potion', price: 4},
      ...EXTRA_ITEMS,
      {id: 'reset', name: 'Reset unicorn - FREE', price: 0},
      {id: 'round', name: 'Next fashion round - FREE', price: 0}];
    items.forEach((item, i) => {
      const x = -8 + (i % 3) * 2, z = -1 + Math.floor(i / 3) * 3;
      const stand = make('a-entity', {position: `${x} 0 ${z}`}, this.el);
      make('a-cylinder', {position: '0 .5 0', radius: .55, height: 1, color: '#d3b0f2'}, stand);
      if (item.id === 'reset' || item.id === 'round') make('a-sphere', {position: '0 1.3 0', radius: .28, color: item.id==='round' ? '#ffe47a' : '#95f0ce'}, stand);
      else this.addAccessory(stand, item.id, true);
      const label = make('a-plane', {position: '0 1.9 .1', width: 1.9, height: .2375,
        sign: `text: ${item.name} - $${item.price}`}, stand);
      this.shopItems.push({...item, stand, point: new T.Vector3(x, 1.6, z+1.1), label});
    });
    const petStage = make('a-entity', {position: '-6 0 -4', rotation: '0 90 0', 'soft-contact':''}, this.el);
    this.pet = document.querySelector('#unicorn-template').content.firstElementChild.cloneNode(true);
    petStage.appendChild(this.pet);
    make('a-plane', {position: '-6 2.5 -3.5', width: 3, height: .375, sign: 'text: Maya\'s unicorn - dress me up!'}, this.el);
  },
  addAccessory(unicorn, id, display = false, track = true) {
    const variant=EXTRA_ITEMS.find(item=>item.id===id);
    if(variant) {
      const group=this.addAccessory(unicorn,variant.base,display,track);
      const colors=PALETTES[variant.palette];
      group.querySelectorAll('[color]').forEach((part,i)=>part.setAttribute('color',colors[i%colors.length]));
      group.accessoryId=id;
      return group;
    }
    const offset = {crown: -.9, hat: -1, wings: -.2, bow: -.2, glasses: -.6, saddle: -.1, necklace: -.2, boots: .95,
      flowers: -.85, cape: -.1, headphones: -.7, tailbow: .2,
      potionPink: .2, potionBlue: .2, potionGold: .2};
    const fitted = ['crown','hat','flowers'].includes(id) ? '-.20 .08 0'
      : ['glasses','headphones'].includes(id) ? '-.03 .09 0'
      : id === 'boots' ? '.085 0 0' : id === 'tailbow' ? '0 .4 0' : '0 0 0';
    const group = make('a-entity', {position: display ? `0 ${offset[id]} 0` : fitted}, unicorn);
    if (!display && id === 'boots') group.setAttribute('scale', '1.11 1 1');
    group.accessoryId=id;
    if (!display && track) this.accessoryGroups.push(group);
    if (id === 'crown') {
      make('a-torus', {position: '-.65 2.27 0', rotation: '90 0 0', radius: .2, 'radius-tubular': .04, color: '#ffcf42'}, group);
      for (let i=0;i<3;i++) make('a-cone', {position: `${-.83+i*.17} 2.43 0`, 'radius-bottom': .075, height: .26, color: '#ffcf42'}, group);
    } else if (id === 'wings') {
      for (const side of [-1,1]) make('a-sphere', {position: `0 1.65 ${side*.55}`, scale: '.45 .65 .1', rotation: `${side*35} 0 0`, color: '#9cecff', 'segments-width': 12, 'segments-height': 8}, group);
    } else if (id === 'bow') {
      for (const side of [-1,1]) make('a-sphere', {position: `-.46 1.64 ${side*.24}`, scale: '.16 .16 .22', color: '#f2389d'}, group);
      make('a-sphere', {position: '-.46 1.64 0', radius: .13, color: '#b54bd5'}, group);
    } else if (id === 'glasses') {
      for (const side of [-1,1]) make('a-sphere', {position: `-.92 2.04 ${side*.245}`, scale: '.13 .1 .035', color: '#472c76', 'segments-width': 10, 'segments-height': 6}, group);
      make('a-box', {position: '-1.02 2.04 0', width: .04, height: .035, depth: .5, color: '#f346b0'}, group);
    } else if (id === 'hat') {
      make('a-cone', {position: '-.5 2.65 0', 'radius-bottom': .23, height: .65, color: '#74dfee'}, group);
      make('a-sphere', {position: '-.5 2.99 0', radius: .1, color: '#ff79c6'}, group);
    } else if (id === 'saddle') {
      ['#ff8bb7','#ffe888','#8cdbff'].forEach((color,i) => make('a-box', {position: `${-.18+i*.18} 1.57 0`, width: .19, height: .12, depth: .72, color}, group));
    } else if (id === 'necklace') {
      for (let i=0;i<10;i++) {
        const a = i*Math.PI/5;
        make('a-sphere', {position: `${-.52+Math.cos(a)*.26} 1.55 ${Math.sin(a)*.27}`, radius: .065, color: i%2 ? '#fff7c4' : '#d4faff', 'segments-width': 8, 'segments-height': 6}, group);
      }
    } else if (id === 'boots') {
      for (const x of [-.5,.5]) for (const z of [-.23,.23]) {
        make('a-cylinder', {position: `${x} .25 ${z}`, radius: .14, height: .3, color: '#e653cb', 'segments-radial': 10}, group);
        make('a-sphere', {position: `${x-.06} .16 ${z}`, scale: '.18 .12 .15', color: '#ffd45a', 'segments-width': 8, 'segments-height': 6}, group);
      }
    } else if (id === 'flowers') {
      make('a-torus', {position: '-.65 2.3 0', rotation: '90 0 0', radius: .25, 'radius-tubular': .035, color: '#77d9a1'}, group);
      for (let i=0;i<6;i++) {
        const a=i*Math.PI/3, x=-.65+Math.cos(a)*.25, z=Math.sin(a)*.25;
        make('a-sphere', {position: `${x} 2.33 ${z}`, scale: '.12 .065 .12', color: i%2 ? '#fd92cf' : '#c5a6ff', 'segments-width': 8, 'segments-height': 6}, group);
        make('a-sphere', {position: `${x} 2.39 ${z}`, radius: .045, color: '#ffe47a', 'segments-width': 6, 'segments-height': 4}, group);
      }
    } else if (id === 'cape') {
      make('a-box', {position: '.38 1.45 0', rotation: '0 0 -16', width: .95, height: .06, depth: .9, color: '#a840d1'}, group);
      for (const side of [-1,1]) make('a-box', {position: '.38 1.12 '+side*.46, width: .95, height: .65, depth: .035, color: '#dc67d4'}, group);
      make('a-sphere', {position: '-.16 1.52 .37', radius: .09, color: '#ffdc5e', 'segments-width': 8, 'segments-height': 6}, group);
    } else if (id === 'headphones') {
      make('a-torus', {position: '-.65 2.04 0', rotation: '0 90 0', radius: .32, 'radius-tubular': .045, color: '#8256db'}, group);
      for (const side of [-1,1]) make('a-sphere', {position: `-.65 2.04 ${side*.29}`, scale: '.15 .18 .085', color: '#5be0e9', 'segments-width': 10, 'segments-height': 8}, group);
    } else if (id === 'tailbow') {
      for (const side of [-1,1]) make('a-sphere', {position: `.95 1.05 ${side*.18}`, scale: '.18 .15 .22', color: side<0 ? '#ff86c9' : '#87def5', 'segments-width': 10, 'segments-height': 8}, group);
      make('a-sphere', {position: '.95 1.05 0', radius: .12, color: '#ffe47a'}, group);
    } else if (id.startsWith('potion')) {
      const index = ['potionPink','potionBlue','potionGold'].indexOf(id);
      const color = ['#ff69b6','#79dfff','#ffd154'][index];
      const bottle = make('a-entity', {position: `${-.15+index*.35} 1.12 .45`}, group);
      make('a-sphere', {radius: .16, color, 'segments-width': 10, 'segments-height': 8}, bottle);
      make('a-cylinder', {position: '0 .18 0', radius: .065, height: .13, color: '#f5f2ff', 'segments-radial': 8}, bottle);
      make('a-cylinder', {position: '0 .26 0', radius: .075, height: .06, color: '#b67a9f', 'segments-radial': 8}, bottle);
      for(let i=0;i<3;i++) make('a-sphere', {position: `${(i-1)*.15} ${.4+i*.1} 0`, radius: .035, color, 'segments-width': 6, 'segments-height': 4}, bottle);
    }
    return group;
  },
  resetUnicorn() {
    if (this.fashion?.phase === 'show') { this.notice('The show is on! Reset after the prizes.'); return; }
    for (const group of this.accessoryGroups) group.remove();
    this.accessoryGroups = [];
    this.equipped.clear();
    for (const item of this.shopItems) {
      if (item.id !== 'reset' && item.id !== 'round') item.label.setAttribute('sign', 'text',
        this.owned.has(item.id) ? `${item.name} - EQUIP FREE` : `${item.name} - $${item.price}`);
    }
    this.notice('Unicorn reset! Your purchases are kept.');
  },
  buyNearby() {
    if (!this.viewer || !this.shopItems) return;
    this.el.camera.getWorldPosition(this.viewer);
    if (this.interactNeighborhood()) return;
    const item = this.shopItems.filter(item => this.viewer.distanceToSquared(item.point) < 1.4**2)
      .sort((a,b) => this.viewer.distanceToSquared(a.point) - this.viewer.distanceToSquared(b.point))[0];
    if (!item) { this.notice('Visit the shop, your house upgrade stand, or a unicorn friend!'); return; }
    if (this.fashion?.phase === 'show') { this.notice('The show is on! Shop after the prizes.'); return; }
    if (item.id === 'round') { this.startFashionRound(); return; }
    if (item.id === 'reset') { this.resetUnicorn(); return; }
    if (this.equipped.has(item.id)) {
      this.accessoryGroups=this.accessoryGroups.filter(group=>{
        if(group.accessoryId!==item.id) return true;
        group.remove(); return false;
      });
      this.equipped.delete(item.id);
      item.label.setAttribute('sign','text',`${item.name} - EQUIP FREE`);
      this.notice(`${item.name} taken off. Re-equip free!`); return;
    }
    if (!this.owned.has(item.id)) {
      if (this.money < item.price) { this.notice(`Need $${item.price} for ${item.name}`); return; }
      this.money -= item.price; this.owned.add(item.id);
    }
    this.equipped.add(item.id);
    for (const unicorn of [this.pet, ...this.dancers.map(d => d.el)]) this.addAccessory(unicorn, item.id);
    item.label.setAttribute('sign', 'text', `${item.name} - EQUIPPED`);
    this.notice(`${item.name} equipped!`);
  },
  buildFashion() {
    this.fashion = {phase: 'results', round: 0, contestants: []};
    this.runwayBase=make('a-box', {position: '-14 -.15 -10', width: 11, height: .3, depth: 6, color: '#f6bee8'}, this.el);
    make('a-box', {position: '-14 .02 -8', width: 2, height: .07, depth: 7, color: '#be9aed'}, this.el);
    this.showTitle = make('a-plane', {position: '-14 4 -11', width: 9, height: 1.125,
      sign: 'text: MAYA\'S UNICORN FASHION SHOW'}, this.el);
    this.showBoard = make('a-plane', {position: '-14 3.1 -11', width: 9, height: 1.125,
      sign: 'text: 1st: 30 coins | 2nd: 20 coins | 3rd: 10 coins'}, this.el);
    this.themeTip=make('a-plane', {position: '-14 2.3 -11', width: 8, height: 1,
      sign: 'text: Cute details + matching colors + theme. Avoid clashing layers!'}, this.el);
    this.startFashionRound();
  },
  startFashionRound(now = Date.now()) {
    const f = this.fashion;
    if (f.phase !== 'results') { this.notice('This fashion round is already running!'); return; }
    if (now < f.intermissionEnds) { this.notice('Five-minute intermission: the next round starts automatically.'); return; }
    for(const contestant of f.contestants) contestant.stage.remove();
    f.contestants = []; f.phase = 'decorate'; f.round++; f.deadline = Math.max(now+1000, f.nextShowAt || now+1500000);
    f.lastText = ''; f.paid = false;
    f.intermissionEnds = null;
    if(!f.themeQueue?.length) {
      f.themeQueue=shuffled(THEMES);
      // Avoid an immediate repeat when starting another full cycle.
      if(f.themeQueue[0]===f.theme) [f.themeQueue[0],f.themeQueue[1]]=[f.themeQueue[1],f.themeQueue[0]];
    }
    f.theme=f.themeQueue.shift();
    const rule=THEME_RULES[f.theme];
    this.runwayBase.setAttribute('color',rule.color);
    this.themeTip.setAttribute('sign','text',rule.hint);
    this.showTitle.setAttribute('sign','text', `Theme: ${f.theme}`);
    this.showBoard.setAttribute('sign','text','1st: 30 coins | 2nd: 20 coins | 3rd: 10 coins');
    document.querySelector('#fashion-results').textContent = `${f.theme}: ${rule.hint}. Press A / B on a worn item to take it off.`;
    this.updateFashion(now);
  },
  showFashionTimer(text) {
    if (text === this.fashion.lastText) return;
    this.fashion.lastText = text;
    document.querySelector('#fashion-timer').textContent = text;
    document.querySelector('#vr-timer').setAttribute('sign','text',text);
  },
  beginFashionShow(now) {
    const f = this.fashion;
    if(f.phase !== 'decorate') return;
    f.phase = 'show'; f.showStarted = now;
    f.nextShowAt = now + 1500000;
    this.maze.active = false;
    // Move the viewer to the audience so the automatic show can be seen in VR.
    const facing = new T.Vector3(); this.el.camera.getWorldDirection(facing);
    document.querySelector('#rig').object3D.rotation.y += Math.atan2(facing.x,-facing.z);
    this.placeMazeViewer(-14,1.6,-4);
    this.showTitle.setAttribute('sign','text','The unicorn fashion show is starting!');
    const rivalLooks=[
      ['roseTiara','rosePearls','roseBoots'], ['lavenderTiara','lilacPearls','lilacBoots'],
      ['roseWings','flowers','potionPink'], ['lilacWings','lilacFlowers','lilacPotion'],
      ['peachBow','daisyCrown','peachSaddle','peachPotion'], ['bow','roseTail','potionPink'],
      ['lilacBow','lilacFlowers','lilacTail'], ['crown','necklace','potionGold'],
      ['wings','potionBlue'], ['roseTiara','roseCape','rosePearls'],
      ['mintFlowers','mintWings','mintPotion'], ['blueTiara','blueBow','bluePearls'],
      ['goldFlowers','goldWings','goldPotion'], ['mintTiara','blueWings','mintPearls']
    ];
    const looks=shuffled(rivalLooks);
    const outfits = [
      {name:'Maya', player:true, items:[...this.equipped]},
      ...RIVAL_NAMES.map((name,i)=>({name,items:looks[i%looks.length]}))
    ];
    f.duration = outfits.length * RUNWAY_TURN_MS;
    outfits.forEach((outfit,i) => {
      const x = -18+(i%2)*8;
      const stage = make('a-entity',{position:`${x} 0 -10`, 'soft-contact':''},this.el);
      stage.object3D.visible = false;
      const unicorn = document.querySelector('#unicorn-template').content.firstElementChild.cloneNode(true);
      unicorn.setAttribute('scale','.8 .8 .8'); stage.appendChild(unicorn);
      for(const id of outfit.items) this.addAccessory(unicorn,id,false,false);
      const judging=judgeOutfit(outfit.items,f.theme);
      make('a-plane',{position:'0 2.8 .4',width:3,height:.375,sign:`text: ${outfit.name} - ${judging.score}/100 style`},stage);
      f.contestants.push({...outfit,stage,unicorn,x,score:judging.score,judging});
    });
    this.notice('Fashion show! Look toward the pink runway.');
  },
  finishFashionShow(now = Date.now()) {
    const f = this.fashion;
    if(f.phase !== 'show' || f.paid) return;
    f.paid = true; f.phase = 'results';
    f.intermissionEnds = now + 300000;
    // Shuffle first: exact ties are a fair draw for every contestant.
    f.ranking = shuffled(f.contestants).sort((a,b)=>b.score-a.score);
    const prizes = [30,20,10];
    const place = f.ranking.findIndex(c=>c.player);
    f.prize = prizes[place] || 0; f.place = place+1;
    this.money += f.prize; this.totalCoins += f.prize;
    const results = f.ranking.slice(0,3).map((c,i)=>`${i+1}. ${c.name}: ${prizes[i]} coins (${c.score}/100)`).join(' | ');
    f.contestants.forEach(c=>c.stage.object3D.visible=false);
    f.ranking.slice(0,3).forEach((c,i)=>{
      c.stage.object3D.visible=true;
      c.stage.object3D.position.set(-18+i*4,0,-10);
      c.unicorn.object3D.rotation.y=0; c.unicorn.object3D.position.y=0;
    });
    this.showBoard.setAttribute('sign','text',results);
    this.showTitle.setAttribute('sign','text',`Maya placed ${f.place}! +${f.prize} coins!`);
    this.showFashionTimer('Intermission | 5:00');
    const j=f.ranking[place].judging;
    document.querySelector('#fashion-results').textContent = `${results}. Maya: ${f.place} of 25, +${f.prize} coins. Your look: cute ${j.cute}/20, colors ${j.coordination}/20, theme ${j.theme}/50, harmony ${j.balance}/10, clashes -${j.clashes||0}. Exact ties use a fair draw. Next round after the five-minute intermission.`;
    this.notice(`Fashion prize: +${f.prize} coins! Place ${f.place}!`);
  },
  updateFashion(now = Date.now()) {
    const f=this.fashion;
    if(!f) return;
    if(f.phase === 'decorate') {
      const seconds=Math.max(0,Math.ceil((f.deadline-now)/1000));
      this.showFashionTimer(`${f.theme} | ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`);
      if(now >= f.deadline) this.beginFashionShow(now);
    }
    if(f.phase === 'show') {
      const elapsed=Math.max(0,now-f.showStarted);
      const index=Math.min(f.contestants.length-1,Math.floor(elapsed/RUNWAY_TURN_MS));
      this.showFashionTimer(`${index+1}/${f.contestants.length}: ${f.contestants[index].name}!`);
      f.contestants.forEach((c,i)=>{
        const active=i===index;
        // Only the current walker and next two entrants are rendered on Quest.
        c.stage.object3D.visible=active || i===index+1 || i===index+2;
        c.stage.object3D.position.x=active ? -14 : i===index+1 ? -18 : -10;
        c.stage.object3D.position.z=-10+(active ? Math.sin((elapsed%RUNWAY_TURN_MS)/RUNWAY_TURN_MS*Math.PI)*2 : 0);
        c.unicorn.object3D.rotation.y=active ? Math.sin(elapsed/600)*.6 : 0;
        c.unicorn.object3D.position.y=active ? Math.abs(Math.sin(elapsed/180))*.13 : 0;
      });
      if(elapsed>=f.duration) this.finishFashionShow(now);
    }
    if (f.phase === 'results' && f.intermissionEnds) {
      const seconds = Math.max(0, Math.ceil((f.intermissionEnds - now) / 1000));
      this.showFashionTimer(`Intermission | ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2,'0')}`);
      if (now >= f.intermissionEnds) this.startFashionRound(now);
    }
  },
  tick(time) {
    const camera = this.el.camera;
    if (!camera || !this.viewer) return;
    this.updateFashion();
    this.updateMaze();
    camera.getWorldPosition(this.viewer);
    // Distant shop rows contribute no draw calls; buying remains available nearby.
    for(const item of this.shopItems) item.stand.object3D.visible=this.viewer.distanceToSquared(item.point)<14**2;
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
    world?.updateMaze();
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
    if (world?.maze?.active) {
      this.forward.y = 0; this.forward.normalize(); y = 0;
    }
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
    p.x = T.MathUtils.clamp(p.x, -20, 45);
    p.y = T.MathUtils.clamp(p.y, world?.maze?.active ? -2 : 0, 14);
    p.z = T.MathUtils.clamp(p.z, -45, 60);
    world?.updateMaze();
  },
  remove() {
    window.removeEventListener('keydown', this.keydown);
    window.removeEventListener('keyup', this.keyup);
    window.removeEventListener('blur', this.clear);
    this.el.sceneEl.removeEventListener('enter-vr', this.clear);
    this.el.sceneEl.removeEventListener('exit-vr', this.clear);
  }
});
