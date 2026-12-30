import * as THREE from './vendor/three.module.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { createUpgradedBot } from './botRig.js';
export async function build(){

const q = new URLSearchParams(location.search);
const MODE = q.get('mode') || 'mobile';



const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9c78a');
const world = new THREE.Group(); scene.add(world);

const M = (c,o={}) => new THREE.MeshStandardMaterial({color:c, roughness:0.75, metalness:0, ...o});
function rb(w,h,d,m,x,y,z,parent=world,r=0.04){
  const g = new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2,h/2,d/2)), m);
  g.position.set(x,y,z); g.castShadow=true; g.receiveShadow=true; parent.add(g); return g;
}
function cyl(rt,rb_,h,m,x,y,z,parent=world,seg=20){
  const g = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb_,h,seg), m);
  g.position.set(x,y,z); g.castShadow=true; g.receiveShadow=true; parent.add(g); return g;
}

// ---------- wood floor texture ----------
function woodTex(){
  const c = document.createElement('canvas'); c.width=1024; c.height=1024;
  const g = c.getContext('2d');
  const plankH = 64, plankW = 256;
  let seed = 7; const rnd = ()=>{ seed = (seed*16807)%2147483647; return seed/2147483647; };
  for (let row=0; row<1024/plankH; row++){
    const off = (row%2)*plankW/2 + ((row*37)%3)*30;
    for (let x=-plankW; x<1024+plankW; x+=plankW){
      const base = 196 + rnd()*22;
      g.fillStyle = 'rgb('+(base+22)+','+(base-18)+','+(base-78)+')';
      g.fillRect(x+off, row*plankH, plankW, plankH);
      // grain
      for (let k=0;k<7;k++){
        g.strokeStyle = 'rgba(120,78,40,'+(0.06+rnd()*0.08)+')'; g.lineWidth = 1+rnd();
        g.beginPath(); const yy = row*plankH + 6 + k*8 + rnd()*3;
        g.moveTo(x+off, yy); g.bezierCurveTo(x+off+80, yy+rnd()*4-2, x+off+170, yy+rnd()*4-2, x+off+plankW, yy);
        g.stroke();
      }
      g.fillStyle='rgba(90,55,25,0.35)'; g.fillRect(x+off, row*plankH, 2, plankH);
    }
    g.fillStyle='rgba(90,55,25,0.3)'; g.fillRect(0, row*plankH, 1024, 1.5);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function grassTex(){
  const c = document.createElement('canvas'); c.width=256; c.height=256;
  const g = c.getContext('2d'); g.fillStyle='#9cbf7c'; g.fillRect(0,0,256,256);
  let seed=3; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
  for (let i=0;i<2500;i++){ g.fillStyle = rnd()>0.5 ? 'rgba(120,160,90,0.35)' : 'rgba(180,210,140,0.3)'; g.fillRect(rnd()*256, rnd()*256, 2, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(45,45);
  return t;
}

// ---------- room ----------

// ---------- cluster 2: plan v3 relative arrangement ----------
await document.fonts.load('700 110px "Be Vietnam Pro"');
const RW=18; let RD=18; const  WH=2.3, WT=.18, FY=.26;
const foundation=rb(RW+.8,.3,RD+.8,M('#cdbfa6'),0,.05,0,world,.06);
const floorT=woodTex();floorT.repeat.set(RW/6,RD/6);
const floor=new THREE.Mesh(new THREE.BoxGeometry(RW,.12,RD),new THREE.MeshStandardMaterial({map:floorT,roughness:.55}));
floor.position.y=.2;floor.receiveShadow=true;world.add(floor);
const wallM=M('#f1e6d2',{roughness:.9}),wallTopM=M('#fbf5e8'),trimM=M('#b58a5c',{roughness:.6});

function wallX(x0,x1,z,h,color='#f1e6d2'){
 if(x1-x0<.01)return;
 rb(x1-x0,h,WT,M(color,{roughness:.9}),(x0+x1)/2,FY+h/2,z,world,.025);
 rb(x1-x0+.03,.065,WT+.04,wallTopM,(x0+x1)/2,FY+h+.02,z,world,.015);
}
function wallZ(z0,z1,x,h,color='#f1e6d2'){
 if(z1-z0<.01)return;
 rb(WT,h,z1-z0,M(color,{roughness:.9}),x,FY+h/2,(z0+z1)/2,world,.025);
 rb(WT+.04,.065,z1-z0+.03,wallTopM,x,FY+h+.02,(z0+z1)/2,world,.015);
}
const wood = M('#c8955e', {roughness:0.55});
const woodDk = M('#9a6a3e', {roughness:0.6});
const deskTop = M('#e2b57e', {roughness:0.5});
const dark = M('#232a31', {roughness:0.4});
function screenTex(kind, accent){
  const c = document.createElement('canvas'); c.width=256; c.height=160; const g=c.getContext('2d');
  g.fillStyle = kind==='chart' ? '#f7f4ee' : '#14202b'; g.fillRect(0,0,256,160);
  if (kind==='code'){
    const cols=['#7fd1ff','#ffd27f','#9be39b','#d7d7d7','#f29bd0'];
    for (let i=0;i<9;i++){ let x=14+(i%3)*8; const y=16+i*15; for (let k=0;k<3;k++){ const w=20+((i*7+k*13)%50); g.fillStyle=cols[(i+k)%5]; g.fillRect(x,y,w,6); x+=w+8; } }
  } else if (kind==='chart'){
    g.fillStyle=accent; g.fillRect(0,0,256,22);
    const hs=[40,70,55,90,75,110]; hs.forEach((h,i)=>{ g.fillStyle = i%2? accent : '#e0a458'; g.fillRect(20+i*30, 145-h, 20, h); });
    g.strokeStyle='#3b6ea5'; g.lineWidth=4; g.beginPath(); [120,100,108,80,86,60].forEach((y,i)=> i? g.lineTo(150+i*18, y): g.moveTo(150, y)); g.stroke();
  } else if (kind==='content'){
    g.fillStyle=accent; g.fillRect(12,12,110,80);
    g.fillStyle='#f4d7b0'; g.fillRect(134,12,110,36); g.fillStyle='#cfe3d0'; g.fillRect(134,56,110,36);
    g.fillStyle='#d7d7d7'; for(let i=0;i<3;i++) g.fillRect(12,104+i*16,232,7);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
function monitor(parent, x, y, z, kind, accent, ry=0, s=1){
  const g = new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; g.scale.setScalar(s); parent.add(g);
  rb(0.9, 0.56, 0.05, dark, 0, 0.42, 0, g, 0.02);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.48), new THREE.MeshStandardMaterial({map:screenTex(kind, accent), emissive:'#ffffff', emissiveMap:screenTex(kind, accent), emissiveIntensity:0.55, roughness:0.3}));
  scr.position.z = 0.028; scr.position.y = 0.42; g.add(scr);
  rb(0.06, 0.16, 0.06, dark, 0, 0.1, -0.02, g, 0.01);
  rb(0.34, 0.025, 0.2, dark, 0, 0.02, 0, g, 0.01);
  return g;
}
function chair(x, z, color, ry=0){
  const g = new THREE.Group(); g.position.set(x, FY, z); g.rotation.y = ry; world.add(g);
  const cm = M(color, {roughness:0.8});
  const metal = M('#3a3f45',{metalness:0.4, roughness:0.4});
  const seat = rb(0.76, 0.09, 0.62, cm, 0, 0.445, -0.02, g, 0.04);
  const back = rb(0.74, 0.48, 0.09, cm, 0, 0.87, 0.36, g, 0.045);
  rb(0.07, 0.40, 0.06, metal, 0, 0.55, 0.39, g, 0.015);
  rb(0.07, 0.05, 0.42, metal, 0, 0.39, 0.19, g, 0.015);
  cyl(0.045,0.045,0.34, metal, 0, 0.23, 0, g, 12);
  for (let i=0;i<5;i++){
    const a=i/5*Math.PI*2;
    const leg = rb(0.40,0.04,0.065, metal, Math.sin(a)*0.20, 0.08, Math.cos(a)*0.20, g, 0.015);
    leg.rotation.y = a-Math.PI/2;
    cyl(0.045,0.045,0.06, dark, Math.sin(a)*0.38, 0.04, Math.cos(a)*0.38, g, 12);
  }
  for (const sx of [-0.46,0.46]){
    rb(0.07,0.05,0.36, metal, sx, 0.70, 0.03, g, 0.02);
    rb(0.05,0.25,0.06, metal, sx, 0.56, 0.13, g, 0.015);
    rb(0.12,0.04,0.06, metal, sx*0.88, 0.44, 0.13, g, 0.01);
  }
  g.userData.seat=seat; g.userData.back=back;
  return g;
}
function desk(x, z, w=1.7){
  const g = new THREE.Group(); g.position.set(x, FY, z); world.add(g);
  rb(w, 0.07, 0.85, deskTop, 0, 0.76, 0, g, 0.03);
  rb(0.06, 0.72, 0.75, wood, -w/2+0.08, 0.37, 0, g, 0.02);
  rb(0.5, 0.66, 0.72, wood, w/2-0.3, 0.36, 0, g, 0.03); // drawer pedestal
  for (let i=0;i<3;i++) rb(0.16,0.025,0.02, woodDk, w/2-0.3, 0.18+i*0.2, 0.37, g, 0.008);
  rb(0.06, 0.72, 0.75, wood, w/2-0.04, 0.37, 0, g, 0.02);
  // keyboard + mug
  rb(0.5, 0.025, 0.17, M('#e9e6df'), -0.05, 0.81, 0.22, g, 0.01);
  cyl(0.05,0.045,0.1, M('#f4efe6'), w/2-0.25, 0.85, 0.2, g, 14);
  return g;
}
function plant(x, z, s=1){
  const g = new THREE.Group(); g.position.set(x, FY, z); g.scale.setScalar(s); world.add(g);
  cyl(0.2, 0.15, 0.32, M('#c98f66'), 0, 0.16, 0, g, 16);
  const leaf = M('#5f9a52',{roughness:0.9}), leaf2 = M('#7fb069',{roughness:0.9});
  [[0,0.62,0,0.3,leaf],[0.16,0.52,0.08,0.2,leaf2],[-0.15,0.55,-0.06,0.22,leaf2],[0.05,0.8,-0.05,0.2,leaf],[-0.06,0.72,0.12,0.17,leaf]].forEach(([a,b,c,r,m])=>{
    const sp = new THREE.Mesh(new THREE.SphereGeometry(r,14,10), m); sp.position.set(a,b,c); sp.scale.y=1.25; sp.castShadow=true; g.add(sp);
  });
  return g;
}
function rug(x, z, w, d, color){
  const r = rb(w, 0.02, d, M(color,{roughness:1}), x, FY+0.011, z, world, 0.01); r.castShadow=false; return r;
}

// ---------- signs: supermarket aisle style, hung from the ceiling line ----------
function signTexture(text, accent){
  const fs = 110;
  const c = document.createElement('canvas');
  let ctx = c.getContext('2d'); ctx.font = '700 '+fs+'px "Be Vietnam Pro"';
  const tw = ctx.measureText(text).width;
  const W = Math.ceil(tw + fs*1.2), H = Math.ceil(fs*1.7);
  c.width=W*2; c.height=H*2;
  const g = c.getContext('2d'); g.scale(2,2);
  g.fillStyle='#fffaf0'; g.fillRect(0,0,W,H);
  g.fillStyle=accent; g.fillRect(0,0,W,H); 
  g.fillStyle='#fffaf0'; g.fillRect(H*0.09,H*0.09,W-H*0.18,H-H*0.18);
  g.fillStyle=accent; g.fillRect(H*0.09,H*0.09,H*0.22,H-H*0.18);
  g.font='700 '+fs+'px "Be Vietnam Pro"'; g.fillStyle='#23332f'; g.textAlign='center'; g.textBaseline='middle';
  g.fillText(text, W/2 + H*0.1, H*0.52);
  const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8;
  return {t, aspect:W/H};
}
const SIGNS = [];
function hangSign(x, z, text, accent, h=0.62, y=2.55, ry=0){
  const {t, aspect} = signTexture(text, accent);
  const w = h*aspect;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  const board = new THREE.Group(); board.position.y = y; g.add(board);
  rb(w, h, 0.07, M('#f3e6cf'), 0, 0, 0, board, 0.02);
  for (const s of [1,-1]){
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w*0.98, h*0.94), new THREE.MeshBasicMaterial({map:t, toneMapped:false}));
    f.position.z = s*(0.036); if (s<0) f.rotation.y = Math.PI; board.add(f);
  }
  const fr = M('#7a5636',{roughness:0.55});
  rb(w+0.06, 0.05, 0.1, fr, 0, h/2, 0, board, 0.015);
  rb(w+0.06, 0.05, 0.1, fr, 0, -h/2, 0, board, 0.015);
  // two suspension rods up to a ceiling rail
  for (const sx of [-1,1]) cyl(0.015,0.015,0.7, M('#6b7075',{metalness:0.6, roughness:0.3}), sx*w*0.34, h/2+0.35, 0, board, 8);
  SIGNS.push({text, g});
  return g;
}



const BOTS=[],queue=[];
function bot(x,z,name,accent,chairObj,ry=0,platform='Grok'){
 const g=new THREE.Group();g.position.set(x,FY,z);g.rotation.y=ry+Math.PI;world.add(g);
 const b=createUpgradedBot(THREE,{style:'robot_mini',accent,crown:name==='tira bot tele',plumbob:false});
 b.root.scale.setScalar(.62);b.root.position.z=-.04;g.add(b.root);queue.push(b);
 BOTS.push({x,z,name,accent,b,ch:chairObj,platform});
}
function station(x,z,name,accent,kind='code',w=1.7,platform='Grok'){
 const d=desk(x,z,w);
 monitor(d,0,.8,-.2,kind,accent,0,1);
 const ch=chair(x,z+1,accent,0);
 if(name)bot(x,z+1,name,accent,ch,0,platform);
 return d;
}
function canvasTex(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
function board(x,y,z,w,h,accent,kind){
 const g=new THREE.Group();g.position.set(x,FY+y,z);world.add(g);
 rb(w+.12,h+.12,.08,M(accent),0,0,0,g,.025);
 const t=canvasTex(512,320,(c,W,H)=>{
 c.fillStyle=kind==='test'?'#182c3d':'#fffdf5';c.fillRect(0,0,W,H);
 c.fillStyle=accent;c.fillRect(0,0,W,49);
 c.fillStyle='#fff';c.font='700 27px "Be Vietnam Pro"';c.textBaseline='middle';
 const titles={prompt:'VAI TRÒ  →  NHIỆM VỤ  →  KẾT QUẢ',check:'KIỂM TRA CHẤT LƯỢNG',test:'KIỂM THỬ HỆ THỐNG',kanban:'CẦN LÀM       ĐANG LÀM       HOÀN THÀNH',approval:'THEO DÕI PHÊ DUYỆT',network:'KẾT NỐI CÔNG CỤ'};
 c.fillText(titles[kind]||'',18,25);
 if(kind==='prompt'){
   const cols=['#f4d58b','#f2b8a5','#b7d9cc'];
   for(let i=0;i<3;i++){c.fillStyle=cols[i];c.fillRect(20+i*165,90,135,110);c.fillStyle='#665c43';for(let j=0;j<3;j++)c.fillRect(35+i*165,111+j*25,i===j?65:100,7);
     if(i<2){c.strokeStyle='#7c7055';c.lineWidth=4;c.beginPath();c.moveTo(157+i*165,145);c.lineTo(182+i*165,145);c.lineTo(175+i*165,138);c.stroke();}
   }
   c.strokeStyle='#8b8069';c.lineWidth=4;c.beginPath();c.moveTo(88,205);c.lineTo(88,257);c.lineTo(420,257);c.lineTo(420,205);c.stroke();
 }else if(kind==='check'||kind==='test'){
   for(let i=0;i<5;i++){const y=77+i*47;c.strokeStyle=kind==='test'?'#83d9b0':'#267eaa';c.lineWidth=3;c.strokeRect(24,y-12,25,25);
    c.beginPath();c.moveTo(29,y);c.lineTo(35,y+7);c.lineTo(47,y-10);c.stroke();
    c.fillStyle=kind==='test'?(i===3?'#f0b66c':'#83d9b0'):'#8198a5';c.fillRect(68,y-5,210-(i%3)*25,10);
    c.fillStyle=i===3?'#e8a34b':'#4eaa83';c.fillRect(340,y-9,140-(i%2)*40,18);
   }
 }else if(kind==='kanban'){
   const cols=[['#f0b49a','#f4d08b','#edc2aa'],['#a9cce0','#b7d5e6'],['#b5d5a8','#c3dfb4','#a9cda0']];
   for(let i=0;i<3;i++){if(i){c.fillStyle='#ddd4c6';c.fillRect(i*170,60,2,245);}cols[i].forEach((col,j)=>{c.fillStyle=col;c.fillRect(16+i*170,65+j*78,138,62);c.fillStyle='#776b60';c.fillRect(28+i*170,82+j*78,90,6);c.fillRect(28+i*170,99+j*78,65,6);});}
 }else if(kind==='approval'){
   [70,120,95,165,190].forEach((v,i)=>{c.fillStyle=i%2?'#c79cba':'#895078';c.fillRect(35+i*91,285-v,55,v);});
 }else{
   for(let i=0;i<6;i++){const a=i/6*Math.PI*2,x=256+Math.cos(a)*170,y=183+Math.sin(a)*88;c.strokeStyle='#9bb18e';c.lineWidth=5;c.beginPath();c.moveTo(256,183);c.lineTo(x,y);c.stroke();c.fillStyle=accent;c.beginPath();c.arc(x,y,22,0,Math.PI*2);c.fill();}
   c.fillStyle='#314c40';c.beginPath();c.arc(256,183,38,0,Math.PI*2);c.fill();
 }
 });
 const f=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));f.position.z=.045;g.add(f);
 const back=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));back.rotation.y=Math.PI;back.position.z=-.045;g.add(back);
 return g;
}
function plaque(parent,text,x,y,z,w,h,accent='#444',tilt=0){
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.x=tilt;parent.add(g);
 rb(w,h,.045,M(accent),0,0,0,g,.015);
 const t=canvasTex(512,Math.max(80,Math.round(512*h/w)),(c,W,H)=>{
 c.fillStyle='#fffaf0';c.fillRect(0,0,W,H);c.fillStyle='#25332f';c.textAlign='center';c.textBaseline='middle';
 let fs=Math.floor(H*.62);c.font='700 '+fs+'px "Be Vietnam Pro"';
 while(c.measureText(text).width>W-28&&fs>10){fs-=2;c.font='700 '+fs+'px "Be Vietnam Pro"';}
 c.fillText(text,W/2,H/2+2);
 });
 const f=new THREE.Mesh(new THREE.PlaneGeometry(w-.035,h-.035),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));f.position.z=.025;g.add(f);return g;
}
function papers(x,y,z,n=5,color='#f8f2e3',parent=world){
 for(let i=0;i<n;i++){const p=rb(.40,.025,.30,M(i===0?color:(i%3===0?'#e8dcc4':'#fffaf0')),x+(i%2)*.012,y+i*.028,z,parent,.006);p.rotation.y=(i%3-1)*.06;}
}
function bookshelf(x,z,accent,w=1.5){
 const g=new THREE.Group();g.position.set(x,FY,z);world.add(g);
 rb(w,1.45,.38,woodDk,0,.725,0,g,.03);
 rb(w-.12,1.3,.04,M('#755537'),0,.74,.20,g,.01);
 const cols=[accent,'#e5d5b5','#c67861','#668b9a','#8d9c70'];
 for(let row=0;row<3;row++){
  rb(w,.045,.43,wood,0,.08+row*.44,.02,g,.01);
  for(let i=0;i<Math.floor(w/.16)-1;i++){const bh=.27+((i+row)%3)*.04;rb(.10,bh,.25,M(cols[(i+row)%5]),-w/2+.16+i*.16,.12+row*.44+bh/2,.13,g,.012);}
 }
 rb(w+.04,.06,.44,wood,0,1.45,0,g,.015);return g;
}
function table(x,z,w,d,color=null){
 const g=new THREE.Group();g.position.set(x,FY,z);world.add(g);
 rb(w,.09,d,color?M(color,{roughness:.5}):deskTop,0,.76,0,g,.06);
 for(const sx of [-1,1])for(const sz of [-1,1])rb(.09,.72,.09,woodDk,sx*(w/2-.15),.36,sz*(d/2-.13),g,.02);
 return g;
}
function laptop(parent,x,y,z,ry=0){
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;parent.add(g);
 rb(.43,.025,.30,M('#d6d8d5',{metalness:.3}),0,0,0,g,.01);
 const s=rb(.43,.29,.025,M('#59636a'),0,.145,-.14,g,.012);s.rotation.x=-.15;return g;
}
function sofa(x,z,color,ry=0,w=1.8){
 const g=new THREE.Group();g.position.set(x,FY,z);g.rotation.y=ry;world.add(g);
 const m=M(color,{roughness:.95});
 rb(w,.28,.72,m,0,.29,0,g,.08);rb(w,.55,.18,m,0,.62,.28,g,.08);
 for(const sx of [-1,1])rb(.18,.43,.72,m,sx*(w/2-.09),.46,0,g,.06);
 rb(w-.4,.12,.52,M('#f1e5d5'),0,.48,-.04,g,.05);
 for(const sx of [-1,1])for(const sz of [-1,1])cyl(.035,.035,.15,woodDk,sx*(w/2-.15),.075,sz*.23,g,10);
 return g;
}


