import * as THREE from './vendor/three.module.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { createUpgradedBot } from './botRig.js';
export async function build(){
function bedBoxGlobal(w,h,d,m,x,y,z,parent,r){
 const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
 o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}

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
await document.fonts.load('700 110px "Be Vietnam Pro"');
const RW=22; let RD=24; const WH=2.3, WT=.18, FY=.26;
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
 DOORS.push({id,axis,fixed,c,closed,d});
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

const rooms={
 finance:{name:'Tài chính & duyệt chi',x0:-9.6,x1:-4,z0:-12,z1:-6.6,accent:'#3f8054',floor:'#d1e2bd',wall:'#d9e7c9'},
 meeting:{name:'Phòng Họp',x0:-4,x1:5,z0:-12,z1:-6.6,accent:'#3d75a8',floor:'#c9dced',wall:'#d2e2f0'},
 vault:{name:'Kho khóa',x0:5,x1:11,z0:-12,z1:-6.6,accent:'#7955ad',floor:'#ddd1eb',wall:'#e3d9ef'},
 lounge:{name:'Lounge',x0:-9.6,x1:7.5,z0:-5,z1:1.3,accent:'#c17c50',floor:'#ead8b9',wall:'#f0e2ca'},
 lift:{name:'Thang máy',x0:7.5,x1:11,z0:-5,z1:1.3,accent:'#427f83',floor:'#c8dfdd',wall:'#d1e4e2'}
};
const tileA=M('#f5ecd9',{roughness:.85}),tileB=M('#e8ddc5',{roughness:.85});
function flat(w,d,x,z,m=tileA,y=FY+.032){
 const o=rb(w,.018,d,m,x,y,z,world,.003);o.castShadow=false;return o;
}
function roomFloor(r){
 const w=r.x1-r.x0,d=r.z1-r.z0;r.cx=(r.x0+r.x1)/2;r.cz=(r.z0+r.z1)/2;
 const base=new THREE.Mesh(new THREE.PlaneGeometry(w,d),M(r.floor,{roughness:.75}));
 base.rotation.x=-Math.PI/2;base.position.set(r.cx,FY+.004,r.cz);base.receiveShadow=true;world.add(base);
}
Object.values(rooms).forEach(roomFloor);
rb(22.8,.35,13.9,M('#cdbfa6'),0,.025,-5.35,world,.06);
flat(22,13.3,0,-5.35,M('#d8c9ad'),FY-.01);

function paving(x0,x1,z0,z1,outdoor=false){
 const w=x1-x0,d=z1-z0;
 if(outdoor){
   rb(w,.12,d,M('#d8c8a9'),(x0+x1)/2,.06,(z0+z1)/2,world,.025);
 }
 const y=outdoor?.135:FY+.032;
 const nx=Math.max(1,Math.round(w/.9)),nz=Math.max(1,Math.round(d/.8));
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
   flat(w/nx-.025,d/nz-.025,x0+(i+.5)*w/nx,z0+(j+.5)*d/nz,(i+j)%2?tileA:tileB,y);
}
paving(-11,11,-6.6,-5);
paving(-11,-9.6,-6.6,1.3);
paving(-11,-9.6,-12,-6.6);

const glassM=new THREE.MeshStandardMaterial({color:'#a8dce8',transparent:true,opacity:.22,roughness:.08,depthWrite:false,side:THREE.DoubleSide});
const glassFrame=M('#668e98',{roughness:.45,metalness:.2});

function plaqueAt(text,x,y,z,w,h,accent,ry=0){
 const p=plaque(world,text,x,FY+y,z,w,h,accent,0);p.rotation.y=ry;return p;
}
function panel(x,y,z,w,h,accent,kind,ry=0){
 const g=new THREE.Group();g.position.set(x,FY+y,z);g.rotation.y=ry;world.add(g);
 rb(w+.14,h+.14,.10,M(accent),0,0,0,g,.025);
 const t=canvasTex(1024,512,(c,W,H)=>{
  c.fillStyle=kind==='meeting'?'#f7f4ea':kind==='art1'?'#f0dfc4':kind==='art2'?'#dce7dc':'#fffaf0';c.fillRect(0,0,W,H);
  if(kind==='art1'||kind==='art2'){
   c.fillStyle=kind==='art1'?'#d99b70':'#d8b875';c.beginPath();c.arc(700,155,92,0,7);c.fill();
   const cols=kind==='art1'?['#b7a17e','#87977b','#5f7c68']:['#a8bca5','#739b8e','#4d7974'];
   cols.forEach((col,i)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,H);c.lineTo(0,300+i*55);c.bezierCurveTo(250,120+i*80,480,400+i*20,1024,220+i*90);c.lineTo(1024,H);c.closePath();c.fill();});
   return;
  }
  c.fillStyle=accent;c.fillRect(0,0,W,82);
  c.fillStyle='#fff';c.font='700 43px "Be Vietnam Pro"';c.textBaseline='middle';
  c.fillText(kind==='budget'?'NGÂN SÁCH & CHI PHÍ':kind==='meeting'?'CUỘC HỌP CHUNG':'CÀ PHÊ & TRÀ',35,43);
  if(kind==='budget'){
   const vals=[[180,140],[230,190],[200,240],[280,220],[320,260],[300,280]];
   c.strokeStyle='#e3ddd0';c.lineWidth=2;
   for(let y=140;y<450;y+=75){c.beginPath();c.moveTo(50,y);c.lineTo(970,y);c.stroke();}
   vals.forEach((v,i)=>{c.fillStyle=accent;c.fillRect(100+i*145,455-v[0],45,v[0]);c.fillStyle='#d7ae58';c.fillRect(153+i*145,455-v[1],45,v[1]);});
   c.font='600 25px "Be Vietnam Pro"';c.fillStyle=accent;c.fillRect(660,100,22,22);c.fillText('Ngân sách',695,112);
   c.fillStyle='#d7ae58';c.fillRect(820,100,22,22);c.fillText('Chi phí',852,112);
  }else if(kind==='meeting'){
   ['TIẾN ĐỘ','QUYẾT ĐỊNH','BƯỚC TIẾP THEO'].forEach((s,i)=>{
    c.fillStyle=['#e4edf4','#e6efdf','#f4e7d2'][i];c.fillRect(35+i*330,120,305,350);
    c.fillStyle=accent;c.font='700 29px "Be Vietnam Pro"';c.fillText(s,55+i*330,160);
    for(let j=0;j<3;j++){c.fillStyle='#fffdf8';c.fillRect(55+i*330,195+j*85,265,65);
     c.fillStyle=['#6d9bbd','#86a77b','#caa46e'][i];c.fillRect(75+i*330,218+j*85,190-j*30,15);}
   });
  }else{
   c.fillStyle='#6d4b36';c.font='600 40px "Be Vietnam Pro"';
   ['Cà phê','Trà','Nước lọc'].forEach((s,i)=>c.fillText(s,60+i*330,250));
   for(let i=0;i<3;i++){c.strokeStyle='#6d4b36';c.lineWidth=10;c.beginPath();c.arc(150+i*330,370,42,0,Math.PI);c.lineTo(108+i*330,370);c.stroke();}
  }
 });
 const f=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));f.position.z=.056;g.add(f);
 return g;
}
function cabinet(x,z,color,cols=3,rows=3,ry=0,locker=false){
 const g=new THREE.Group();g.position.set(x,FY,z);g.rotation.y=ry;world.add(g);
 const cw=locker?.62:.65,ch=locker?.82:.38;
 const w=cols*cw,h=rows*ch+.1;
 rb(w,h,.58,M(color),0,h/2,0,g,.03);
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const xx=-w/2+(i+.5)*cw,yy=.08+(j+.5)*ch;
   rb(cw-.07,ch-.06,.035,M(locker?'#a99bc2':'#f0e5cc'),xx,yy,.305,g,.012);
   if(locker){
    for(let k=0;k<3;k++)rb(.30,.025,.025,dark,xx,yy+.25-k*.055,.33,g,.005);
    rb(.055,.18,.05,M('#e7d6a5',{metalness:.4}),xx+.16,yy-.05,.34,g,.01);
    const key=cyl(.055,.055,.03,M('#4c445b'),xx-.03,yy-.05,.335,g,12);key.rotation.x=Math.PI/2;
   }else{
    rb(.25,.08,.025,M(color),xx,yy+.055,.33,g,.006);
    rb(.18,.035,.05,woodDk,xx,yy-.065,.34,g,.008);
   }
 }
 return g;
}
function coffee(x,z,rx=.65,rz=.65){
 const g=new THREE.Group();g.position.set(x,FY,z);world.add(g);
 const top=cyl(1,1,.09,M('#c99f70',{roughness:.55}),0,.43,0,g,32);top.scale.set(rx,1,rz);
 cyl(.10,.16,.40,woodDk,0,.20,0,g,16);
 cyl(.07,.055,.10,M('#fffaf0'),-.18,.53,.04,g,12);
 rb(.30,.035,.22,M('#f2e8d3'),.20,.495,-.08,g,.01);
 return g;
}
function roundRug(x,z,rx,rz,color){
 const outer=cyl(1,1,.018,M('#f4ead7',{roughness:1}),x,FY+.018,z,world,48);outer.scale.set(rx,1,rz);outer.castShadow=false;
 const inner=cyl(1,1,.02,M(color,{roughness:1}),x,FY+.025,z,world,48);inner.scale.set(rx-.12,1,rz-.12);inner.castShadow=false;
}
function lamp(x,z){
 const g=new THREE.Group();g.position.set(x,FY,z);world.add(g);
 cyl(.20,.22,.05,woodDk,0,.025,0,g,16);
 cyl(.025,.025,1.25,woodDk,0,.65,0,g,10);
 cyl(.18,.30,.34,M('#fff1d2',{emissive:'#f5d9a5',emissiveIntensity:.35}),0,1.36,0,g,20);
}

