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
  const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(12,12);
  return t;
}

// ---------- room ----------

// ---------- cluster 2: plan v3 relative arrangement ----------
await document.fonts.load('700 110px "Be Vietnam Pro"');
const RW=16.8; let RD=14.4; const  WH=2.3, WT=.18, FY=.26;
const foundation=rb(RW+.8,.3,RD+.8,M('#cdbfa6'),0,.05,0,world,.06);
const floorT=woodTex();floorT.repeat.set(RW/6,RD/6);
const floor=new THREE.Mesh(new THREE.BoxGeometry(RW,.12,RD),new THREE.MeshStandardMaterial({map:floorT,roughness:.55}));
floor.position.y=.2;floor.receiveShadow=true;world.add(floor);
const wallM=M('#f1e6d2',{roughness:.9}),wallTopM=M('#fbf5e8'),trimM=M('#b58a5c',{roughness:.6});

const rooms={
 dir:{name:'Phòng Giám đốc',x0:-8.4,x1:-2.8,z0:-7.2,z1:-.45,accent:'#895078',floor:'#e5c9d9',rug:'#cda6bd',wall:'#e8c4d7'},
 prompt:{name:'Viết prompt',x0:-2.8,x1:2.8,z0:-7.2,z1:-.45,accent:'#b88724',floor:'#f0dda6',rug:'#e5c77e',wall:'#f1dfa9'},
 qa:{name:'QA',x0:2.8,x1:8.4,z0:-7.2,z1:-.45,accent:'#267eaa',floor:'#bdd8e8',rug:'#a1c5da',wall:'#bddae9'},
 tools:{name:'Phòng công cụ',x0:-8.4,x1:2.3,z0:.45,z1:7.2,accent:'#548b4b',floor:'#cdddb6',rug:'#b3cc9b',wall:'#c7ddb5'},
 project:{name:'Bàn dự án chung',x0:2.3,x1:8.4,z0:.45,z1:7.2,accent:'#c8684b',floor:'#edc8b4',rug:'#dda992',wall:'#ebc5b1'}
};
// Compact paved corridor replaces the intervening work room.
const corridor=rb(RW,.025,.9,M('#e8dfcd'),0,FY+.015,0,world,.01);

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
const DOOR_W=1.22;
const doors={dir:-3.65,prompt:1.30,qa:3.53,tools:-.95,project:7.45};
function doorway(key,r,x,z){
 const inward=(key==='tools'||key==='project')?1:-1;
 const h=1.90,frame=M('#a87548',{roughness:.6}),accent=M(r.accent,{roughness:.6});
 for(const side of [-1,1]){
  rb(.13,h,.27,frame,x+side*(DOOR_W/2+.065),FY+h/2,z,world,.02);
  rb(.18,.10,.31,accent,x+side*(DOOR_W/2+.065),FY+.05,z,world,.015);
 }
 rb(DOOR_W+.39,.14,.29,frame,x,FY+h+.035,z,world,.02);
 rb(DOOR_W+.42,.05,.31,accent,x,FY+h+.13,z,world,.012);
 // Two open leaves fold inward beside the jambs, leaving the whole opening clear.
 for(const side of [-1,1]){
  const hinge=new THREE.Group();hinge.userData.doorLeaf=true;
  hinge.position.set(x+side*(DOOR_W/2+.015),FY,z+inward*.10);
  world.add(hinge);
  const len=.58;
  rb(.075,1.72,len,M('#c79560',{roughness:.55}),0,.88,inward*len/2,hinge,.018);
  for(const yy of [.48,1.25])rb(.095,.55,len-.16,accent,0,yy,inward*len/2,hinge,.018);
  cyl(.035,.035,.15,M('#e3c17d',{metalness:.4}),0,.91,inward*(len-.10),hinge,12).rotation.z=Math.PI/2;
 }
 const threshold=rb(DOOR_W,.025,.55,trimM,x,FY+.035,z,world,.008);
 threshold.castShadow=false;
}
for(const [key,r] of Object.entries(rooms)){
 const w=r.x1-r.x0,d=r.z1-r.z0,cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2;
 r.cx=cx;r.cz=cz;
 const ft=woodTex();ft.repeat.set(w/6,d/6);
 const base=new THREE.Mesh(new THREE.PlaneGeometry(w,d),M(r.floor,{roughness:.75}));
 base.rotation.x=-Math.PI/2;base.position.set(cx,FY+.004,cz);base.receiveShadow=true;world.add(base);
 const pl=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({map:ft,transparent:true,opacity:.23,depthWrite:false,roughness:.7}));
 pl.rotation.x=-Math.PI/2;pl.position.set(cx,FY+.009,cz);pl.receiveShadow=true;world.add(pl);
 const lower=key==='tools'||key==='project';
 const backH=lower?1.65:WH;
 const door=doors[key],l=door-DOOR_W/2,rr=door+DOOR_W/2;
 if(lower){
  // Cutaway walls reveal the corridor; full-height sections remain behind mounted boards.
  const keep=key==='tools'?[-4.2,-2.0]:[3.9,6.8];
  const cuts=[r.x0,l,rr,r.x1,...keep].sort((a,b)=>a-b);
  for(let i=0;i<cuts.length-1;i++){
   const a=cuts[i],b=cuts[i+1],mid=(a+b)/2;
   if(mid>l&&mid<rr)continue;
   wallX(a,b,r.z0,(mid>keep[0]&&mid<keep[1])?backH:.55,r.wall);
  }
 }else wallX(r.x0,r.x1,r.z0,backH,r.wall);
 for(const [a,b] of (lower?[[r.x0,l],[rr,r.x1]]:[[r.x0,r.x1]])){
  rb(b-a,.13,.04,M(r.accent),(a+b)/2,FY+.075,r.z0+.11,world,.01);
 }
 if(key==='dir'||key==='tools')wallZ(r.z0,r.z1,r.x0,key==='dir'?WH:1.65,r.wall);
 else wallZ(r.z0,r.z1,r.x0,.85,r.wall);
 if(lower)wallX(r.x0,r.x1,r.z1,.43,r.wall);
 else{wallX(r.x0,l,r.z1,.43,r.wall);wallX(rr,r.x1,r.z1,.43,r.wall);}
 doorway(key,r,door,lower?r.z0:r.z1);
 if(key==='qa'||key==='project')wallZ(r.z0,r.z1,r.x1,.43,r.wall);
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

