import * as THREE from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { createUpgradedBot } from './botRig.js';
import { mergeStatic } from './mergeStatic.js';
import { build as buildC3 } from './part-cluster3.js';
import { build as buildC2 } from './part-cluster2.js';
import { build as buildSW } from './part-sample-work.js';
import { build as buildC4 } from './part-cluster4.js';
import { buildLandscapeV2 } from './landscape-v2.js';
import { buildDeckTiles } from './deck-tiles.js';

const EMBED = location.search.includes('embed=1');
const MOBILE = Math.min(innerWidth, innerHeight) < 600;
const renderer = new THREE.WebGLRenderer({antialias:!MOBILE, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1, MOBILE?1:1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !location.search.includes("noshadow");
renderer.shadowMap.type = MOBILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9c78a');
const root = new THREE.Group(); scene.add(root);

const M = (c,o={}) => new THREE.MeshStandardMaterial({color:c, roughness:0.8, metalness:0, ...o});
function rb(w,h,d,m,x,y,z,parent=root,r=0.04){
  const g = new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2,h/2,d/2)), m);
  g.position.set(x,y,z); g.castShadow=true; g.receiveShadow=true; parent.add(g); return g;
}

// ---------- build approved clusters ----------
const [c3,c2,sw,c4] = await Promise.all([buildC3(),buildC2(),buildSW(),buildC4()]);

// Split cluster2 into the director row (with its corridor) and the tools/project row.
const c2top = new THREE.Group(), c2bot = new THREE.Group();
{
  const kids=[...c2.world.children];
  c2.world.updateMatrixWorld(true);
  for(const o of kids){
    const bb=new THREE.Box3().setFromObject(o);
    const span=bb.max.z-bb.min.z;
    if(span>12){ // foundation and floor slabs: split into two slabs
      const cut=1.05;
      for(const [grp,z0,z1] of [[c2top,bb.min.z,cut],[c2bot,cut,bb.max.z]]){
        const cl=o.clone();
        const d=z1-z0;
        cl.scale.z=o.scale.z*d/span;
        cl.position.z=(z0+z1)/2;
        grp.add(cl);
      }
      continue;
    }
    const cz=(bb.min.z+bb.max.z)/2;
    (cz<1.05?c2top:c2bot).add(o);
  }
}

// ---------- layout along z (plan v3 top to bottom) ----------
const Z = {};
Z.c3 = 0;                                   // cluster3 z -10.6 .. 9.4
Z.c2top = 19.0;                             // local -7.6 -> 11.4
Z.sw = 28.6;                                // local -4.1 -> 24.5
Z.c2bot = 35.05;                            // local 1.05 -> 36.1
Z.c4 = 58.2;                                // local -12.3 -> 38.7 ; south end 62.9
const parts = [
  {key:'c3', g:c3.world, z:Z.c3, data:c3},
  {key:'c2top', g:c2top, z:Z.c2top, data:c2},
  {key:'sw', g:sw.world, z:Z.sw, data:sw},
  {key:'c2bot', g:c2bot, z:Z.c2bot, data:c2},
  {key:'c4', g:c4.world, z:Z.c4, data:c4},
];
for(const p of parts){ p.g.position.z=p.z; root.add(p.g); }
root.updateMatrixWorld(true);

// ---------- garden ----------
const FY=0.26;
const grassTex = (()=>{ const c=document.createElement('canvas'); c.width=256;c.height=256; const g=c.getContext('2d');
  g.fillStyle='#9cbf7c'; g.fillRect(0,0,256,256); let seed=3; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
  for(let i=0;i<2500;i++){ g.fillStyle=rnd()>0.5?'rgba(120,160,90,0.35)':'rgba(180,210,140,0.3)'; g.fillRect(rnd()*256,rnd()*256,2,3);} 
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(60,60); return t;})();
const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400), new THREE.MeshStandardMaterial({map:grassTex,roughness:1}));
ground.rotation.x=-Math.PI/2; ground.position.set(0,-0.03,26); ground.receiveShadow=true; scene.add(ground);