// ---------- cluster 3 architecture ----------
const rooms={
 gate:{name:'Cổng kết nối',x0:-9,x1:1,z0:-9,z1:-5.6,accent:'#278f89',floor:'#c3e5df',wall:'#ccebe5'},
 quar:{name:'Cách ly',x0:-9,x1:1,z0:-5.6,z1:-2.2,accent:'#c77c22',floor:'#f2d9ae',wall:'#f5e3c2'},
 sec:{name:'Bảo mật',x0:-9,x1:1,z0:-2.2,z1:1.5,accent:'#b34e50',floor:'#edc8c4',wall:'#efd0cc'},
 reception:{name:'Lễ tân',x0:1,x1:9,z0:-9,z1:1.5,accent:'#b85f91',floor:'#efd0df',wall:'#f1d6e3'},
 hr:{name:'HR',x0:-9,x1:-3.6,z0:3.1,z1:9,accent:'#bd9b32',floor:'#f1e3ad',wall:'#f2e7bc'},
 data:{name:'Dữ liệu & tri thức',x0:-3.6,x1:4,z0:3.1,z1:9,accent:'#3c70b5',floor:'#c5d8ef',wall:'#ccdef1'},
 logs:{name:'Lưu trữ nhật ký',x0:4,x1:9,z0:3.1,z1:9,accent:'#7955ad',floor:'#dccfee',wall:'#e2d7f0'}
};
const tileA=M('#f5ecd9',{roughness:.85}),tileB=M('#e8ddc5',{roughness:.85});
function flat(w,d,x,z,m=tileA,y=FY+.032){
 const o=rb(w,.018,d,m,x,y,z,world,.003);o.castShadow=false;return o;
}
Object.values(rooms).forEach(r=>{
 const w=r.x1-r.x0,d=r.z1-r.z0;r.cx=(r.x0+r.x1)/2;r.cz=(r.z0+r.z1)/2;
 const base=new THREE.Mesh(new THREE.PlaneGeometry(w,d),M(r.floor,{roughness:.75}));
 base.rotation.x=-Math.PI/2;base.position.set(r.cx,FY+.004,r.cz);base.receiveShadow=true;world.add(base);
 const ft=woodTex();ft.repeat.set(w/6,d/6);
 const pl=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({map:ft,transparent:true,opacity:.23,depthWrite:false,roughness:.7}));
 pl.rotation.x=-Math.PI/2;pl.position.set(r.cx,FY+.009,r.cz);pl.receiveShadow=true;world.add(pl);
});