// ---------- doors and walls ----------
door('finance','x',-6.6,-4.95,'#76508f',-1);
door('meeting','x',-6.6,.5,rooms.meeting.accent,-1);
door('vault','x',-6.6,8,rooms.vault.accent,-1);
door('lounge','x',-5,-5.4,rooms.lounge.accent,1);
door('lift','x',-5,9.25,rooms.lift.accent,1);


for(const [key,r] of Object.entries(rooms)){
 const top=key==='finance'||key==='meeting'||key==='vault';
 if(top){
   wallX(r.x0,r.x1,r.z0,2.3,r.wall);
   boundary('x',r.z1,r.x0,r.x1,.48,r.wall,[key]);
 }else{
   boundary('x',r.z0,r.x0,r.x1,.60,r.wall,[key]);
   wallX(r.x0,r.x1,r.z1,.48,r.wall);
 }
 wallZ(r.z0,r.z1,r.x0,top?1.85:1.45,r.wall);
 if(key==='vault'||key==='lift')wallZ(r.z0,r.z1,r.x1,.48,r.wall);
}

world.remove(DOORS.find(d=>d.id==='vault').d);
// ---------- Finance ----------
{
 const r=rooms.finance;
 rug(-7.55,-9.85,3.25,2.9,'#b8cfa7');
 const d=station(-7.55,-10.25,'Tài chính',r.accent,'chart',2.25);
 // Open ledger books.
 for(const xx of [-.72,.72]){
   rb(.57,.035,.40,M('#8b6544'),xx,.815,.08,d,.008);
   for(const s of [-1,1]){
    const p=rb(.26,.025,.36,M('#fffaf0'),xx+s*.135,.843,.08,d,.005);
    for(let j=0;j<4;j++)rb(.19,.006,.012,M('#8eaa8b'),xx+s*.135,.86,-.04+j*.075,d,.002);
   }
 }
 cabinet(-8.9,-11.55,r.accent,2,4);
 // cabinet is against left part; budget panel centered on back wall.
 panel(-6.45,1.38,-11.87,3.25,1.43,r.accent,'budget');
 cabinet(-4.65,-11.55,'#a58b5c',2,4);

 const approval=table(-7.45,-7.85,2.0,.85,'#e5c99e');
 papers(-.55,.81,0,5,'#e8d39d',approval);
 papers(.48,.81,0,3,'#c7dfb8',approval);
 cyl(.12,.12,.04,dark,0,.83,.12,approval,16);
 cyl(.055,.07,.15,M('#8d5e40'),0,.92,.12,approval,16);
 cyl(.10,.10,.07,M('#b65345'),0,1.03,.12,approval,16);
 rb(.30,.045,.23,M('#a94f48'),.02,.83,-.22,approval,.015);
 plaque(approval,'DẤU DUYỆT CHI',0,.55,.435,1.45,.25,r.accent,0);
 plant(-9.1,-7.1,.85);

 const ledger=bookshelf(-4.45,-9.65,r.accent,1.35);ledger.rotation.y=-Math.PI/2;
 flat(1.15,1.45,-4.95,-7.35);
}
// ---------- Meeting ----------
{
 const r=rooms.meeting;
 rug(.5,-9.55,7.65,3.95,'#adc7dc');
 const cx=.5,cz=-9.55;
 const t=table(cx,cz,5.25,1.55,'#e4c39a');
 const meetingChairs=[];
 function meetChair(x,z,ry){
   const c=chair(x,z,r.accent,ry);c.scale.set(.88,1,.88);meetingChairs.push(c);return c;
 }
 for(let i=0;i<5;i++){
   const xx=-2.0+i;
   meetChair(cx+xx,cz-1.32,Math.PI);
   meetChair(cx+xx,cz+1.32,0);
   rb(.28,.018,.20,M('#fffaf0'),xx,.815,-.48,t,.01);
   rb(.28,.018,.20,M('#fffaf0'),xx,.815,.48,t,.01);
 }
 meetChair(cx-3.20,cz,-Math.PI/2);
 meetChair(cx+3.20,cz,Math.PI/2);
 window.__meetingChairs=meetingChairs.map(c=>({
   x:c.position.x,z:c.position.z,
   facingDot:+((-Math.sin(c.rotation.y))*(cx-c.position.x)+(-Math.cos(c.rotation.y))*(cz-c.position.z)).toFixed(2)
 }));
 panel(.5,1.40,-11.87,3.8,1.55,r.accent,'meeting');
 panel(-2.75,1.35,-11.87,1.65,1.10,r.accent,'art1');
 panel(3.65,1.35,-11.87,1.65,1.10,r.accent,'art2');
 plant(-3.5,-11.45,1.05);plant(4.5,-11.45,1.05);
 plant(-3.5,-7.1,.85);plant(4.5,-7.1,.85);
 cyl(.22,.22,.08,M('#f5efdf'),0,.85,0,t,20);
 const leaves=new THREE.Mesh(new THREE.SphereGeometry(.18,14,10),M('#6d9860'));leaves.position.set(0,1.02,0);t.add(leaves);
 flat(1.2,1.0,.5,-7.12);
}
// ---------- Key vault ----------
{
 const r=rooms.vault;
 cabinet(6.0,-11.55,'#75658f',3,2,0,true);
 cabinet(8.0,-11.55,'#75658f',3,2,0,true);
 cabinet(10.0,-11.55,'#75658f',3,2,0,true);
 cabinet(5.45,-9.25,'#8a79a3',3,2,Math.PI/2,true);
 cabinet(10.55,-9.25,'#8a79a3',3,2,-Math.PI/2,true);

 const safe=new THREE.Group();safe.position.set(8,FY,-9.35);world.add(safe);
 rb(1.25,1.25,.95,M('#4e5260',{metalness:.35}),0,.625,0,safe,.07);
 rb(1.02,1.02,.07,M('#777c8b',{metalness:.4}),0,.64,.50,safe,.04);
 const dial=cyl(.19,.19,.08,M('#d7c18e',{metalness:.5}),-.12,.70,.57,safe,24);dial.rotation.x=Math.PI/2;
 rb(.08,.36,.08,M('#d7c18e',{metalness:.5}),.30,.64,.57,safe,.02);

 // Closed circular reinforced vault door in a wooden/purple frame.
 const v=new THREE.Group();v.position.set(8,FY,-6.6);world.add(v);
 const metal=M('#777b86',{metalness:.5,roughness:.4});
 const light=M('#b8bac0',{metalness:.45,roughness:.35});
 for(const s of [-1,1])rb(.24,2.12,.40,M(r.accent),s*.84,1.06,0,v,.035);
 rb(1.92,.24,.40,M(r.accent),0,2.10,0,v,.035);
 rb(1.48,1.94,.20,metal,0,.98,0,v,.12);
 const disc=cyl(.77,.77,.25,light,0,1.03,.12,v,48);disc.rotation.x=Math.PI/2;
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.61,.055,10,48),metal);ring.position.set(0,1.03,.26);v.add(ring);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;const bolt=cyl(.045,.045,.05,M('#e1d5b5',{metalness:.5}),Math.cos(a)*.66,1.03+Math.sin(a)*.66,.26,v,10);bolt.rotation.x=Math.PI/2;}
 const wheel=new THREE.Mesh(new THREE.TorusGeometry(.28,.045,10,32),M('#d9bd7d',{metalness:.5}));wheel.position.set(0,1.03,.34);v.add(wheel);
 for(let i=0;i<3;i++){const spoke=rb(.56,.055,.055,M('#d9bd7d',{metalness:.5}),0,1.03,.34,v,.01);spoke.rotation.z=i*Math.PI/3;}
 rb(.25,.43,.12,dark,1.17,1.10,.12,v,.025);
 rb(.13,.07,.025,M('#df796e',{emissive:'#a83f36'}),1.17,1.20,.19,v,.006);
}