const NORTH=-11.0, SOUTH=70.6, LEFT=-11.6, RIGHT=11.6;
const tileA=M('#f5ecd9'), tileB=M('#e8ddc5'), baseM=M('#cdbfa6'), pathM=M('#d8c8a9');
function slab(x0,x1,z0,z1,h=0.12,y=0.0){
  rb(x1-x0+0.3,h,z1-z0+0.3,baseM,(x0+x1)/2,y+h/2-0.02,(z0+z1)/2,root,.05);
}
function tiles(x0,x1,z0,z1,y){
  const nx=Math.max(1,Math.round((x1-x0)/0.9)), nz=Math.max(1,Math.round((z1-z0)/0.8));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const o=rb((x1-x0)/nx-0.03,0.02,(z1-z0)/nz-0.03,(i+j)%2?tileA:tileB,x0+(i+.5)*(x1-x0)/nx,y,z0+(j+.5)*(z1-z0)/nz,root,.004);
    o.castShadow=false;
  }
}
// left spine connecting all rows, plus horizontal corridors between rows
const spineX0=-11.3, spineX1=-9.6;
const gaps = [
  {z0:9.4, z1:11.4},    // cluster3 -> director row
  {z0:18.55, z1:24.5},  // director row -> work room
  {z0:33.1, z1:36.1},   // work room -> tools
  {z0:42.65, z1:38.7+0},// placeholder replaced below
];
// compute actual edges from placed parts
function edge(p, side){ const bb=new THREE.Box3().setFromObject(p.g); return side==='n'?bb.min.z:bb.max.z; }
const E = {};
for(const p of parts){ E[p.key]=[edge(p,'n'), edge(p,'s')]; }
// cluster2 top includes its corridor; its south edge is corridor south edge.
const joins = [
  [E.c3[1], E.c2top[0]],
  [E.c2top[1], E.sw[0]],
  [E.sw[1], E.c2bot[0]],
  [E.c2bot[1], E.c4[0]],
];
for(const [a,b] of joins){
  slab(LEFT,RIGHT,a-0.05,b+0.05,0.22,-0.02);
  tiles(LEFT+0.2,RIGHT-0.2,a,b,0.19);
}
// design proposal: one continuous paved campus deck filling every gap and notch between clusters
{
  const deckM=M('#d9cdb4',{roughness:.95}), curbM=M('#bfb096',{roughness:.9});
  const x0=-12.3,x1=12.1,z0=NORTH-0.3,z1=SOUTH+0.3;
  const deck=rb(x1-x0,0.16,z1-z0,deckM,(x0+x1)/2,0.0,(z0+z1)/2,root,.25); deck.receiveShadow=true; deck.castShadow=false;
  // subtle stone border band
  const band=rb(x1-x0+0.5,0.10,z1-z0+0.5,curbM,(x0+x1)/2,-0.04,(z0+z1)/2,root,.3); band.castShadow=false; band.receiveShadow=true;
}
// spine outside on the left, from cluster3 top to dormitory
slab(spineX0-0.4, spineX1, NORTH+1.5, SOUTH-0.5, 0.12, -0.02);
tiles(spineX0-0.2, spineX1-0.05, NORTH+1.7, SOUTH-0.7, 0.11);

// garden: hedges, trees, flower beds around the office
function gardenOpening(x,z){
 return (z<NORTH && (Math.abs(x+3.9)<2.1 || Math.abs(x-6.9)<1.6)) ||
        (z>SOUTH && (Math.abs(x+10)<1.6 || Math.abs(x-6)<1.5));
}
function tree(x,z,s=1){
  if(gardenOpening(x,z))return;
  const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(s); root.add(g);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,.9,8), M('#8a6240')); trunk.position.y=.45; trunk.castShadow=true; g.add(trunk);
  const cols=['#5f9a52','#6faa5c','#548c49'];
  [[0,1.35,0,.75],[.45,1.1,.1,.5],[-.4,1.15,-.1,.5],[.05,1.8,-.05,.5]].forEach(([a,b,c,r],i)=>{
    const sp=new THREE.Mesh(new THREE.SphereGeometry(r,10,8), M(cols[i%3])); sp.position.set(a,b,c); sp.castShadow=true; g.add(sp);
  });
}
function bush(x,z,s=1){
  if(gardenOpening(x,z))return;
  const sp=new THREE.Mesh(new THREE.SphereGeometry(.38*s,10,8), M('#6aa157')); sp.position.set(x,.25*s,z); sp.scale.y=.8; sp.castShadow=true; root.add(sp);
}
function flowers(x,z,w,d){
  rb(w,.14,d,M('#8a6240'),x,.05,z,root,.03);
  const cols=['#f2a0b5','#f6d36b','#f7f1e4','#c9a0e8'];
  let seed=Math.floor(Math.abs(x*13+z*7))+1; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
  const n=Math.floor(w*d*5);
  for(let i=0;i<n;i++){
    const f=new THREE.Mesh(new THREE.SphereGeometry(.07,6,5), M(cols[i%4]));
    f.position.set(x+(rnd()-.5)*(w-.15),.16,z+(rnd()-.5)*(d-.15)); root.add(f);
  }
}
for(let z=NORTH+2; z<SOUTH; z+=5.5){ tree(spineX0-2.2, z, .9+(Math.sin(z)*0.15)); }
for(let z=NORTH+1; z<SOUTH; z+=4.2){ tree(RIGHT+2.4, z+1.2, 1.0+(Math.cos(z)*0.12)); bush(RIGHT+1.3, z+3, 1); }
for(let x=LEFT-1; x<RIGHT+2; x+=3.6){ bush(x, NORTH-1.6, 1.1); if(((x*10)|0)%2===0) tree(x+1.5, NORTH-3.2, 1.1); }
for(let x=LEFT-1; x<RIGHT+2; x+=3.2){ bush(x, SOUTH+1.6, 1.0); }
tree(RIGHT+3.5, SOUTH+2.5, 1.2); tree(spineX0-3.5, SOUTH+2.2, 1.1);
flowers(RIGHT+1.6, 20, 1.0, 3.2); flowers(RIGHT+1.6, 45, 1.0, 3.2);
flowers(spineX0-1.2, 31, .8, 3.0);