const glassM=new THREE.MeshStandardMaterial({color:'#a8dce8',transparent:true,opacity:.22,roughness:.08,depthWrite:false,side:THREE.DoubleSide});
const glassFrame=M('#668e98',{roughness:.45,metalness:.2});
const DW=1.30,DOORS=[];
function door(id,axis,fixed,c,accent,inward=-1,closed=false){
 const d=new THREE.Group();d.position.set(axis==='x'?c:fixed,FY,axis==='x'?fixed:c);world.add(d);
 if(axis==='z')d.rotation.y=-Math.PI/2;
 const h=1.9,frame=M('#a87548',{roughness:.6}),ac=M(accent,{roughness:.6});
 for(const side of [-1,1]){
  rb(.13,h,.27,frame,side*(DW/2+.065),h/2,0,d,.02);
  rb(.18,.10,.31,ac,side*(DW/2+.065),.05,0,d,.015);
 }
 rb(DW+.39,.14,.29,frame,0,h+.035,0,d,.02);
 rb(DW+.42,.05,.31,ac,0,h+.13,0,d,.012);
 for(const side of [-1,1]){
  if(closed){
   const len=DW/2-.025,cx=side*len/2;
   const pane=new THREE.Mesh(new THREE.BoxGeometry(len,1.72,.055),glassM);
   pane.position.set(cx,.88,0);d.add(pane);
   for(const yy of [.05,1.72])rb(len,.06,.09,frame,cx,yy,0,d,.01);
   for(const xx of [side*.015,side*(DW/2-.015)])rb(.05,1.72,.09,frame,xx,.88,0,d,.01);
   rb(.035,.25,.13,M('#d5b878'),side*.10,.9,0,d,.01);
  }else{
   const hinge=new THREE.Group();hinge.userData.doorLeaf=true;hinge.position.set(side*(DW/2+.015),0,inward*.10);d.add(hinge);
   const len=.58;
   rb(.075,1.72,len,M('#c79560',{roughness:.55}),0,.88,inward*len/2,hinge,.018);
   for(const yy of [.48,1.25])rb(.095,.55,len-.16,ac,0,yy,inward*len/2,hinge,.018);
   rb(.15,.07,.07,M('#e3c17d',{metalness:.4}),0,.91,inward*(len-.10),hinge,.015);
  }
 }
 rb(DW,.025,.45,ac,0,.043,0,d,.008).castShadow=false;
 if(closed)rb(.65,.12,.30,M('#d89b3d',{emissive:'#9b6119',emissiveIntensity:.4}),0,h+.23,0,d,.02);
 DOORS.push({id,axis,fixed,c,closed});
}
function boundary(axis,fixed,a,b,h,color,ids=[],glass=false){
 const ds=DOORS.filter(d=>ids.includes(d.id));
 const cuts=[a,b];for(const d of ds)cuts.push(d.c-DW/2,d.c+DW/2);
 cuts.sort((u,v)=>u-v);
 for(let i=0;i<cuts.length-1;i++){
  const u=cuts[i],v=cuts[i+1],mid=(u+v)/2;
  if(v-u<.01||ds.some(d=>Math.abs(mid-d.c)<DW/2))continue;
  if(!glass){if(axis==='x')wallX(u,v,fixed,h,color);else wallZ(u,v,fixed,h,color);}
  else{
   const len=v-u,x=axis==='x'?mid:fixed,z=axis==='x'?fixed:mid;
   const pane=new THREE.Mesh(new THREE.BoxGeometry(axis==='x'?len:.055,h,axis==='x'?.055:len),glassM);
   pane.position.set(x,FY+h/2,z);world.add(pane);
   for(const yy of [.08,h])rb(axis==='x'?len:.13,.09,axis==='x'?.13:len,glassFrame,x,FY+yy,z,world,.015);
   const n=Math.max(1,Math.ceil(len/2));
   for(let j=0;j<=n;j++){const p=u+j*len/n;rb(.09,h,.09,glassFrame,axis==='x'?p:fixed,FY+h/2,axis==='x'?fixed:p,world,.012);}
  }
 }
}
door('gate-out','x',-9,-3.9,rooms.gate.accent,1);
door('gate-quar','x',-5.6,-3.9,rooms.quar.accent,1,true);
door('quar-sec','x',-2.2,-3.9,rooms.sec.accent,1,true);
door('sec-out','x',1.5,-3.9,'#76508f',-1);
door('reception-out','x',-9,6.9,rooms.reception.accent,1);
door('hr','x',3.1,-4.65,rooms.hr.accent,1);
door('hr-data','z',-3.6,7.65,rooms.data.accent,1);
door('logs','x',3.1,7.85,'#76508f',1);