// ---------- Lounge: four clusters, four seats each ----------
let loungeSeats=0;
{
 const r=rooms.lounge;
 flat(15.8,1.05,-1.35,-4.40);
 const clusters=[
  {x:-7.35,color:'#8fa580',rug:'#c3cfac'},
  {x:-3.45,color:'#c69b72',rug:'#dfc4a5'},
  {x:.45,color:'#8da8a4',rug:'#bdd0c6'},
  {x:4.25,color:'#b99b9a',rug:'#dcc4b8'}
 ];
 for(const c of clusters){
   const z=-1.65;
   roundRug(c.x,z,1.72,2.05,c.rug);
   const s=sofa(c.x,z-1.25,c.color,Math.PI,2.05);
   loungeSeats+=2;
   // Two soft back cushions distinguish the two seats.
   for(const side of [-1,1])rb(.66,.30,.16,M('#f3e9d7',{roughness:1}),side*.43,.67,-.16,s,.07);
   for(const side of [-1,1]){
      sofa(c.x+side*.57,z+1.25,c.color,0,.96);
      loungeSeats++;
   }
   coffee(c.x,z,.65,.53);
 }
 // Entrance branch from the door into the internal lounge walkway.
 flat(1.2,.65,-5.4,-4.75);

 // Coffee corner on the right.
 const bar=new THREE.Group();bar.position.set(6.75,FY,-2.55);world.add(bar);
 rb(1.05,1.0,2.65,M('#a67c55'),0,.5,0,bar,.06);
 rb(1.18,.10,2.80,M('#f3e9d6'),0,1.05,0,bar,.05);
 rb(.48,.55,.48,M('#4b4540'),-.05,1.38,-.75,bar,.05);
 rb(.34,.08,.30,M('#c4b6a0'),-.05,1.16,-.43,bar,.02);
 for(let i=0;i<4;i++)cyl(.065,.05,.11,M(i%2?'#d9b28d':'#fffaf0'),-.20,1.16,.05+i*.23,bar,12);
 rb(.40,.05,.45,wood, .15,1.13,.95,bar,.02);
 for(let i=0;i<3;i++)cyl(.07,.07,.10,M(['#8c9e72','#c28c65','#d3b77c'][i]),.15,1.20,.80+i*.14,bar,12);
 plaque(bar,'CÀ PHÊ',-.535,.62,0,1.65,.30,'#805d40',0).rotation.y=-Math.PI/2;
 // Plaque front is local +z; rotation -90 degrees faces west.

 // A freestanding menu board in the coffee corner.
 panel(6.75,1.35,.05,1.25,.72,'#805d40','coffee',-Math.PI/2);
 for(const zz of [-.45,.55])rb(.07,1.05,.07,woodDk,6.80,FY+.525,zz,world,.015);

 plant(-9.1,.75,1.2);plant(-5.4,.75,.9);plant(-1.5,.75,1.0);
 plant(2.35,.75,.9);plant(6.95,.85,1.0);
 plant(-9.1,-3.45,.85);
 lamp(2.35,-3.55);
}