// ---------- landscape proposal (instanced) ----------
{
  let seed=77; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
  const dummy=new THREE.Object3D();
  function inst(geo, mat, items, shadow=true){
    const m=new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((it,i)=>{ dummy.position.set(it.x,it.y,it.z); dummy.rotation.set(0,it.ry||0,0); dummy.scale.set(it.sx??it.s??1, it.sy??it.s??1, it.sz??it.s??1); dummy.updateMatrix(); m.setMatrixAt(i,dummy.matrix); if(it.c) m.setColorAt(i,new THREE.Color(it.c)); });
    m.castShadow=shadow; m.receiveShadow=true; root.add(m); return m;
  }
  // keep clear of the campus deck
  const DX0=-12.9, DX1=12.7, DZ0=NORTH-0.9, DZ1=SOUTH+0.9;
  const clear=(x,z,pad=0)=> !(x>DX0-pad && x<DX1+pad && z>DZ0-pad && z<DZ1+pad);

  // stone garden paths: ring path around campus + side branches
  const stoneM=M('#cfc3ad',{roughness:1});
  const stones=[];
  function pathLine(x0,z0,x1,z1,w){
    const len=Math.hypot(x1-x0,z1-z0), n=Math.floor(len/0.55);
    for(let i=0;i<=n;i++){ const t=i/Math.max(1,n); const cx=x0+(x1-x0)*t, cz=z0+(z1-z0)*t; const nx=-(z1-z0)/len, nz=(x1-x0)/len;
      for(let k=-1;k<=1;k++){ const x=cx+nx*k*w/3+(rnd()-.5)*.12, z=cz+nz*k*w/3+(rnd()-.5)*.12; if(clear(x,z,-0.2)) stones.push({x,y:0.0,z,sx:.42+rnd()*.12,sy:.06,sz:.36+rnd()*.1,ry:rnd()*3,c:rnd()>.5?'#d6cbb6':'#c6b9a2'}); } }
  }
  const P0=DX0-2.2, P1=DX1+2.2, Q0=DZ0-2.2, Q1=DZ1+2.2;
  pathLine(P0,Q0,P1,Q0,1.3); pathLine(P0,Q1,P1,Q1,1.3); pathLine(P0,Q0,P0,Q1,1.3); pathLine(P1,Q0,P1,Q1,1.3);
  pathLine(P1,18,P1+9,18,1.1); pathLine(P0,40,P0-8,40,1.1);
  inst(new THREE.CylinderGeometry(.5,.5,.1,7), stoneM, stones, false);

  // hedges along the outer edge of the deck border, broken at entrances
  const hedges=[];
  for(let z=DZ0+1; z<DZ1-1; z+=1.15){ hedges.push({x:DX1+0.75,y:.32,z,sx:.55,sy:.62,sz:1.1,c:rnd()>.5?'#5d9449':'#679f50'}); if(Math.abs(z-18)>2.2) hedges.push({x:DX0-0.75,y:.32,z,sx:.55,sy:.62,sz:1.1,c:rnd()>.5?'#5d9449':'#679f50'}); }
  for(let x=DX0+1; x<DX1-1; x+=1.15){ hedges.push({x,y:.32,z:DZ0-0.75,sx:1.1,sy:.62,sz:.55}); hedges.push({x,y:.32,z:DZ1+0.75,sx:1.1,sy:.62,sz:.55}); }
  const entranceClear = p => {
    if(p.z<NORTH && (Math.abs(p.x+3.9)<1.9 || Math.abs(p.x-6.9)<1.4)) return false;
    if(p.z>SOUTH && (Math.abs(p.x+10)<1.5 || Math.abs(p.x-6)<1.4)) return false;
    if(p.x<-13.8 && p.x>-14.9 && (Math.abs(p.z-6)<1.2 || Math.abs(p.z-25)<1.2 || Math.abs(p.z-40)<1.2 || Math.abs(p.z-60)<1.2)) return false;
    return true;
  };
  inst(new THREE.SphereGeometry(.5,8,6), M('#629a4c',{roughness:.95}), hedges.filter(entranceClear));

  // pond with fountain on the right side
  {
    const px=DX1+7.5, pz=18;
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(4.3,4.5,.35,36), M('#cfc3ad',{roughness:.9})); rim.position.set(px,.12,pz); rim.receiveShadow=true; root.add(rim);
    const water=new THREE.Mesh(new THREE.CylinderGeometry(3.9,3.9,.08,36), new THREE.MeshStandardMaterial({color:'#6fb7d6',roughness:.15,metalness:.25,transparent:true,opacity:.88})); water.position.set(px,.27,pz); root.add(water);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.1,.35,18), M('#d8cfbf')); base.position.set(px,.45,pz); root.add(base);
    const col=new THREE.Mesh(new THREE.CylinderGeometry(.22,.3,1.1,12), M('#d8cfbf')); col.position.set(px,1.1,pz); root.add(col);
    const bowl=new THREE.Mesh(new THREE.CylinderGeometry(1.0,.45,.28,18), M('#e2d9c9')); bowl.position.set(px,1.75,pz); root.add(bowl);
    const jet=new THREE.Mesh(new THREE.ConeGeometry(.28,1.1,10), new THREE.MeshStandardMaterial({color:'#bfe6f5',transparent:true,opacity:.7,roughness:.1})); jet.position.set(px,2.4,pz); root.add(jet);
    for(let i=0;i<7;i++){ const a=i/7*Math.PI*2; const lily=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.03,10), M(i%3?'#5c9a55':'#f0a8c0')); lily.position.set(px+Math.cos(a)*2.4,.32,pz+Math.sin(a)*2.4); root.add(lily); }
  }
  // benches and lamps along the ring path
  const woodM=M('#a87548',{roughness:.7}), ironM=M('#3d4654',{roughness:.5,metalness:.3});
  function bench(x,z,ry){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; root.add(g);
    rb(1.6,.1,.5,woodM,0,.45,0,g,.03); rb(1.6,.45,.08,woodM,0,.75,-.22,g,.03);
    for(const sx of [-.65,.65]) rb(.08,.42,.42,ironM,sx,.22,0,g,.02); }
  bench(P1+1.4,6,Math.PI/2); bench(P1+1.4,30,Math.PI/2); bench(P1+1.4,44,Math.PI/2); bench(P1+1.4,58,Math.PI/2);
  bench(DX1+7.5-5.2,18,Math.PI/2); bench(DX1+7.5+5.2,18,-Math.PI/2);
  bench(P0-1.4,24,-Math.PI/2); bench(P0-1.4,50,-Math.PI/2); bench(-4,DZ0-3.4,0); bench(5,DZ1+3.4,Math.PI);
  const posts=[], heads=[], glows=[];
  for(let z=Q0+3; z<Q1; z+=9){ posts.push([P1+0.9,z]); posts.push([P0-0.9,z]); }
  for(let x=P0+4; x<P1; x+=8){ posts.push([x,Q0-0.9]); posts.push([x,Q1+0.9]); }
  for(let i=posts.length-1;i>=0;i--){
    const [x,z]=posts[i];
    if((z<NORTH&&(Math.abs(x+3.9)<2||Math.abs(x-6.9)<1.5))||(z>SOUTH&&(Math.abs(x+10)<1.5||Math.abs(x-6)<1.5))){
      posts.splice(i,1);
    }
  }
  heads.length=0;
  heads.push(...posts.map(([x,z])=>({x,y:2.5,z})));
  inst(new THREE.CylinderGeometry(.06,.08,2.4,8), ironM, posts.map(([x,z])=>({x,y:1.2,z})));
  inst(new THREE.SphereGeometry(.22,10,8), new THREE.MeshStandardMaterial({color:'#fff1c9',emissive:'#ffd98a',emissiveIntensity:.9}), posts.map(([x,z])=>({x,y:2.5,z})), false);

  // softer sky gradient
  const sc=document.createElement('canvas'); sc.width=4; sc.height=256; const sg=sc.getContext('2d');
  const grd=sg.createLinearGradient(0,0,0,256); grd.addColorStop(0,'#bcd9ee'); grd.addColorStop(.55,'#dcecd8'); grd.addColorStop(1,'#b7d39a'); sg.fillStyle=grd; sg.fillRect(0,0,4,256);
  const sky=new THREE.CanvasTexture(sc); sky.colorSpace=THREE.SRGBColorSpace; scene.background=sky;
}
// ---------- elevator sign off the vault door ----------
{
  const sg=c4.SIGNS.find(s=>s.text==='Thang máy');
  if(sg){ sg.g.position.set(10.95, 0, -2.0); sg.g.rotation.y=-Math.PI/2; }
}