boundary('x',-9,-9,1,2.3,rooms.gate.wall,['gate-out']);
boundary('x',-9,1,9,2.3,rooms.reception.wall,['reception-out']);
wallZ(-9,-5.6,-9,2.3,rooms.gate.wall);
wallZ(-9,-5.6,1,2.0,rooms.gate.wall);
// Sealed glass isolation room: only two entrances, both through the controlled sequence.
boundary('x',-5.6,-9,1,2.05,rooms.quar.wall,['gate-quar'],true);
boundary('x',-2.2,-9,1,2.05,rooms.quar.wall,['quar-sec'],true);
boundary('z',-9,-5.6,-2.2,2.05,rooms.quar.wall,[],true);
boundary('z',1,-5.6,-2.2,2.05,rooms.quar.wall,[],true);
wallZ(-2.2,1.5,-9,1.65,rooms.sec.wall);
wallZ(-2.2,1.5,1,1.65,rooms.reception.wall);
wallZ(-9,1.5,9,.48,rooms.reception.wall);
wallX(1,9,1.5,.48,rooms.reception.wall);
boundary('x',1.5,-9,1,.55,rooms.sec.wall,['sec-out']);
wallZ(1.5,3.1,-9,.55,rooms.hr.wall);

// Internal corridor.
flat(18,1.6,0,2.3,M('#bba17c'),FY+.018);
for(let i=0;i<26;i++)for(let j=0;j<2;j++){
 const tw=18/26;flat(tw-.035,.76,-9+(i+.5)*tw,1.9+j*.8,(i+j)%2?tileA:tileB);
}