// ---------- Elevator ----------
{
 const ex=9.25;
 flat(1.25,2.35,ex,-3.80);
 const cab=new THREE.Group();cab.position.set(ex,FY,-1.35);world.add(cab);
 const steel=M('#b2bcbc',{metalness:.45,roughness:.35});
 const darkSteel=M('#59696d',{metalness:.4,roughness:.4});
 rb(2.85,.12,4.15,darkSteel,0,.06,0,cab,.03);
 rb(2.55,.035,3.85,M('#e0ddd1'),0,.14,0,cab,.01);
 rb(.15,2.30,4.15,steel,-1.36,1.20,0,cab,.02);
 rb(.15,.75,4.15,steel,1.36,.42,0,cab,.02);
 rb(2.85,.75,.15,steel,0,.42,2.0,cab,.02);

 // Elevator portal facing north toward the corridor.
 for(const s of [-1,1]){
   rb(.43,2.45,.24,darkSteel,s*1.20,1.25,-2.0,cab,.025);
   rb(.46,2.15,.10,steel,s*1.03,1.15,-2.15,cab,.015);
 }
 rb(2.85,.28,.28,darkSteel,0,2.48,-2.0,cab,.025);
 // Cabin handrails.
 rb(.06,.06,2.65,wood,1.20,.82,.25,cab,.02);
 rb(.06,.06,2.65,wood,-1.24,.95,.25,cab,.02);

 const indicator=plaque(cab,'1   ↑   2',0,2.82,-2.16,1.15,.36,'#427f83',0);
 indicator.rotation.y=Math.PI;
 // A second outward-facing indicator makes the floor readable from the camera.
 plaque(cab,'TẦNG 1 · 2',0,1.55,2.09,1.65,.40,'#427f83',0);

 // Call button panel.
 rb(.08,.48,.24,darkSteel,-1.25,.0,0,cab,.01).visible=false;
 rb(.25,.58,.25,darkSteel,1.20,1.10,-2.28,cab,.025);
 for(const y of [1.0,1.22])cyl(.055,.055,.04,M('#fff0bd',{emissive:'#e6c77b'}),1.20,y,-2.42,cab,12).rotation.x=Math.PI/2;
 plant(10.5,-4.45,.7);plant(10.5,.9,.7);
}