// ---------- collect bots, signs ----------
root.updateMatrixWorld(true);
const CARDS=[];
function addCard(b, name, platform, sleep){
  CARDS.push({b, name, platform:platform||'Grok', sleep:!!sleep});
}
for(const p of [c3,c2,sw,c4]){
  for(const it of p.BOTS) addCard(it.b, it.name, it.platform, false);
  for(const it of (p.SLEEPERS||[])) addCard(it.b, it.name, it.platform, true);
}
const SIGNS=[...c3.SIGNS,...c2.SIGNS,...sw.SIGNS,...c4.SIGNS];

// seated pose for seated bots (same as approved scenes)
for(const p of [c3,c2,sw,c4]) for(const b of p.queue) b.update(1.2,'typing');
root.updateMatrixWorld(true);
function seat(it, ch){
  const b=it.b;
  b.spine.rotation.set(0,0,0); b.neck.rotation.set(.12,0,0); b.hips.rotation.set(0,0,0);
  root.updateMatrixWorld(true);
  const s=new THREE.Box3().setFromObject(ch.userData.seat,true);
  const t=new THREE.Box3().setFromObject(b.spine.children[0],true);
  b.root.position.y+=s.max.y+.012-t.min.y;
}
for(const p of [c3,c2]) for(const it of p.BOTS) if(it.ch) seat(it,it.ch);
{
  // sample-work chairs: find chair groups by position near each bot
  const chairs=[];
  sw.world.traverse(o=>{ if(o.userData && o.userData.seat) chairs.push(o); });
  for(const it of sw.BOTS){
    const wp=new THREE.Vector3(); it.b.root.parent.getWorldPosition(wp);
    let best=null,bd=1e9;
    for(const c of chairs){ const cp=new THREE.Vector3(); c.getWorldPosition(cp); const d=cp.distanceTo(wp); if(d<bd){bd=d;best=c;} }
    if(best) seat(it,best);
  }
}
for(const it of c4.BOTS) if(it.ch) seat(it,it.ch);
for(const item of (c4.SLEEPERS||[])){
  const b=item.b; b.update(1.2,'sleep'); root.updateMatrixWorld(true);
  const head=new THREE.Vector3(); b.head.getWorldPosition(head);
  const whole=new THREE.Box3().setFromObject(b.root,true);
  const bedW=new THREE.Vector3(); item.bed.getWorldPosition(bedW);
  item.g.position.x+=bedW.x-head.x;
  item.g.position.z+=(bedW.z-.72)-head.z;
  item.g.position.y+=(bedW.y+.535)-whole.min.y;
  root.updateMatrixWorld(true);
  const blanket=new THREE.Mesh(new THREE.BoxGeometry(1.32,.12,1.05), M('#a7b6cf',{roughness:1}));
  blanket.position.set(0,.67,.52); blanket.castShadow=true; item.bed.add(blanket);
}