// Front rooms: low cutaway walls, with taller sections supporting displays.
wallZ(3.1,9,-9,1.65,rooms.hr.wall);
wallX(-9,-8.6,3.1,.55,rooms.hr.wall);
wallX(-8.6,-5.9,3.1,1.65,rooms.hr.wall);
boundary('x',3.1,-5.9,-3.6,.55,rooms.hr.wall,['hr']);
wallX(-3.6,-1.6,3.1,.55,rooms.data.wall);
wallX(-1.6,3.3,3.1,2.15,rooms.data.wall);
wallX(3.3,4,3.1,.55,rooms.data.wall);
wallX(4,4.2,3.1,.55,rooms.logs.wall);
wallX(4.2,7.0,3.1,1.65,rooms.logs.wall);
boundary('x',3.1,7.0,9,.55,rooms.logs.wall,['logs']);
boundary('z',-3.6,3.1,9,.65,rooms.data.wall,['hr-data']);
wallZ(3.1,9,4,.65,rooms.logs.wall);
for(const key of ['hr','data','logs']){
 const r=rooms[key];wallX(r.x0,r.x1,9,.43,r.wall);
}
wallZ(3.1,9,9,.43,rooms.logs.wall);

// ---------- reusable display and storage props ----------
function display(x,y,z,w,h,accent,kind,ry=0){
 const g=new THREE.Group();g.position.set(x,FY+y,z);g.rotation.y=ry;world.add(g);
 rb(w+.12,h+.12,.09,M(accent),0,0,0,g,.025);
 const t=canvasTex(1024,Math.round(1024*h/w),(c,W,H)=>{
  const darks=['cctv','dashboard','timeline','scan','connect'];
  c.fillStyle=darks.includes(kind)?'#172b3b':'#fffaf0';c.fillRect(0,0,W,H);
  const head=Math.max(42,H*.15);
  c.fillStyle=accent;c.fillRect(0,0,W,head);
  const titles={cctv:'CAMERA GIÁM SÁT',dashboard:'BẢNG SỐ LIỆU & TRI THỨC',timeline:'DÒNG THỜI GIAN NHẬT KÝ',scan:'KIỂM TRA CÁCH LY',connect:'TRẠNG THÁI KẾT NỐI',hr:'HỒ SƠ NHÂN SỰ',customer:'THÔNG TIN KHÁCH HÀNG'};
  c.fillStyle='#fff';c.font='700 '+Math.round(head*.59)+'px "Be Vietnam Pro"';c.textBaseline='middle';c.fillText(titles[kind]||'',22,head/2);
  const cols=['#62c6c0','#e8b85d','#76a9e8','#c99be0','#ec9283'];
  if(kind==='cctv'){
   for(let i=0;i<4;i++){
    const x=14+(i%2)*(W/2),y=head+12+Math.floor(i/2)*(H-head-12)/2,w=W/2-26,h=(H-head-12)/2-10;
    c.fillStyle=i%2?'#304956':'#29404d';c.fillRect(x,y,w,h);
    c.strokeStyle='#72909b';c.lineWidth=3;
    c.beginPath();c.moveTo(x,y+h);c.lineTo(x+w*.35,y+h*.42);c.lineTo(x+w*.65,y+h*.42);c.lineTo(x+w,y+h);
    c.moveTo(x,y);c.lineTo(x+w*.35,y+h*.42);c.lineTo(x+w*.65,y+h*.42);c.lineTo(x+w,y);c.stroke();
    c.strokeRect(x+w*.44,y+h*.30,w*.12,h*.36);
    c.fillStyle='#ff6b62';c.beginPath();c.arc(x+18,y+18,7,0,7);c.fill();
    c.fillStyle='#fff';c.font='700 22px Arial';c.fillText('CAM 0'+(i+1),x+33,y+19);
   }
  }else if(kind==='dashboard'){
   for(let i=0;i<3;i++){c.fillStyle='#263f54';c.fillRect(18+i*334,head+16,316,H*.20);
    c.fillStyle=cols[i];c.fillRect(34+i*334,head+32,120,14);c.fillStyle='#e8eef2';c.fillRect(34+i*334,head+60,210-i*30,18);}
   const top=head+32+H*.20,bottom=H-25;
   c.fillStyle='#21384b';c.fillRect(18,top,620,bottom-top);c.fillRect(654,top,352,bottom-top);
   [0.35,.58,.45,.72,.62,.88,.76,1].forEach((v,i)=>{c.fillStyle=cols[i%3];c.fillRect(45+i*72,bottom-12-v*(bottom-top-28),43,v*(bottom-top-28));});
   c.strokeStyle='#91d8d0';c.lineWidth=8;c.beginPath();
   for(let i=0;i<6;i++){const xx=680+i*58,yy=bottom-35-(.25+.55*Math.abs(Math.sin(i*.85+.3)))*(bottom-top-65);i?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.stroke();
  }else if(kind==='timeline'){
   c.strokeStyle='#c8b4ef';c.lineWidth=8;c.beginPath();c.moveTo(50,H*.56);c.lineTo(W-50,H*.56);c.stroke();
   for(let i=0;i<5;i++){
    const xx=105+i*202,up=i%2===0,yy=up?H*.34:H*.76;
    c.fillStyle=cols[i];c.fillRect(xx-85,yy-H*.10,170,H*.20);
    c.beginPath();c.arc(xx,H*.56,13,0,7);c.fill();
    c.fillStyle='#fff';c.fillRect(xx-60,yy-8,120,9);c.fillRect(xx-60,yy+10,80,7);
   }
  }else if(kind==='connect'||kind==='scan'){
   const cx=W/2,cy=(H+head)/2;
   c.strokeStyle='#7acbc5';c.lineWidth=7;
   for(let i=0;i<6;i++){const a=i*Math.PI/3,xx=cx+Math.cos(a)*W*.34,yy=cy+Math.sin(a)*(H-head)*.34;
    c.beginPath();c.moveTo(cx,cy);c.lineTo(xx,yy);c.stroke();c.fillStyle=cols[i%5];c.fillRect(xx-30,yy-20,60,40);}
   c.fillStyle='#e8f5ed';c.beginPath();c.arc(cx,cy,Math.min(55,(H-head)*.25),0,7);c.fill();
   c.fillStyle=accent;c.beginPath();c.arc(cx,cy,Math.min(30,(H-head)*.13),0,7);c.fill();
  }else{
   for(let i=0;i<6;i++){const x=22+(i%3)*334,y=head+18+Math.floor(i/6)*0+Math.floor(i/3)*(H-head-24)/2;
    const hh=(H-head-24)/2-15;c.fillStyle=kind==='hr'?'#f3e9c8':'#f6e5ed';c.fillRect(x,y,318,hh);
    c.fillStyle=cols[i%5];c.beginPath();c.arc(x+48,y+hh*.35,23,0,7);c.fill();
    c.beginPath();c.arc(x+48,y+hh*.78,34,Math.PI,2*Math.PI);c.fill();
    c.fillStyle=accent;c.fillRect(x+98,y+hh*.28,180,13);
    c.fillStyle='#b7aa9e';c.fillRect(x+98,y+hh*.52,145,10);c.fillRect(x+98,y+hh*.72,165,10);
   }
  }
 });
 const f=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));f.position.z=.05;g.add(f);
 const back=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));back.position.z=-.05;back.rotation.y=Math.PI;g.add(back);
 return g;
}
function drawers(x,z,color,cols=2,rows=4,ry=0){
 const g=new THREE.Group();g.position.set(x,FY,z);g.rotation.y=ry;world.add(g);
 const w=cols*.52,h=.16+rows*.34;
 rb(w,h,.58,M(color),0,h/2,0,g,.03);
 rb(w+.06,.07,.63,wood,0,h+.025,0,g,.015);
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  const xx=-w/2+.26+i*.52,yy=.25+j*.34;
  rb(.46,.29,.035,M('#f1e8d6'),xx,yy,.30,g,.012);
  rb(.20,.065,.025,M(color),xx,yy+.055,.325,g,.006);
  rb(.15,.035,.05,dark,xx,yy-.055,.335,g,.008);
 }
 return g;
}
function server(x,z,accent,ry=0){
 const g=new THREE.Group();g.position.set(x,FY,z);g.rotation.y=ry;world.add(g);
 rb(.78,1.85,.68,M('#2c3a49',{roughness:.5}),0,.925,0,g,.035);
 rb(.82,.07,.72,M(accent),0,1.87,0,g,.015);
 for(let i=0;i<7;i++){
  rb(.64,.19,.035,M('#46586a'),0,.22+i*.23,.35,g,.01);
  for(let k=0;k<3;k++)rb(.055,.055,.025,M('#7ce0b5',{emissive:'#48c995',emissiveIntensity:.8}),-.22+k*.10,.22+i*.23,.375,g,.005);
  rb(.25,.025,.025,dark,.13,.22+i*.23,.375,g,.004);
 }
 return g;
}
function kiosk(x,z,color,ry=0){
 const g=new THREE.Group();g.position.set(x,FY,z);g.rotation.y=ry;world.add(g);
 rb(.68,.10,.60,M(color),0,.05,0,g,.03);
 rb(.43,.88,.36,M('#f5efdf'),0,.51,0,g,.05);
 rb(.85,.65,.12,M(color),0,1.22,0,g,.05);
 const t=canvasTex(256,192,(c,W,H)=>{
 c.fillStyle='#183544';c.fillRect(0,0,W,H);c.strokeStyle='#8ce0d4';c.lineWidth=10;
 for(const x of [78,128,178]){c.beginPath();c.arc(x,96,30,0,7);c.stroke();}
 c.fillStyle='#e5f5e8';c.fillRect(65,150,126,9);
 });
 const f=new THREE.Mesh(new THREE.PlaneGeometry(.72,.52),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));f.position.set(0,1.22,.066);g.add(f);
 return g;
}
function emptyStation(x,z,label,accent){
 const d=station(x,z,null,accent,'code',1.8);
 plaque(d,label,0,.55,.45,1.5,.28,accent,0);
 return d;
}

