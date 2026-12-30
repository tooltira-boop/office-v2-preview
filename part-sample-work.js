import * as THREE from './vendor/three.module.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { createUpgradedBot } from './botRig.js';
export async function build(){
const SLEEPERS=[];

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
// room local coords: x across (teams left->right), z depth (back wall at -D/2)
const RW = 18, RD = 7.2, WH = 2.3, WT = 0.22;

// foundation
rb(RW+1.0, 0.3, RD+1.0, M('#cdbfa6'), 0, 0.05, 0, world, 0.06);
const floorT = woodTex(); floorT.repeat.set(RW/6, RD/6);
const floor = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.12, RD), new THREE.MeshStandardMaterial({map:floorT, roughness:0.55}));
floor.position.y = 0.2; floor.receiveShadow = true; world.add(floor);
const FY = 0.26;

const wallM = M('#f1e6d2', {roughness:0.9});
const wallTopM = M('#fbf5e8');
const trimM = M('#b58a5c', {roughness:0.6});
// back wall
rb(RW+WT, WH, WT, wallM, 0, FY+WH/2, -RD/2-WT/2, world, 0.03);
rb(RW+WT+0.06, 0.08, WT+0.06, wallTopM, 0, FY+WH+0.02, -RD/2-WT/2, world, 0.02);
rb(RW+WT, 0.16, 0.05, trimM, 0, FY+0.08, -RD/2+0.02, world, 0.01);
// left wall
rb(WT, WH, RD+WT, wallM, -RW/2-WT/2, FY+WH/2, 0, world, 0.03);
rb(WT+0.06, 0.08, RD+WT+0.06, wallTopM, -RW/2-WT/2, FY+WH+0.02, 0, world, 0.02);
// front low wall (cutaway, low so interior visible), with central entrance
const FH = 0.55;
for(const [a,b] of [[-RW/2-WT/2,-.7],[.7,RW/2+WT/2]]){
 rb(b-a,FH,WT,wallM,(a+b)/2,FY+FH/2,RD/2+WT/2,world,.03);
 rb(b-a,.06,WT+.06,wallTopM,(a+b)/2,FY+FH+.02,RD/2+WT/2,world,.02);
}
// right wall low cutaway too
rb(WT, FH, RD+WT, wallM, RW/2+WT/2, FY+FH/2, 0, world, 0.03);
rb(WT+0.06, 0.06, RD+WT+0.06, wallTopM, RW/2+WT/2, FY+FH+0.02, 0, world, 0.02);

// windows on back wall
function windowPane(x){
  const g = new THREE.Group(); g.position.set(x, FY+1.45, -RD/2+0.01); world.add(g);
  rb(1.7, 1.05, 0.06, M('#f7f1e4'), 0, 0, 0, g, 0.02);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.86), new THREE.MeshStandardMaterial({color:'#cfe6ef', emissive:'#bcd9e6', emissiveIntensity:0.35, roughness:0.1}));
  glass.position.z = 0.035; g.add(glass);
  rb(0.04, 0.86, 0.03, M('#f7f1e4'), 0, 0, 0.04, g, 0.005);
  rb(1.5, 0.04, 0.03, M('#f7f1e4'), 0, 0, 0.04, g, 0.005);
}
[-6.2, 0, 6.2].forEach(windowPane);

// ---------- furniture ----------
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