// ---------- lights ----------
scene.add(new THREE.HemisphereLight('#fff4e0','#9a8a6a',.75));
const sun=new THREE.DirectionalLight('#ffe6c2',2.6);
sun.position.set(-9,30,36); sun.target.position.set(0,0,26); scene.add(sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(MOBILE?1024:2048, MOBILE?1024:2048);
sun.shadow.radius=5; sun.shadow.bias=-.0003; sun.shadow.normalBias=.02;
Object.assign(sun.shadow.camera,{left:-30,right:30,top:48,bottom:-48,near:1,far:120});
scene.add(sun);

window.__debug={THREE,scene,root,parts}; // ---------- richer landscape and tiled deck ----------
{
 const sx0=spineX0-.2,sx1=spineX1-.05,sz0=NORTH+1.7,sz1=SOUTH-.7;
 const nx=Math.max(1,Math.round((sx1-sx0)/.9)),nz=Math.max(1,Math.round((sz1-sz0)/.8));
 const deckResult=buildDeckTiles(THREE,{scene,root,parts,tileA,tileB,baseMaterial:baseM,spine:{
   ox:sx0,oz:sz0,tw:(sx1-sx0)/nx,td:(sz1-sz0)/nz,
   bounds:[sx0,sx1,sz0,sz1],
   corridors:joins.map(([a,b])=>[LEFT+.2,RIGHT-.2,a,b])
 }});
 const landscapeResult=buildLandscapeV2(THREE,{scene,ground});
 window.__landscape={deck:deckResult.count,tw:deckResult.tw,td:deckResult.td,trees:landscapeResult.trees,drawCalls:landscapeResult.drawCalls};
}

// ---------- merge static geometry ----------
root.updateMatrixWorld(true);
const dynamic=new Set();
for(const p of [c3,c2,sw,c4]){ for(const b of p.queue) dynamic.add(b.root); for(const s of (p.SLEEPERS||[])) dynamic.add(s.b.root); }
function isDynamic(o){ let n=o; while(n){ if(dynamic.has(n)) return true; n=n.parent; } return false; }
const doorLeaves=[]; // filled later
const buckets=new Map();
const toRemove=[];
root.traverse(o=>{
  if(!o.isMesh || Array.isArray(o.material) || o.material.transparent) return;
  if(isDynamic(o)) return;
  if(o.userData.noMerge) return;
  const m=o.material;
  const key=[m.uuid, o.castShadow?1:0, o.receiveShadow?1:0].join('|');
  if(!buckets.has(key)) buckets.set(key,{mat:m,cast:o.castShadow,recv:o.receiveShadow,geos:[]});
  const g=o.geometry.clone();
  g.applyMatrix4(o.matrixWorld);
  if(!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  buckets.get(key).geos.push(g.index?g.toNonIndexed():g);
  toRemove.push(o);
});
// doors must stay movable: exclude door leaf meshes. Identify door groups by ancestry names later; for now skip merging meshes under door groups.
function mergeGeos(list){
  let count=0; for(const g of list) count+=g.attributes.position.count;
  const pos=new Float32Array(count*3), nor=new Float32Array(count*3), uv=new Float32Array(count*2);
  let off=0;
  for(const g of list){
    pos.set(g.attributes.position.array, off*3);
    nor.set(g.attributes.normal.array, off*3);
    uv.set(g.attributes.uv.array, off*2);
    off+=g.attributes.position.count;
  }
  const out=new THREE.BufferGeometry();
  out.setAttribute('position',new THREE.BufferAttribute(pos,3));
  out.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  out.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  return out;
}

// ---------- merge static geometry (reusable) ----------
const dynRoots=[];
for(const p of [c3,c2,sw,c4]){ for(const b of p.queue) dynRoots.push(b.root); for(const s of (p.SLEEPERS||[])) dynRoots.push(s.b.root); }
const MERGE = !location.search.includes('nomerge');
const mergeStats = MERGE ? mergeStatic(root, dynRoots) : null;

// ---------- camera ----------
const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,500);
const controls=new OrbitControls(camera, renderer.domElement);
controls.enableDamping=true; controls.dampingFactor=.08;
controls.screenSpacePanning=false;
controls.maxPolarAngle=Math.PI/2.25; controls.minPolarAngle=0.15;
controls.touches={ONE:THREE.TOUCH.ROTATE, TWO:THREE.TOUCH.DOLLY_PAN};
controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE, MIDDLE:THREE.MOUSE.DOLLY, RIGHT:THREE.MOUSE.PAN};