// ---------- paths and outside entrances ----------
flat(1.18,10.5,-3.9,-3.75);

// HR entrance down to the connecting door into data.
flat(1.08,5.05,-4.65,5.65);
flat(3.0,1.08,-3.55,7.65);
flat(4.9,1.08,.35,7.65);
flat(1.08,4.7,7.85,5.45);

// Reception-only path from its private entrance.
flat(1.18,3.0,6.9,-7.5);
for(const [x,col] of [[-3.9,rooms.gate.accent],[6.9,rooms.reception.accent]]){
 rb(1.85,.22,.85,M('#cdbfa6'),x,.11,-9.65,world,.035);
 rb(1.65,.025,.65,M(col),x,.235,-9.65,world,.01);
 rb(1.65,.13,.55,M('#dfd3ba'),x,.065,-10.32,world,.025);
}

// ---------- Cổng kết nối ----------
{
 const r=rooms.gate;
 for(const x of [-7.8,-6.6,-5.4])kiosk(x,-8.35,r.accent);
 for(const x of [-1.65,-.35]){const g=drawers(x,-8.45,r.accent,2,2);}
 display(-.95,1.57,-8.87,2.6,.95,r.accent,'connect');
 // The servers sit below the rear display area; move them forward slightly below.
 const t=table(-7.0,-6.85,2.0,.75);
 monitor(t,-.4,.81,0,'code',rooms.gate.accent,0,.7);
 papers(.45,.81,0,4,'#b8dfd7',t);
 sofa(-.65,-6.65,rooms.gate.accent,0,1.8);

 plant(-8.5,-6.0,.85);plant(.45,-6.0,.85);
}