// Director
{
 const r=rooms.dir,x=r.cx,z=r.z0;
 rug(x-.15,z+3.0,4.5,4.6,r.rug);
 const d=station(x-.45,z+1.65,'tira bot tele',r.accent,'chart',2.45);
 d.children[0].material=M('#8d5e45',{roughness:.5});
 const tr=new THREE.Group();tr.position.set(.78,.80,.02);d.add(tr);
 rb(.57,.035,.43,M('#c9a45d',{metalness:.25}),0,0,0,tr,.015);
 for(const sx of [-1,1])rb(.035,.15,.43,M('#b58b48'),sx*.28,.07,0,tr,.012);
 rb(.57,.15,.035,M('#b58b48'),0,.07,-.20,tr,.012);
 papers(0,.04,0,4,'#f4d5df',tr);
 plaque(d,'TRÌNH DUYỆT',.78,.87,.245,.57,.17,r.accent);
 cyl(.07,.09,.05,dark,-.95,.82,.17,d);cyl(.035,.035,.12,M('#a44e69'),-.95,.89,.17,d);
 monitor(d,-.78,.8,-.18,'code',r.accent,.25,.7);
 bookshelf(x+1.65,z+.38,r.accent,1.45);
 board(x-.65,1.48,z+.13,2.3,1.05,r.accent,'approval');
 sofa(x-1.0,z+5.65,'#985f87',0,2.05);
 cyl(.46,.46,.07,wood,x-1.0,FY+.43,z+4.55,world,32);
 cyl(.07,.12,.4,woodDk,x-1.0,FY+.21,z+4.55,world);
 cyl(.065,.055,.1,M('#fffaf0'),x-1.0,FY+.51,z+4.55,world,12);
 plant(r.x0+.5,z+.65,1.1);plant(r.x0+.48,z+3.65,.9);
}
// Prompt writing
{
 const r=rooms.prompt,x=r.cx,z=r.z0;
 rug(x,z+3.2,4.5,4.8,r.rug);
 const d=station(x-.65,z+3.25,'Prompt',r.accent,'content',2.15);
 papers(-.76,.81,.13,7,'#e1b85c',d);papers(.77,.81,-.13,5,'#c99535',d);
 rb(.32,.025,.40,M('#d4a64b'),.72,.81,.22,d,.01);
 board(x-.75,1.43,z+.13,2.65,1.25,r.accent,'prompt');
 bookshelf(x+1.75,z+.38,r.accent,1.45);
 // freestanding second whiteboard
 const wb=board(r.x1-.65,1.30,z+3.0,1.85,1.12,r.accent,'prompt');wb.rotation.y=-Math.PI/2;
 for(const dz of [-.75,.75])rb(.06,1.5,.06,woodDk,r.x1-.68,FY+.75,z+3+dz,world,.015);
 const t=table(x-.55,z+5.65,1.8,.85);
 papers(-.45,.82,0,9,'#c99535',t);papers(.1,.82,.05,6,'#668b9a',t);
 for(let i=0;i<3;i++){const b=rb(.42,.10,.32,M(['#c8684b','#548b4b','#895078'][i]),.57,.87+i*.1,-.02,t,.015);b.rotation.y=i*.12;}
 rb(.85,.85,.65,M('#d8bd83'),r.x0+.65,FY+.425,z+.65,world,.04);
 rb(.65,.16,.48,M('#eee8d9'),r.x0+.65,FY+.94,z+.65,world,.04);
 papers(r.x0+.65,FY+1.03,z+.63,2);
 plant(r.x0+.5,z+6.05,.95);plant(r.x1-.5,z+6.05,.8);
}
// QA
{
 const r=rooms.qa,x=r.cx,z=r.z0;
 rug(x,z+3.2,4.6,4.8,r.rug);
 const d=station(x-.85,z+1.55,'QA',r.accent,'code',2.05);
 d.children.filter(o=>o.isGroup).forEach(o=>o.visible=false);
 monitor(d,-.43,.8,-.2,'code',r.accent,.15,.9);
 monitor(d,.43,.8,-.2,'chart',r.accent,-.15,.9);
 board(x-.85,1.45,z+.13,2.2,1.15,r.accent,'check');
 board(x+1.55,1.45,z+.13,1.95,1.15,r.accent,'test');
 const bench=table(x+.40,z+5.15,3.65,1.0,'#edf0e9');
 // inspection equipment
 rb(1.0,.07,.65,M('#315c70'),-.95,.85,0,bench,.025);
 rb(.72,.025,.43,M('#4f9b78'),-.95,.90,0,bench,.01);
 for(let i=0;i<4;i++){rb(.12,.06,.13,dark,-1.2+i*.16,.95,0,bench,.01);cyl(.025,.025,.04,M(i%2?'#e5b85c':'#d9d5c9'),-1.2+i*.16,.94,.13,bench,10);}
 cyl(.18,.20,.05,dark,.15,.84,.0,bench);
 cyl(.025,.025,.55,M('#59636a'),.15,.84+.27,-.15,bench);
 const lens=new THREE.Mesh(new THREE.TorusGeometry(.20,.035,10,32),M(r.accent));lens.position.set(.15,1.40,-.02);lens.rotation.x=-.8;bench.add(lens);
 rb(.48,.035,.60,M('#9c704b'),.85,.83,.02,bench,.015);
 rb(.41,.012,.50,M('#fffaf0'),.85,.855,.02,bench,.005);
 rb(.17,.03,.08,M('#777'),.85,.87,-.24,bench,.01);
 for(let i=0;i<4;i++)rb(.25,.008,.022,M(r.accent),.87,.865,-.12+i*.10,bench,.002);
 for(let i=0;i<2;i++){rb(.43,.23,.5,M(i?'#d97862':'#65a47b'),1.48,.93,-.28+i*.55,bench,.035);}
 chair(x+.40,z+6.1,r.accent,0);
 // test screen rack
 const rack=new THREE.Group();rack.position.set(r.x1-.65,FY,z+1.3);world.add(rack);
 rb(.65,1.35,.55,M('#405565'),0,.675,0,rack,.04);
 for(let i=0;i<4;i++){rb(.51,.22,.025,dark,0,.25+i*.28,.29,rack,.01);rb(.12,.035,.015,M('#8de0b0',{emissive:'#62c99b',emissiveIntensity:.7}),-.12,.25+i*.28,.31,rack,.005);}
 const stand=board(r.x1-.55,1.28,z+3.3,1.35,.9,r.accent,'test');stand.rotation.y=-Math.PI/2;
 rb(.07,1.1,.07,dark,r.x1-.58,FY+.55,z+3.3,world,.015);
 plant(r.x0+.48,z+.65,.9);plant(r.x1-.43,z+6.15,.9);
}