const PORTRAIT=innerHeight>innerWidth;
const AZ=Math.atan2(.62,.78)+(PORTRAIT?(new URLSearchParams(location.search).has("az")?+new URLSearchParams(location.search).get("az"):-0.75):0), EL=Math.atan2(.95,1);
const presets={
  all:{label:'Toàn cảnh', box:[LEFT-4,NORTH-4,RIGHT+4,SOUTH+3]},
  c3:{label:'Cụm cổng, bảo mật, HR, dữ liệu', box:[LEFT-1,E.c3[0]-1,RIGHT+1,E.c3[1]+1]},
  c2top:{label:'Giám đốc, Viết prompt, QA', box:[LEFT-1,E.c2top[0]-1,RIGHT+1,E.c2top[1]+.5]},
  sw:{label:'Phòng làm việc Grok Bot', box:[LEFT-1,E.sw[0]-1,RIGHT+1,E.sw[1]+1]},
  c2bot:{label:'Phòng công cụ, Bàn dự án chung', box:[LEFT-1,E.c2bot[0]-.5,RIGHT+1,E.c2bot[1]+1]},
  c4:{label:'Tài chính, Họp, Kho khóa, Lounge', box:[LEFT-1,E.c4[0]-1,RIGHT+1,E.c4[0]+14]},
  dorm:{label:'Ký túc xá', box:[LEFT-1,E.c4[0]+13,RIGHT+1,E.c4[1]+1]},
};
let viewH=40;
function applyFrustum(){
  const a=innerWidth/innerHeight;
  camera.left=-viewH*a/2; camera.right=viewH*a/2; camera.top=viewH/2; camera.bottom=-viewH/2;
  camera.updateProjectionMatrix();
}
let tween=null, onPreset=null;
function goPreset(key, instant=false){
  const p=presets[key];
  const [x0,z0,x1,z1]=p.box;
  const target=new THREE.Vector3((x0+x1)/2,0,(z0+z1)/2);
  const dir=new THREE.Vector3(Math.sin(AZ)*Math.cos(EL), Math.sin(EL), Math.cos(AZ)*Math.cos(EL));
  // fit box
  const a=innerWidth/innerHeight;
  const tmp=new THREE.OrthographicCamera(-1,1,1,-1,.1,500);
  tmp.position.copy(target).addScaledVector(dir,120); tmp.lookAt(target); tmp.updateMatrixWorld(true);
  let minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
  for(const x of [x0,x1])for(const z of [z0,z1])for(const y of [0,3.2]){
    const v=new THREE.Vector3(x,y,z).applyMatrix4(tmp.matrixWorldInverse);
    minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);
  }
  let h=Math.max(maxY-minY,(maxX-minX)/a)*1.06;
  const pos=target.clone().addScaledVector(dir,120);
  if(instant){ camera.position.copy(pos); controls.target.copy(target); viewH=h; applyFrustum(); }
  else tween={t:0, p0:camera.position.clone(), p1:pos, t0:controls.target.clone(), t1:target, h0:viewH, h1:h};
  document.getElementById('camLabel').textContent = key==='all'?'Toàn cảnh':p.label;
  for(const b of menu.querySelectorAll('button')) b.classList.toggle('sel', b.dataset.k===key);
  if(onPreset) onPreset(key);
}
const menu=document.getElementById('menu');
for(const [k,p] of Object.entries(presets)){
  const b=document.createElement('button'); b.textContent=k==='all'?'Toàn cảnh':p.label; b.dataset.k=k;
  b.onclick=()=>{ goPreset(k); menu.classList.remove('open'); };
  menu.appendChild(b);
}
document.getElementById('camBtn').onclick=()=>menu.classList.toggle('open');
renderer.domElement.addEventListener('pointerdown',()=>menu.classList.remove('open'));
controls.addEventListener('change',()=>{});
// zoom = change viewH via wheel/pinch. OrbitControls dolly changes camera zoom for ortho.
controls.addEventListener('change', syncZoom);
function syncZoom(){
  if(camera.zoom!==1){ viewH=viewH/camera.zoom; camera.zoom=1; applyFrustum(); }
}
controls.minZoom=0.2; controls.maxZoom=8;