// team zones: x ranges
const teams = [
  {key:'tech', name:'Đội Kỹ thuật', accent:'#3b6ea5', x0:-9, x1:-2.6, desks:[-7.6,-5.8,-4.0], bots:['Code','FE 3D',null], rug:'#c9d6e6'},
  {key:'content', name:'Đội Nội dung', accent:'#c9822f', x0:-2.6, x1:2.6, desks:[-1.25,1.25], bots:['Nội dung',null], rug:'#efd9b8'},
  {key:'biz', name:'Đội Kinh doanh', accent:'#4f8a5b', x0:2.6, x1:9, desks:[3.55,5.0,6.45], bots:['GĐ KD','MiniApp',null], rug:'#cfe0c4'},
];
const CHAIRS = new Map();
const DZ = -1.55; // desk z
teams.forEach(t=>{
  rug((t.x0+t.x1)/2, -0.4, t.x1-t.x0-0.5, 4.6, t.rug);
  t.desks.forEach((x,i)=>{
    const d = desk(x, DZ, t.key==='content'?1.9:1.55);
    if (t.key==='tech'){ monitor(d,-0.36,0.8,-0.18,'code',t.accent,0.18,0.92); monitor(d,0.36,0.8,-0.18,'code',t.accent,-0.18,0.92); }
    else if (t.key==='content'){ monitor(d,0,0.8,-0.2,'content',t.accent,0,1.1); }
    else { monitor(d,0,0.8,-0.2,'chart',t.accent,0,1.0); }
    CHAIRS.set(x, chair(x, DZ+1.0, t.accent, 0));
  });
});

// low partitions between teams
function partition(x){
  const g = new THREE.Group(); g.position.set(x, FY, 0); world.add(g);
  // Main passage along the front aisle and a second passage behind the desks.
  for(const [a,b] of [[-RD/2+.3,-3.0],[-1.75,2.0],[3.3,RD/2-.3]]){
    const len=b-a,mid=(a+b)/2;
    rb(.1,.85,len,M('#e7dcc6',{roughness:.8}),0,.47,mid,g,.03);
    const glass=new THREE.Mesh(new THREE.BoxGeometry(.04,.32,len-.1),new THREE.MeshPhysicalMaterial({color:'#d6ecec',transparent:true,opacity:.35,roughness:.05}));
    glass.position.set(0,1.05,mid);g.add(glass);
    rb(.14,.06,len+.02,trimM,0,1.23,mid,g,.02);
    for(const zz of [a,b])rb(.16,1.26,.12,trimM,0,.63,zz,g,.03);
  }
}

function framedDoor(x,z,width,accent,ry=0){
 const d=new THREE.Group();d.position.set(x,FY,z);d.rotation.y=ry;world.add(d);
 const h=1.90,frame=M('#a87548',{roughness:.6}),ac=M(accent,{roughness:.6});
 for(const side of [-1,1]){
   rb(.13,h,.27,frame,side*(width/2+.065),h/2,0,d,.02);
   rb(.18,.10,.31,ac,side*(width/2+.065),.05,0,d,.015);
   const hinge=new THREE.Group();hinge.userData.doorLeaf=true;hinge.position.set(side*(width/2+.015),0,-.10);d.add(hinge);
   const len=width/2-.03;
   rb(.075,1.72,len,M('#c79560',{roughness:.55}),0,.88,-len/2,hinge,.018);
   for(const yy of [.48,1.25])rb(.095,.55,len-.16,ac,0,yy,-len/2,hinge,.018);
   cyl(.035,.035,.15,M('#e3c17d',{metalness:.4}),0,.91,-(len-.10),hinge,12).rotation.z=Math.PI/2;
 }
 rb(width+.39,.14,.29,frame,0,h+.035,0,d,.02);
 rb(width+.42,.05,.31,ac,0,h+.13,0,d,.012);
 const th=rb(width,.025,.55,trimM,0,.035,0,d,.008);th.castShadow=false;
}
framedDoor(0,RD/2+WT/2,1.4,'#6b5a3e',0);
for(const x of [-2.6,2.6]){
 // Openings between teams along the shared front aisle.
 const g=new THREE.Group();g.position.set(x,FY,2.65);world.add(g);
 for(const side of [-1,1])rb(.18,1.65,.12,M('#a87548'),0,.825,side*.65,g,.02);
 rb(.20,.12,1.44,M('#a87548'),0,1.68,0,g,.02);
}
function aisle(w,d,x,z,color='#f3ead6'){
 const o=rb(w,.018,d,M(color,{roughness:.85}),x,FY+.025,z,world,.004);o.castShadow=false;
}
aisle(14.6,1.18,-.3,2.65);
aisle(1.4,1.0,0,3.25);
// Outside landing for the main entrance.
rb(1.85,.20,.72,M('#cdbfa6'),0,.10,RD/2+.55,world,.04);
partition(-2.6); partition(2.6);