// Tools: seven individual pedestals and OpenRouter drafting desk.
function iconTex(name){
 return canvasTex(256,256,(c,W,H)=>{
 c.fillStyle='#fffdf7';c.fillRect(0,0,W,H);
 c.lineJoin='round';c.lineCap='round';
 const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 const txt=(s,col,size=130)=>{c.fillStyle=col;c.font='700 '+size+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,128,132);};
 if(name==='Gmail'){
  c.fillStyle='#fff';c.fillRect(40,62,176,136);
  c.fillStyle='#4285f4';c.fillRect(40,75,34,123);c.fillStyle='#34a853';c.fillRect(182,75,34,123);
  c.fillStyle='#fbbc04';c.fillRect(182,68,34,40);c.fillStyle='#c5221f';c.fillRect(40,68,34,40);
  c.strokeStyle='#ea4335';c.lineWidth=29;c.beginPath();c.moveTo(53,76);c.lineTo(128,137);c.lineTo(203,76);c.stroke();
 }else if(name==='Google Drive'){
  poly([[99,39],[157,39],[226,159],[168,159]],'#fbbc05');
  poly([[99,39],[128,89],[88,159],[30,159]],'#34a853');
  poly([[30,159],[59,210],[197,210],[226,159]],'#4285f4');
 }else if(name==='Lịch Google'){
  c.fillStyle='#4285f4';c.fillRect(45,43,166,170);c.fillStyle='#fff';c.fillRect(67,85,122,105);
  c.fillStyle='#34a853';c.fillRect(45,190,34,23);c.fillStyle='#fbbc04';c.fillRect(189,85,22,42);c.fillStyle='#ea4335';c.fillRect(177,177,34,36);
  c.fillStyle='#4285f4';c.font='700 78px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('31',128,139);
 }else if(name==='Switchboard'){
  c.strokeStyle='#7654c7';c.lineWidth=17;
  for(const [y,k] of [[65,94],[128,162],[191,112]]){c.beginPath();c.moveTo(43,y);c.lineTo(213,y);c.stroke();c.fillStyle='#fffdf7';c.beginPath();c.arc(k,y,23,0,7);c.fill();c.stroke();}
 }else if(name==='X'){
  c.fillStyle='#171719';c.beginPath();c.arc(128,128,94,0,Math.PI*2);c.fill();
  c.strokeStyle='#fff';c.lineWidth=15;c.beginPath();c.moveTo(77,72);c.lineTo(108,72);c.lineTo(181,181);c.lineTo(150,181);c.closePath();c.stroke();
  c.beginPath();c.moveTo(176,72);c.lineTo(80,183);c.stroke();
 }else if(name==='Canva'){
  const gr=c.createLinearGradient(40,30,210,220);gr.addColorStop(0,'#00c4cc');gr.addColorStop(1,'#7656ed');c.fillStyle=gr;c.beginPath();c.arc(128,128,96,0,7);c.fill();
  c.fillStyle='#fff';c.font='italic 700 65px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('Canva',128,132);
 }else if(name==='GitHub'){
  c.fillStyle='#24292f';c.beginPath();c.arc(128,128,94,0,7);c.fill();
  c.fillStyle='#fff';poly([[73,112],[69,64],[105,83],[128,78],[152,83],[187,64],[184,116]],'#fff');
  c.beginPath();c.ellipse(128,126,61,53,0,0,7);c.fill();
  c.fillStyle='#24292f';c.beginPath();c.ellipse(108,124,7,12,0,0,7);c.ellipse(149,124,7,12,0,0,7);c.fill();
  c.fillStyle='#fff';c.fillRect(111,159,36,53);
  c.strokeStyle='#fff';c.lineWidth=14;c.beginPath();c.moveTo(114,190);c.quadraticCurveTo(82,197,77,172);c.stroke();
 } else {txt(name.trim().slice(0,2).toUpperCase(),'#365c50',110);}
 });
}
{
 const r=rooms.tools,z=r.z0;
 rug(-3.05,z+3.0,9.65,5.5,r.rug);
 const tools=[['Gmail','#d95345'],['Google Drive','#4285d4'],['Lịch Google','#4285d4'],['Switchboard','#7654c7'],['X','#24292f'],['Canva','#14a6b5'],['GitHub','#24292f']];
 // Every entry creates one pedestal. Additional tools fill the same compact grid.
 const TOOL_GRID={columns:6,startX:-7.62,startZ:z+.92,stepX:.96,stepZ:1.30};
 const toolScale=1/Math.sqrt(3);
 function buildToolPedestals(list){
  return list.map(([name,col],i)=>{
   const colIndex=i%TOOL_GRID.columns,rowIndex=Math.floor(i/TOOL_GRID.columns);
   const x=TOOL_GRID.startX+colIndex*TOOL_GRID.stepX;
   const zz=TOOL_GRID.startZ+rowIndex*TOOL_GRID.stepZ;
   const g=new THREE.Group();g.name='tool:'+name;g.position.set(x,FY,zz);
   g.scale.set(toolScale,.68,toolScale);world.add(g);
   rb(1.25,.12,1.05,M(col),0,.08,0,g,.04);
   rb(.99,.70,.80,M('#f6f0e3'),0,.48,0,g,.08);
   rb(1.25,.12,1.05,M('#fffaf0'),0,.89,0,g,.04);
   rb(1.08,.035,.89,M(col),0,.965,0,g,.015);
   rb(.98,.98,.09,M(col),0,1.52,-.05,g,.10);
   const it=iconTex(name);
   const f=new THREE.Mesh(new THREE.PlaneGeometry(.86,.86),new THREE.MeshBasicMaterial({map:it,toneMapped:false}));
   f.position.set(0,1.52,.001);g.add(f);
   const back=new THREE.Mesh(new THREE.PlaneGeometry(.86,.86),new THREE.MeshBasicMaterial({map:it,toneMapped:false}));
   back.position.set(0,1.52,-.101);back.rotation.y=Math.PI;g.add(back);
   rb(.12,.12,.12,M(col),0,1.02,-.05,g,.02);
   plaque(g,name,0,.64,.425,1.22,.36,col,0);
   return g;
  });
 }
 const toolPedestals=buildToolPedestals(tools);
 window.__tools=toolPedestals.map(g=>({name:g.name,position:g.position.toArray(),scale:g.scale.toArray()}));
 const d=station(1.05,z+4.45,'Soạn thảo',r.accent,'content',1.95,'OR');
 papers(-.68,.81,.1,4,'#9ab98a',d);
 plaque(d,'OpenRouter',0,.55,.445,1.25,.29,r.accent);
 // right-side storage and network board
 board(-3.1,1.0,z+.13,2.0,.91,r.accent,'network');
 const cab=new THREE.Group();cab.position.set(1.0,FY,z+.55);world.add(cab);
 rb(1.65,1.05,.65,M('#719b66'),0,.525,0,cab,.04);
 for(let i=0;i<3;i++){rb(1.5,.035,.68,M('#e3ead6'),0,.08+i*.34,0,cab,.01);}
 rb(.65,.12,.43,M('#fffaf0'),-.3,1.12,0,cab,.03);
 for(const sx of [-.22,0,.22])rb(.025,.25,.025,dark,sx+.35,1.30,-.1,cab,.005);
 plant(r.x0+.48,z+6.15,.95);plant(-3.1,z+5.9,.85);
 // small tech cart
 const cart=table(1.0,z+1.0,.01,.01);world.remove(cart);
}