// ---------- Cách ly ----------
{
 const r=rooms.quar;
 // Transparent canopy frame emphasizes a fully enclosed chamber.
 const roof=new THREE.Mesh(new THREE.BoxGeometry(10,.035,3.4),new THREE.MeshStandardMaterial({color:'#b9e5ed',transparent:true,opacity:.08,depthWrite:false,roughness:.1}));
 roof.position.set(-4,FY+2.08,-3.9);world.add(roof);
 for(const x of [-9,-5.0,-2.8,1])rb(.07,.07,3.4,glassFrame,x,FY+2.08,-3.9,world,.01);

 const pod=new THREE.Group();pod.position.set(-6.75,FY,-3.9);world.add(pod);
 cyl(1.05,1.1,.12,M('#d6a04d'),0,.06,0,pod,40);
 cyl(.88,.88,.035,M('#f5efdf'),0,.135,0,pod,40);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.67,.035,10,48),M('#e0a53e',{emissive:'#a86d16',emissiveIntensity:.35}));
 ring.rotation.x=Math.PI/2;ring.position.y=.165;pod.add(ring);
 for(const sx of [-.95,.95]){
   rb(.10,1.65,.10,glassFrame,sx,.88,0,pod,.02);
 }
 rb(2.0,.10,.12,glassFrame,0,1.72,0,pod,.02);
 rb(1.6,.035,.06,M('#edbd60',{emissive:'#c68b25',emissiveIntensity:.6}),0,1.64,0,pod,.01);

 const bench=table(-.65,-4.55,2.25,.75,'#f5f0e5');
 monitor(bench,-.55,.81,-.12,'test',r.accent,0,.7);
 papers(.5,.81,0,3,'#f4d9a8',bench);
 for(let i=0;i<3;i++){
   rb(.55,.45,.55,M(i===1?'#d9a64f':'#eee5d2'),-1.7+i*.7,FY+.225,-2.85,world,.04);
   rb(.57,.08,.57,M(r.accent),-1.7+i*.7,FY+.29,-2.85,world,.015);
 }
 // Floor warning stripes inside the sealed perimeter.
 for(let i=0;i<12;i++){
   const x=-8.6+i*.78;
   if(Math.abs(x+3.9)>.9)flat(.38,.10,x,-5.35,M('#d6a04d'));
 }
}

// ---------- Bảo mật ----------
{
 const r=rooms.sec;
 // Checkpoint scanner gate.
 const checkpoint=new THREE.Group();checkpoint.position.set(-3.9,FY,-.35);world.add(checkpoint);
 for(const sx of [-1,1]){
   rb(.22,1.85,.48,M('#e7e3d8'),sx*.79,.925,0,checkpoint,.04);
   rb(.24,.12,.50,M(r.accent),sx*.79,.08,0,checkpoint,.02);
   rb(.08,.65,.10,M('#65c7b5',{emissive:'#3ba99a',emissiveIntensity:.6}),sx*.66,1.05,0,checkpoint,.02);
   rb(.30,.95,.30,M(r.accent),sx*1.18,.475,.35,checkpoint,.04);
   rb(.38,.08,.38,dark,sx*1.18,.99,.35,checkpoint,.02);
 }
 rb(1.82,.24,.48,M(r.accent),0,1.88,0,checkpoint,.04);
 flat(1.35,.75,-3.9,-.35,M('#9d5c58'),FY+.043);

 display(-6.75,1.13,-2.02,3.0,1.25,r.accent,'cctv');
 // Support the CCTV display independently of the glass wall behind it.
 for(const sx of [-8.0,-5.5])rb(.09,1.75,.09,dark,sx,FY+.875,-2.06,world,.015);
 emptyStation(-.75,-.65,'Bảo mật · sẽ tạo',r.accent);
 display(-.65,1.12,-2.02,2.55,1.20,r.accent,'cctv');
 for(const sx of [-1.7,.4])rb(.09,1.75,.09,dark,sx,FY+.875,-2.06,world,.015);

 // Emergency stop on a small pedestal.
 rb(.40,.80,.40,M('#e6cf9b'),-8.35,FY+.40,.65,world,.035);
 cyl(.13,.13,.08,M('#c83e38'),-8.35,FY+.85,.65,world);
 drawers(-7.65,-1.45,r.accent,2,3);
 // Wall-mounted CCTV cameras.
 for(const [x,z] of [[-8.75,-1.85],[.75,-1.85]]){
   rb(.08,.08,.35,dark,x,FY+1.85,z+.12,world,.015);
   const cam=rb(.23,.20,.43,M('#f3efe5'),x,FY+1.82,z+.35,world,.04);
   cyl(.075,.075,.04,dark,x,FY+1.82,z+.58,world).rotation.x=Math.PI/2;
 }
}