// ---------- team props ----------
// tech: server rack + shelf with devices
{
  const g = new THREE.Group(); g.position.set(-8.45, FY, -2.75); world.add(g);
  rb(0.9, 1.9, 0.8, M('#2f3842',{roughness:0.5}), 0, 0.95, 0, g, 0.04);
  for (let i=0;i<8;i++){ rb(0.76, 0.16, 0.02, M('#3d4854'), 0, 0.22+i*0.21, 0.41, g, 0.01);
    for (let k=0;k<3;k++){ const led = new THREE.Mesh(new THREE.SphereGeometry(0.018,8,6), new THREE.MeshStandardMaterial({color:'#9ff0c8', emissive: k===2?'#ffd27f':'#5fe0a0', emissiveIntensity:1.2})); led.position.set(-0.28+k*0.07, 0.22+i*0.21, 0.43); g.add(led);} }
  plant(-8.4, 2.6, 1.0);
}
// content: ring light + camera on tripod, moodboard on back wall
{
  const g = new THREE.Group(); g.position.set(2.0, FY, 1.6); world.add(g);
  cyl(0.025,0.025,1.3, M('#2c3136',{metalness:0.4}), 0, 0.65, 0, g, 10);
  for (let i=0;i<3;i++){ const a=i/3*Math.PI*2; const leg = rb(0.45,0.03,0.03, M('#2c3136'), Math.sin(a)*0.2, 0.05, Math.cos(a)*0.2, g, 0.01); leg.rotation.y=a+Math.PI/2; }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 12, 40), new THREE.MeshStandardMaterial({color:'#fff8ea', emissive:'#fff1d0', emissiveIntensity:1.1}));
  ring.position.set(0, 1.55, 0); ring.castShadow=true; g.add(ring);
  rb(0.22, 0.16, 0.14, dark, 0, 1.55, 0.0, g, 0.03); // phone/camera in ring
  // camera on tripod
  const c = new THREE.Group(); c.position.set(-2.05, FY, 1.7); c.rotation.y = 0.5; world.add(c);
  for (let i=0;i<3;i++){ const a=i/3*Math.PI*2; const leg = cyl(0.015,0.015,1.1, M('#3a3f45',{metalness:0.4}), Math.sin(a)*0.18, 0.52, Math.cos(a)*0.18, c, 8); leg.rotation.z = Math.sin(a)*0.3; leg.rotation.x = -Math.cos(a)*0.3; }
  rb(0.34, 0.22, 0.18, dark, 0, 1.15, 0, c, 0.03);
  const lens = cyl(0.07,0.08,0.16, M('#1a1f24',{metalness:0.5}), 0, 1.15, -0.16, c, 16); lens.rotation.x = Math.PI/2;
  // moodboard on back wall
  const mb = new THREE.Group(); mb.position.set(0, FY+1.5, -RD/2+0.03); world.add(mb);
  rb(2.0, 1.15, 0.05, M('#b98a5a'), 0, 0, 0, mb, 0.02);
  rb(1.86, 1.0, 0.02, M('#c9a273'), 0, 0, 0.03, mb, 0.01);
  const cols=['#f3c6a5','#cfe3d0','#f6e3a1','#d9c7ea','#f2b6c6','#bcd9e6'];
  [[-0.6,0.22],[-0.15,0.25],[0.32,0.2],[0.66,-0.2],[-0.55,-0.24],[-0.05,-0.22],[0.4,-0.25]].forEach(([x,y],i)=>{
    const p = rb(0.36,0.3,0.012, M(cols[i%cols.length]), x, y, 0.05, mb, 0.005); p.rotation.z = ((i%3)-1)*0.08;
  });
}
// business: client sofa + coffee table, chart board on back wall
{
  const sofaM = M('#d8c3a0',{roughness:0.95});
  const g = new THREE.Group(); g.position.set(7.75, FY, 1.55); g.rotation.y = -Math.PI/2; world.add(g);
  rb(2.0, 0.36, 0.8, sofaM, 0, 0.3, 0, g, 0.08);
  rb(2.0, 0.6, 0.22, sofaM, 0, 0.66, 0.3, g, 0.08);
  rb(0.22, 0.5, 0.8, sofaM, -0.95, 0.5, 0, g, 0.07);
  rb(0.22, 0.5, 0.8, sofaM, 0.95, 0.5, 0, g, 0.07);
  rb(0.5, 0.14, 0.4, M('#e8a86a'), -0.5, 0.55, -0.05, g, 0.05);
  rb(0.8, 0.06, 0.6, wood, 0, 0.4, -1.0, g, 0.03);
  for (const [sx,sz] of [[-0.32,-1.22],[0.32,-1.22],[-0.32,-0.78],[0.32,-0.78]]) rb(0.05,0.38,0.05, woodDk, sx, 0.19, sz, g, 0.01);
  cyl(0.06,0.05,0.1, M('#f4efe6'), 0.1, 0.48, -1.0, g, 12);
  plant(8.45, -2.8, 0.95);
  // chart board (whiteboard with bars) on back wall
  const cb = new THREE.Group(); cb.position.set(5.8, FY+1.5, -RD/2+0.03); world.add(cb);
  rb(2.0, 1.15, 0.05, M('#8a6440'), 0, 0, 0, cb, 0.02);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.86,1.0), new THREE.MeshStandardMaterial({map:screenTex('chart','#4f8a5b'), roughness:0.6}));
  face.position.z=0.03; cb.add(face);
  // tech wall board: code dashboard
  const tb = new THREE.Group(); tb.position.set(-5.8, FY+1.5, -RD/2+0.03); world.add(tb);
  rb(2.0, 1.15, 0.05, M('#2f3842'), 0, 0, 0, tb, 0.02);
  const tf = new THREE.Mesh(new THREE.PlaneGeometry(1.86,1.0), new THREE.MeshStandardMaterial({map:screenTex('code','#3b6ea5'), emissive:'#ffffff', emissiveMap:screenTex('code','#3b6ea5'), emissiveIntensity:0.4, roughness:0.4}));
  tf.position.z=0.03; tb.add(tf);
}
plant(-3.0, -2.9, 0.8); plant(3.0, -2.9, 0.8);
plant(-8.4, -2.9+0.0, 0.0); // noop placeholder removed below
world.remove(world.children[world.children.length-1]);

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

// ---------- characters ----------
const BOTS = [];
const queue = [];
function bot(x, z, name, accent){
  const g = new THREE.Group(); g.position.set(x, FY, z); g.rotation.y = Math.PI; world.add(g);
  const b = createUpgradedBot(THREE, { style:'robot_mini', accent, crown:false, plumbob:false });
  const sc = 0.62; b.root.scale.setScalar(sc); b.root.position.z=-0.04; g.add(b.root);
  queue.push(b);
  BOTS.push({x, z, top: FY + 2.05*sc, name, accent, b});
}
teams.forEach(t=> t.desks.forEach((x,i)=>{ if (t.bots[i]) bot(x, DZ+1.0, t.bots[i], t.accent); }));


await document.fonts.load('700 110px "Be Vietnam Pro"');
hangSign(0, -RD/2+0.35, 'Phòng làm việc Grok Bot', '#6b5a3e', 0.7, 3.15, 0);
teams.forEach(t=> hangSign((t.x0+t.x1)/2, 2.55, t.name, t.accent, 0.6, 2.35, 0));
return {world, BOTS, queue, SIGNS, SLEEPERS};
}