// Shared project room: two collaboration tables.
{
 const r=rooms.project,x=r.cx,z=r.z0;
 rug(x,z+3.35,5.45,5.9,r.rug);
 board(x,1.0,z+.13,2.65,.91,r.accent,'kanban');
 [z+1.85,z+4.95].forEach((zz,j)=>{
   const t=table(x,zz,2.65,1.12,j?'#e6bd8e':'#f0d1a8');
   sofa(x,zz-1.02,r.accent,Math.PI,2.65);
   sofa(x,zz+1.02,r.accent,0,2.65);
   laptop(t,-.65,.82,-.23,Math.PI);
   laptop(t,.65,.82,.23,0);
   papers(-.62,.82,.22,3,'#e7b49b',t);
   papers(.65,.82,-.23,3,'#8dabc0',t);
   cyl(.13,.10,.18,M('#f4efe6'),0,.91,0,t,16);
   const leaf=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),M('#659c55'));leaf.position.set(0,1.08,0);t.add(leaf);
 });
 plant(r.x0+.45,z+.65,.85);plant(r.x1-.45,z+6.15,.95);
}


// Widen the shared corridor while preserving the layout inside each room.
{
 const extra=.60;
 for(const o of world.children){
  if(o.position.z>=.30)o.position.z+=extra;
 }
 for(const key of ['tools','project']){
  rooms[key].z0+=extra;rooms[key].z1+=extra;rooms[key].cz+=extra;
 }
 foundation.scale.z=(RD+extra+.8)/(RD+.8);
 foundation.position.z=extra/2;
 floor.scale.z=(RD+extra)/RD;floor.position.z=extra/2;
 floorT.repeat.y=(RD+extra)/6;
 RD+=extra;

 const cz=-.45+(.9+extra)/2,cd=.9+extra;
 corridor.scale.z=cd/.9;corridor.position.z=cz;
 corridor.material=M('#f3ead6',{roughness:.8});
 const tileA=M('#f5ecd9',{roughness:.85}),tileB=M('#e9dec7',{roughness:.85});
 const edge=M('#bba17c',{roughness:.8});
 function flat(w,d,m,x,z,y=FY+.035){
  const o=rb(w,.018,d,m,x,y,z,world,.004);o.castShadow=false;return o;
 }
 const n=24,tw=RW/n;
 for(let i=0;i<n;i++)for(let j=0;j<2;j++){
  flat(tw-.035,cd/2-.10,(i+j)%2?tileA:tileB,-RW/2+(i+.5)*tw,-.45+cd/4+j*cd/2);
 }
 for(const z of [-.43,-.45+cd-.02+0])flat(RW,.055,edge,0,z,FY+.038);

 // Left end is closed; right end opens to the outside as the corridor entrance.
 wallZ(-.45,-.45+cd,-8.4,.85);

 for(const [key,r] of Object.entries(rooms)){
  const lower=key==='tools'||key==='project';
  const dirIn=lower?1:-1,doorZ=lower?r.z0:r.z1,x=doors[key];
  const depth={dir:2.15,prompt:2.25,qa:2.05,tools:1.65,project:4.75}[key];
  flat(1.12,depth+.18,tileA,x,doorZ+dirIn*(depth/2-.02),FY+.032);
  const threshold=rb(DOOR_W,.018,.16,M(r.accent),x,FY+.046,doorZ,world,.004);
  threshold.castShadow=false;
 }
 // Small entry landing outside the right end of the corridor.
 const landing=rb(.48,.20,cd,M('#cdbfa6'),RW/2+.24,.10,cz,world,.035);
 landing.receiveShadow=true;
}

for(const [key,r] of Object.entries(rooms)){
 const lower=key==='tools'||key==='project';
 const sx=lower?r.cx:r.cx+.05;
 hangSign(sx+(key==='dir'?1.05:0),r.z0+.13,r.name,r.accent,.68,lower?2.25:(key==='dir'?3.55:2.85),0);
}
const SLEEPERS=[];return {world, BOTS, queue, SIGNS, SLEEPERS};
}