// ---------- HR ----------
{
 const r=rooms.hr;
 rug(-6.7,5.95,3.8,4.9,'#e5d193');
 station(-7.25,4.05,'HR',r.accent,'content',1.8);
 display(-8.86,1.0,4.25,2.0,.85,r.accent,'hr',Math.PI/2);
 drawers(-8.55,5.85,r.accent,3,4,Math.PI/2);

 const t=table(-6.65,7.15,2.15,1.05,'#f0d5a5');
 chair(-7.15,6.15,r.accent,Math.PI);
 chair(-6.15,6.15,r.accent,Math.PI);
 chair(-7.15,8.15,r.accent,0);
 chair(-6.15,8.15,r.accent,0);
 papers(-.5,.81,0,4,'#e6d49a',t);
 laptop(t,.5,.81,.15,0);
 plaque(t,'PHỎNG VẤN',0,.57,.54,1.35,.25,r.accent,0);
 plant(-8.5,8.5,.85);
}

// ---------- Dữ liệu & tri thức ----------
{
 const r=rooms.data;
 display(.85,1.18,3.22,4.65,1.65,r.accent,'dashboard');
 emptyStation(-2.20,4.35,'Thủ kho · sẽ tạo',r.accent);
 for(let i=0;i<3;i++)server(3.40,3.85+i*.88,r.accent,-Math.PI/2);
 bookshelf(-2.65,8.55,r.accent,1.35).rotation.y=Math.PI;
 bookshelf(.15,8.55,r.accent,1.65).rotation.y=Math.PI;
 bookshelf(1.90,8.55,r.accent,1.65).rotation.y=Math.PI;

 // Library shelf behind the central reading area.
 const reading=table(.65,5.65,2.35,1.15,'#eee0c4');
 laptop(reading,-.55,.81,0,0);
 papers(.15,.81,-.15,6,'#8eafd8',reading);
 papers(.70,.81,.15,4,'#c7b5df',reading);

 // Small individual data panels.
 ['Code','FE 3D','Nội dung','HR','Prompt','QA'].forEach((name,i)=>{
   const x=-2.65+i*1.05,z=6.72;
   const g=new THREE.Group();g.position.set(x,FY,z);world.add(g);
   rb(.65,.07,.45,M(r.accent),0,.035,0,g,.02);
   rb(.09,.60,.09,woodDk,0,.34,0,g,.015);
   rb(.83,.58,.08,M(r.accent),0,.88,0,g,.035);
   const t=canvasTex(256,176,(c,W,H)=>{
    c.fillStyle='#f8f6ed';c.fillRect(0,0,W,H);c.fillStyle=r.accent;c.fillRect(0,0,W,45);
    c.fillStyle='#fff';c.font='700 27px "Be Vietnam Pro"';c.textAlign='center';c.textBaseline='middle';c.fillText(name,W/2,23);
    [35,62,45,85,70].forEach((v,j)=>{c.fillStyle=j%2?'#79b9b0':'#76a0d1';c.fillRect(25+j*43,160-v,27,v);});
   });
   const f=new THREE.Mesh(new THREE.PlaneGeometry(.75,.50),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));f.position.set(0,.88,.046);g.add(f);
 });
}

// ---------- Lưu trữ nhật ký ----------
{
 const r=rooms.logs;
 display(5.65,1.02,3.22,2.65,1.05,r.accent,'timeline');
 drawers(4.75,4.05,r.accent,2,2);
 drawers(5.95,4.05,r.accent,2,2);
 drawers(4.48,6.0,r.accent,3,4,Math.PI/2);
 drawers(4.48,8.0,r.accent,2,4,Math.PI/2);
 const t=table(6.15,6.55,1.75,.95);
 papers(-.40,.81,0,7,'#c5b0df',t);
 papers(.10,.81,.05,5,'#e6d8ef',t);
 monitor(t,.48,.81,-.15,'chart',r.accent,0,.65);
 chair(6.15,7.55,r.accent,0);
 plant(8.5,8.5,.85);
}

// ---------- Lễ tân ----------
{
 const r=rooms.reception;
 rug(4.65,-1.65,5.8,3.7,'#e3b8ce');
 // Private customer entrance leads behind/around the reception counter to the waiting area.
 flat(5.5,1.05,4.75,-6.0);
 flat(1.05,5.1,2.55,-3.98);
 

 display(3.65,1.35,-8.86,3.65,1.35,r.accent,'customer');
 drawers(1.55,-7.85,'#86629f',2,3);

 const counter=new THREE.Group();counter.position.set(4.75,FY,-4.45);world.add(counter);
 rb(3.65,1.02,.78,M(r.accent),0,.51,0,counter,.08);
 rb(3.85,.10,.98,M('#f7efdf'),0,1.07,0,counter,.05);
 for(let i=0;i<9;i++)rb(.07,.78,.035,M('#d99abd'),-1.48+i*.37,.51,.41,counter,.012);
 plaque(counter,'LỄ TÂN',0,.58,.45,1.65,.35,r.accent,0);
 // Reception staff chair is behind the counter, facing the customer side.
 monitor(counter,-.7,1.12,.03,'content',r.accent,Math.PI,.75);
 papers(.85,1.12,0,4,'#efc6d9',counter);
 cyl(.09,.11,.08,M('#d1b16d'),1.4,1.16,.05,counter);
 chair(4.75,-5.35,r.accent,Math.PI);

 sofa(3.25,-1.35,r.accent,-Math.PI/2,2.0);
 sofa(6.65,-1.35,r.accent,Math.PI/2,2.0);
 const coffee=table(4.95,-1.35,1.30,.85,'#f2e5cf');
 coffee.children[0].position.y=.43;
 papers(0,.49,0,2,'#e5c4d6',coffee);
 // Table legs shortened to suit a waiting-room coffee table.
 coffee.scale.y=.62;
 sofa(4.95,.80,r.accent,0,2.15);
 plant(1.55,-2.7,1.0);plant(8.45,-2.7,1.0);
 plant(1.55,.9,.85);plant(8.45,.9,.85);
 
}

// Fixed room signs, exactly parallel to the walls.
const signPositions={
 gate:[-6.65,-8.88,2.85],
 quar:[-6.65,-5.55,2.60],
 sec:[-6.65,-2.15,2.55],
 reception:[3.65,-8.88,2.85],
 hr:[-7.0,3.12,2.45],
 data:[.65,3.12,2.65],
 logs:[5.65,3.12,2.45]
};
for(const [key,r] of Object.entries(rooms)){
 const [x,z,y]=signPositions[key];
 hangSign(x,z,r.name,r.accent,.62,y,0);
}

const SLEEPERS=[];return {world, BOTS, queue, SIGNS, SLEEPERS, DOORS};
}