goPreset('all', true);

// ---------- cards ----------
const host=document.getElementById('simcards');
for(const c of CARDS){
  const g=document.createElement('div');
  g.style.cssText='position:absolute;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);transform-origin:50% 100%;';
  const el=document.createElement('div'); el.className='simcard'+(c.sleep?' sleep':''); el.style.position='relative';
  const pill=c.name==='tira bot tele'?'':'<span class="pill" style="background:'+(c.platform==='OR'?'#7C3AED':'#0F172A')+'">'+c.platform+'</span>';
  el.innerHTML='<div class="r1"><span class="dot"></span><b>'+(c.name==='tira bot tele'?'👑 ':'')+c.name+'</b>'+pill+'</div><span class="st">'+(c.sleep?'Đang ngủ':'Đang làm việc')+'</span>';
  g.appendChild(el);
  const dot=document.createElement('div'); dot.className='cdot'+(c.sleep?' sleep':''); dot.style.display='none';
  host.appendChild(g); host.appendChild(dot);
  c.el=g; c.dot=dot;
  // Chế độ nhúng: không hiện bot mẫu trước khi scene-bridge nạp xong.
  if(EMBED){ c.hidden=true; g.style.display='none'; }
}
function updateCards(){
  const pxPerUnit=innerHeight/viewH;
  const collapse = pxPerUnit < 27;
  const scale = Math.max(.55, Math.min(1.15, pxPerUnit/42));
  for(const c of CARDS){
    if(c.hidden){ c.el.style.display='none'; c.dot.style.display='none'; continue; }
    const hc=new THREE.Vector3(); c.b.head.getWorldPosition(hc);
    const hb=new THREE.Box3().setFromObject(c.b.head,true);
    const top=new THREE.Vector3(hc.x,hb.max.y+(c.sleep?.15:.02),hc.z).project(camera);
    const sx=(top.x+1)/2*innerWidth, sy=(1-top.y)/2*innerHeight;
    const vis = top.z<1 && sx>-50 && sx<innerWidth+50 && sy>-50 && sy<innerHeight+50;
    if(collapse){
      c.el.style.display='none';
      c.dot.style.display=vis?'block':'none';
      c.dot.style.left=sx+'px'; c.dot.style.top=(sy-4)+'px';
    }else{
      c.dot.style.display='none';
      c.el.style.display=vis?'flex':'none';
      c.el.style.left=sx+'px'; c.el.style.top=(sy-4)+'px';
      c.el.style.transform='translate(-50%,-100%) scale('+scale.toFixed(3)+')';
    }
  }
}