// ---------- Outdoor dormitory ----------
const cottageW=4.35,cottageD=3.55;
const cottageX=[-7.25,-2.15,2.95,8.05];
const cottageRows=[3.65,9.05];
const cottageColors=[
 ['#c88d78','#f0d8ca'],['#829eaf','#d9e5e9'],
 ['#8b9e72','#e0e6cf'],['#b39a65','#eee3c4'],
 ['#9c86ad','#e6ddef'],['#bd8c91','#efdadd'],
 ['#719c96','#d8e8e2'],['#a58d76','#e9dfd2']
];
const sleepers={0:'Backend',2:'Quảng cáo',6:'CSKH'};
const SLEEPERS=[];

paving(-11,-9.6,1.3,11.91,true);
// Outdoor connecting paths along the fronts of both cottage rows.
for(const cz of cottageRows){
 const front=cz+cottageD/2;
 paving(-9.6,10.35,front+.03,front+1.08,true);
}

const sleepingBeds=[];
cottageRows.forEach((cz,row)=>cottageX.forEach((cx,col)=>{
 const idx=row*4+col,[accent,wall]=cottageColors[idx];
 const x0=cx-cottageW/2,x1=cx+cottageW/2,z0=cz-cottageD/2,z1=cz+cottageD/2;
 rb(cottageW+.24,.25,cottageD+.24,M('#cbb99c'),cx,.075,cz,world,.05);
 rb(cottageW,.08,cottageD,M('#eadcc3'),cx,FY-.04,cz,world,.02);

 const id='cottage-'+(idx+1);
 door(id,'x',z1,cx,accent,-1);
 wallX(x0,x1,z0,1.45,wall);
 wallZ(z0,z1,x0,1.15,wall);
 wallZ(z0,z1,x1,.43,wall);
 boundary('x',z1,x0,x1,.43,wall,[id]);

 // Open gable outline at the back wall; no roof covering the beds.
 const shape=new THREE.Shape();
 shape.moveTo(-cottageW/2,0);shape.lineTo(0,.65);shape.lineTo(cottageW/2,0);shape.closePath();
 const gable=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}),M(wall));
 gable.position.set(cx,FY+1.45,z0-.06);world.add(gable);
 for(const s of [-1,1]){
   const beam=rb(Math.hypot(cottageW/2,.65)+.12,.10,.20,M(accent),cx+s*cottageW/4,FY+1.45+.325,z0,world,.02);
   beam.rotation.z=-s*Math.atan2(.65,cottageW/2);
 }

 function bedBoxGlobal(w,h,d,m,x,y,z,parent,r){
 const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
 o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}
for(let j=0;j<2;j++){
   const bx=cx+(j===0?-1.12:1.12),bz=cz-.35;
   const bed=new THREE.Group();bed.position.set(bx,FY,bz);world.add(bed);
   bedBoxGlobal(1.40,.25,2.25,wood,0,.25,0,bed,.05);
   bedBoxGlobal(1.48,.85,.12,M(accent),0,.48,-1.12,bed,.04);
   bedBoxGlobal(1.40,.40,.10,wood,0,.28,1.12,bed,.03);
   bedBoxGlobal(1.30,.16,2.12,M('#fff9ed',{roughness:1}),0,.45,0,bed,.07);
   bedBoxGlobal(.96,.13,.43,M('#fffdf7',{roughness:1}),0,.59,-.74,bed,.06);
   const who=j===0?sleepers[idx]:null;
   if(who){
     const g=new THREE.Group();g.position.set(bx,FY+.53,bz);world.add(g);
     const b=createUpgradedBot(THREE,{style:'robot_mini',accent:'#2563EB',crown:false,plumbob:false});
     b.root.scale.setScalar(.55);g.add(b.root);
     SLEEPERS.push({b,g,name:who,platform:'Grok',sleep:true,bed,bx,bz});
   }else{
     bedBoxGlobal(1.32,.12,1.40,M(accent,{roughness:1}),0,.57,.32,bed,.05);
     bedBoxGlobal(1.32,.08,.20,M('#f3ead9',{roughness:1}),0,.64,-.36,bed,.03);
   }
   sleepingBeds.push(idx);
 }
 // Shared bedside table and lamp between the beds.
 rb(.48,.48,.43,wood,cx,FY+.24,z0+.39,world,.04);
 cyl(.07,.09,.20,M('#fff0cc',{emissive:'#e9c98e',emissiveIntensity:.3}),cx,FY+.60,z0+.39,world,12);

 // Small bedside rug near the entrance, leaving the door passage clear.
 flat(.90,1.05,cx,z1-.62,M(wall),FY+.018);
 plaqueAt('Nhà '+(idx+1),cx,1.17,z0+.13,1.05,.34,accent,0);
 plant(x0+.30,z1-.33,.52);
 // Garden shrubs between cottages.
 if(col<3){
   const gx=cx+2.55;
   for(const dz of [-.9,.7]){
     const sh=new THREE.Mesh(new THREE.SphereGeometry(.25,12,8),M('#789e5c',{roughness:1}));
     sh.scale.set(.9,.8,1.15);sh.position.set(gx,.22,cz+dz);sh.castShadow=true;world.add(sh);
   }
 }
}));
hangSign(-4.7,1.62,'Ký túc xá','#6b5a3e',.55,2.65,0);
// Ground posts for the dormitory sign.
SIGNS[SIGNS.length-1].g.children[0].children.forEach(()=>{});
{
 const sg=SIGNS[SIGNS.length-1].g;
 // Remove ceiling suspension rods from this outdoor freestanding sign.
 const bd=sg.children[0];
 bd.children.filter(o=>o.geometry&&o.geometry.type==='CylinderGeometry').forEach(o=>bd.remove(o));
 for(const sx of [-.72,.72])cyl(.045,.045,2.40,woodDk,sx,1.20,0,sg,10);
}

for(const [key,r] of Object.entries(rooms)){
 const positions={
  finance:[-6.8,-11.88,2.85],
  meeting:[.5,-11.88,2.85],
  vault:[8,-11.88,2.85],
  lounge:[-1.5,-4.88,2.35],
  lift:[9.25,-4.88,2.35]
 };
 const [x,z,y]=positions[key];
 hangSign(x,z,r.name,r.accent,.68,y,0);
}

return {world, BOTS, queue, SIGNS, SLEEPERS, DOORS};
}