// ---------- loop ----------
let paused=false;
document.getElementById('stop').onclick=e=>{ paused=!paused; e.currentTarget.classList.toggle('off',paused); };
const clock=new THREE.Clock();
let simT=0;
function frame(){
  requestAnimationFrame(frame);
  const dt=Math.min(clock.getDelta(),.05);
  if(!paused) simT+=dt;
  if(tween){
    tween.t=Math.min(1,tween.t+dt*1.6);
    const k=tween.t<.5?2*tween.t*tween.t:1-Math.pow(-2*tween.t+2,2)/2;
    camera.position.lerpVectors(tween.p0,tween.p1,k);
    controls.target.lerpVectors(tween.t0,tween.t1,k);
    viewH=tween.h0+(tween.h1-tween.h0)*k; applyFrustum();
    if(tween.t>=1) tween=null;
  }
  controls.update();
  for(const p of [c3,c2,sw,c4]) for(const b of p.queue) b.update(simT,'typing');
  renderer.render(scene,camera);
  updateCards();
}
addEventListener('resize',()=>{ renderer.setSize(innerWidth,innerHeight); applyFrustum(); });
document.getElementById('loading').remove();
frame();
window.__full={camState:()=>({px:+camera.position.x.toFixed(2),py:+camera.position.y.toFixed(2),pz:+camera.position.z.toFixed(2),tx:+controls.target.x.toFixed(2),ty:+controls.target.y.toFixed(2),tz:+controls.target.z.toFixed(2),viewH:+viewH.toFixed(2)}),scene,mergeStats,renderer,E, SIGNS:SIGNS.map(s=>({text:s.text,r:+s.g.rotation.y.toFixed(3)})), cards:CARDS.length, merged:buckets.size, removed:toRemove.length};
if(location.search.includes('embed=1')) import('./scene-bridge.js').then(m=>m.initSceneBridge({THREE,camera,renderer,CARDS,presets,menu,goPreset,setOnPreset:fn=>{onPreset=fn;},stopBtn:document.getElementById('stop')}));
window.__done=true;
