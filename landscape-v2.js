// Landscape proposal v2. All scenery is generated geometry; repeated objects are instanced.
export function buildLandscapeV2(THREE,{scene,ground}){
 let seed=1937;
 const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const range=(a,b)=>a+(b-a)*rnd();
 const group=new THREE.Group();group.name='Landscape v2';scene.add(group);
 const PI=Math.PI;

 // Soft large-scale grass variation and fine procedural detail, generated in world space.
 ground.material.onBeforeCompile=shader=>{
   const N=String.fromCharCode(10);
   shader.vertexShader='varying vec3 vGrassWorld;'+N+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+N+'vGrassWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
   shader.fragmentShader='varying vec3 vGrassWorld;'+N+shader.fragmentShader.replace('#include <color_fragment>',[
     '#include <color_fragment>',
     'float gn=sin(vGrassWorld.x*.105+sin(vGrassWorld.z*.085)*1.8)*sin(vGrassWorld.z*.12-vGrassWorld.x*.025);',
     'float gm=sin(vGrassWorld.x*.48+sin(vGrassWorld.z*.37))*sin(vGrassWorld.z*.51-vGrassWorld.x*.19);',
     'float gh=fract(sin(dot(floor(vGrassWorld.xz*3.5),vec2(12.9898,78.233)))*43758.5453);',
     'diffuseColor.rgb*=vec3(1.0+.105*gn+.035*gm+.065*(gh-.5),1.0+.075*gn+.025*gm+.055*(gh-.5),1.0+.09*gn+.015*gm+.05*(gh-.5));'
   ].join(N));
 };
 ground.material.needsUpdate=true;

 const geos={
  box:new THREE.BoxGeometry(1,1,1),
  cyl:new THREE.CylinderGeometry(.5,.5,1,10),
  cyl6:new THREE.CylinderGeometry(.38,.5,1,6),
  cone:new THREE.ConeGeometry(.5,1,8),
  cone6:new THREE.ConeGeometry(.5,1,6),
  ico:new THREE.IcosahedronGeometry(.5,1),
  rock:new THREE.DodecahedronGeometry(.5,0),
  flower:new THREE.IcosahedronGeometry(.5,0),
  grass:new THREE.ConeGeometry(.5,1,3)
 };
 const batches=new Map();
 function add(k,x,y,z,sx,sy,sz,c,ry=0,rx=0,rz=0){
   // Never place new objects over the existing campus deck.
   if(x>-12.55&&x<12.35&&z>-11.55&&z<71.15)return;
   if(!batches.has(k))batches.set(k,[]);
   batches.get(k).push({x,y,z,sx,sy,sz,c,ry,rx,rz});
 }
 function detail(k,x,y,z,sx,sy,sz,c,ry=0){
   add('d_'+k,x,y,z,sx,sy,sz,c,ry);
 }
 function F(ox,oz,ry=0,s=1){
   const c=Math.cos(ry),sn=Math.sin(ry);
   const p=(x,z)=>[ox+(c*x+sn*z)*s,oz+(-sn*x+c*z)*s];
   const put=(k,x,y,z,sx,sy,sz,col,r=0,rx=0,rz=0)=>{
     const [a,b]=p(x,z);add(k,a,y*s,b,sx*s,sy*s,sz*s,col,ry+r,rx,rz);
   };
   return {p,put};
 }

 // Flat surfaces, clipped precisely to the exterior of the campus.
 const surfaces={};
 function clipAxis(poly,axis,val,greater){
   const out=[];
   for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length];
     const ai=greater?a[axis]>=val:a[axis]<=val;
     const bi=greater?b[axis]>=val:b[axis]<=val;
     if(ai)out.push(a);
     if(ai!==bi){const t=(val-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
   }
   return out;
 }
 function tri(a,b,c,y,color,layer='land'){
   if(!surfaces[layer])surfaces[layer]={pos:[],col:[]};
   let ps=[];
   const left=clipAxis([a,b,c],0,-12.52,false);
   const rest=clipAxis([a,b,c],0,-12.52,true);
   const right=clipAxis(rest,0,12.32,true);
   const mid=clipAxis(rest,0,12.32,false);
   ps.push(left,right,clipAxis(mid,1,-11.52,false),clipAxis(mid,1,71.12,true));
   const col=new THREE.Color(color),dst=surfaces[layer];
   for(const p of ps)for(let i=1;i<p.length-1;i++){
     let vs=[p[0],p[i],p[i+1]];
     const cross=(vs[1][1]-vs[0][1])*(vs[2][0]-vs[0][0])-(vs[1][0]-vs[0][0])*(vs[2][1]-vs[0][1]);
     if(cross<0)vs=[p[0],p[i+1],p[i]];
     for(const v of vs){dst.pos.push(v[0],y,v[1]);dst.col.push(col.r,col.g,col.b);}
   }
 }
 function rect(x0,x1,z0,z1,y,c,layer='land'){
   tri([x0,z0],[x0,z1],[x1,z1],y,c,layer);
   tri([x0,z0],[x1,z1],[x1,z0],y,c,layer);
 }
 function ellipse(cx,cz,rx,rz,y,c,organic=0,layer='land',phase=0){
   const n=72;
   const pt=i=>{const t=i/n*PI*2;const w=1+organic*(.10*Math.sin(3*t+phase+.6)+.06*Math.cos(5*t+phase-1)+.04*Math.sin(2*t));return [cx+Math.cos(t)*rx*w,cz+Math.sin(t)*rz*w];};
   for(let i=0;i<n;i++)tri([cx,cz],pt(i),pt((i+1)%n),y,typeof c==='function'?c(i):c,layer);
 }
 function ellipseValue(x,z,cx,cz,rx,rz,organic=0,phase=0){
   const dx=(x-cx)/rx,dz=(z-cz)/rz,t=Math.atan2(dz,dx);
   const w=1+organic*(.10*Math.sin(3*t+phase+.6)+.06*Math.cos(5*t+phase-1)+.04*Math.sin(2*t));
   return Math.hypot(dx,dz)/w;
 }
 function curve(points){
   const c=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');
   const n=Math.max(8,Math.ceil(c.getLength()/.8));
   return c.getPoints(n).map(p=>[p.x,p.z]);
 }
 function distSeg(x,z,a,b){
   const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
   const t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)):0;
   return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
 }
 const spatial=new Map();
 function remember(kind,a,b,w){
   const item={kind,a,b,w};
   const r=w/2+4;
   for(let i=Math.floor((Math.min(a[0],b[0])-r)/8);i<=Math.floor((Math.max(a[0],b[0])+r)/8);i++)
   for(let j=Math.floor((Math.min(a[1],b[1])-r)/8);j<=Math.floor((Math.max(a[1],b[1])+r)/8);j++){
     const k=i+','+j;if(!spatial.has(k))spatial.set(k,[]);spatial.get(k).push(item);
   }
 }
 function near(kind,x,z,pad=0){
   const list=spatial.get(Math.floor(x/8)+','+Math.floor(z/8))||[];
   return list.some(s=>s.kind===kind&&distSeg(x,z,s.a,s.b)<s.w/2+pad);
 }
 function ribbon(points,w,y,c,kind=null,layer='land',smooth=true){
   const p=smooth?curve(points):points;
   const edges=[];
   for(let i=0;i<p.length;i++){
     const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];
     const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
     edges.push([-dz/l,dx/l]);
   }
   for(let i=0;i<p.length-1;i++){
     const a=p[i],b=p[i+1],n=edges[i],m=edges[i+1];
     const wa=(typeof w==='function'?w(i/(p.length-1),a):w)/2;
     const wb=(typeof w==='function'?w((i+1)/(p.length-1),b):w)/2;
     const p0=[a[0]+n[0]*wa,a[1]+n[1]*wa],p1=[a[0]-n[0]*wa,a[1]-n[1]*wa];
     const p2=[b[0]-m[0]*wb,b[1]-m[1]*wb],p3=[b[0]+m[0]*wb,b[1]+m[1]*wb];
     tri(p0,p1,p2,y,c,layer);tri(p0,p2,p3,y,c,layer);
     if(kind)remember(kind,a,b,Math.max(wa,wb)*2);
   }
   return p;
 }

 // ---------- water: western lake, winding stream and southern lake ----------
 const L={x:-42,z:23,rx:11.5,rz:14.5};
 const islands=[];
 const streamMain=[[-66,-20],[-57,-15],[-51,-7],[-48,4],[-44,13]];
 const streamSouth=[[-44,32],[-47,41],[-44,49],[-43,59],[-37,68],[-32,76],[-25,83],[-16,86],[-5,86.8],[6,85.8],[17,86.7],[29,84],[42,80],[55,75],[70,73],[88,70]];
 const southLake={x:12,z:86,rx:10,rz:4.3};
 const southLake2={x:-23,z:86,rx:8,rz:4.5};
 const widths=(t)=>3.1+.7*Math.sin(t*19)+.35*Math.cos(t*31);
 for(const st of [streamMain,streamSouth])ribbon(st,(t)=>widths(t)+1.8,-.014,'#d8cca4');
 ellipse(L.x,L.z,L.rx+1.5,L.rz+1.5,-.014,'#d9cda7',1);
 ellipse(southLake.x,southLake.z,southLake.rx+1.1,southLake.rz+1,-.013,'#d9cda7',1, 'land',1);
 ellipse(southLake2.x,southLake2.z,southLake2.rx+1,southLake2.rz+1,-.013,'#d9cda7',1,'land',2);

 ellipse(L.x,L.z,L.rx,L.rz,.002,'#78c4c6',1,'water');
 for(const st of [streamMain,streamSouth])ribbon(st,widths,.004,'#73bfc5','water','water');
 ellipse(southLake.x,southLake.z,southLake.rx,southLake.rz,.006,'#70bdca',1,'water',1);
 ellipse(southLake2.x,southLake2.z,southLake2.rx,southLake2.rz,.006,'#70bdca',1,'water',2);
 ellipse(L.x-1,L.z-.5,L.rx*.78,L.rz*.79,.009,'#60b3c5',1,'water');
 ellipse(L.x-1.5,L.z-1,L.rx*.48,L.rz*.52,.012,'#55a9c0',1,'water');

 const inWater=(x,z,pad=0)=>
   ellipseValue(x,z,L.x,L.z,L.rx+pad,L.rz+pad,1)<1 ||
   ellipseValue(x,z,southLake.x,southLake.z,southLake.rx+pad,southLake.rz+pad,1,1)<1 ||
   ellipseValue(x,z,southLake2.x,southLake2.z,southLake2.rx+pad,southLake2.rz+pad,1,2)<1 ||
   near('water',x,z,pad);

 // ---------- road, sidewalks and parking at the northern entrance ----------
 const roadZ=-29.4;
 rect(-110,110,roadZ-2.35,roadZ+2.35,.018,'#777e80');
 rect(-110,110,roadZ-3.55,roadZ-2.35,.024,'#d8cfbc');
 rect(-110,110,roadZ+2.35,roadZ+3.45,.024,'#e2d8c3');
 for(let x=-108;x<110;x+=4){
   if(Math.abs(x+3.9)>4)detail('box',x,.035,roadZ,2.1,.018,.13,'#f4ead2');
 }
 for(const side of [-1,1])detail('box',0,.035,roadZ+side*2.05,220,.018,.10,'#e8e1cf');
 // The centered road border above would be skipped because its center is outside? 
 // x=0,z=-29 is outside campus, so it remains.

 const parking=[[-34,-13.2],[15.5,36.5]];
 for(const [x0,x1] of parking){
   rect(x0,x1,-26.4,-20.6,.022,'#858b8c');
   rect(x0,x1,-20.6,-20.15,.036,'#d8cfbc');
   const n=Math.floor((x1-x0)/2.65);
   for(let i=0;i<=n;i++){
     const x=x0+.25+i*2.65;
     detail('box',x,.043,-23.1,.10,.018,4.7,'#f3ecd9');
   }
   for(let i=0;i<n;i++)if(i%4!==3){
     car(x0+.25+(i+.5)*2.65,-23.05,i%3===0?PI:0,pick(['#e9e4d6','#6fa6ad','#d98d75','#e5bc6a','#7e8fb5','#b9c5a0']));
   }
   for(let x=x0+.8;x<x1;x+=3.2)add('box',x,.22,-19.6,2.4,.45,.8,'#c8bda5');
 }

 function car(x,z,ry,c){
   const f=F(x,z,ry);
   f.put('box',0,.52,0,1.55,.62,2.85,c);
   f.put('box',0,1.02,-.12,1.28,.52,1.55,'#577d88');
   f.put('box',0,1.32,-.16,1.34,.14,1.35,c);
   for(const sx of [-1,1])for(const sz of [-1,1])f.put('box',sx*.78,.32,sz*.9,.18,.55,.58,'#3e4448');
   for(const sx of [-1,1]){
     f.put('box',sx*.48,.57,1.435,.35,.16,.04,'#fff3ce');
     f.put('box',sx*.48,.55,-1.435,.32,.14,.04,'#a95c50');
   }
 }
 car(-22,roadZ-1.05,PI/2,'#d8a35d');
 car(24,roadZ+1.05,-PI/2,'#6f9fa8');

 function isParking(x,z,pad=0){return parking.some(([a,b])=>x>a-pad&&x<b+pad&&z>-26.4-pad&&z<-19.1+pad);}
 function isRoad(x,z,pad=0){return Math.abs(z-roadZ)<3.55+pad;}

 // Crosswalk aligned with the main entrance.
 for(let i=0;i<6;i++)detail('box',-3.9,.047,roadZ-1.85+i*.74,3.6,.018,.38,'#f7f0df');

 // ---------- entrance plaza ----------
 const PX=1.5,PZ=-19.35,PRX=12.7,PRZ=4.75;
 ellipse(PX,PZ,PRX+.35,PRZ+.35,.025,'#bfae91');
 ellipse(PX,PZ,PRX,PRZ,.032,'#cdbfa5');
 function pavedEllipse(cx,cz,rx,rz){
   for(let i=Math.floor((cx-rx)/.9);i<=Math.ceil((cx+rx)/.9);i++)
   for(let j=Math.floor((cz-rz)/.8);j<=Math.ceil((cz+rz)/.8);j++){
     const x=(i+.5)*.9,z=(j+.5)*.8;
     if(Math.pow((x-cx)/rx,2)+Math.pow((z-cz)/rz,2)<.91)
       detail('box',x,.045,z,.85,.025,.75,((i+j)%2)?'#f0e6d0':'#e4d7be');
   }
 }
 pavedEllipse(PX,PZ,PRX,PRZ);

 function path(points,w=1.8,smooth=true){
   const p=ribbon(points,w+.28,.034,'#c4b598');
   ribbon(p,w,.043,'#e5d8bd','path','land',false);
   let carry=0;
   for(let i=0;i<p.length-1;i++){
     const a=p[i],b=p[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
     const ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
     for(let d=carry;d<len;d+=.85){
       const t=d/len,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
       if(!inWater(x,z,-.1))detail('box',x,.055,z,.68,.018,w*.72,pick(['#eee3cc','#dfd0b3','#e8dcc3']),ry);
       carry=d+.85-len;
     }
     if(len===0)carry=0;
   }
   return p;
 }
 path([[-3.9,-11.53],[-3.9,-25.9]],2.65,false);
 path([[6.9,-11.53],[6.9,-17.0]],1.9,false);
 path([[-3.9,-24.4],[-3.9,-26.0]],3.4,false);

 // Central mosaic between the two entrance axes.
 const mx=1.5,mz=-19.3;
 ellipse(mx,mz,2.5,2.5,.075,'#bba98d');
 ellipse(mx,mz,2.25,2.25,.080,'#f3e9d4');
 ellipse(mx,mz,1.65,1.65,.085,'#6c9f96');
 for(let i=0;i<8;i++){
   const a=i*PI/4;
   const p1=[mx+Math.cos(a)*1.55,mz+Math.sin(a)*1.55];
   const p2=[mx+Math.cos(a+.48)*.55,mz+Math.sin(a+.48)*.55];
   const p3=[mx+Math.cos(a-.48)*.55,mz+Math.sin(a-.48)*.55];
   tri([mx,mz],p1,p2,.091,i%2?'#f0dfb9':'#d9b87e');
   tri([mx,mz],p3,p1,.091,i%2?'#f0dfb9':'#d9b87e');
 }

 // Gate pillars and a teal tiled roof, facing the northern road.
 {
   const f=F(-3.9,-24.55);
   for(const sx of [-1,1]){
     f.put('box',sx*2.05,.18,0,1.05,.36,1.05,'#c6b69b');
     f.put('box',sx*2.05,1.65,0,.65,2.9,.65,'#f1e6ce');
     f.put('box',sx*2.05,.65,0,.76,.28,.76,'#bca98b');
     f.put('box',sx*2.05,3.05,0,.9,.22,.9,'#a87548');
   }
   f.put('box',0,3.05,0,5.5,.32,.7,'#9c6d46');
   f.put('box',0,3.3,0,5.7,.18,1.35,'#4d8079');
   f.put('box',0,3.49,0,6.15,.2,1.65,'#3f716c');
   f.put('cone',0,3.85,0,2.0,.65,1.7,'#4d8079',PI/4);
   f.put('box',0,2.65,.05,3.25,.64,.18,'#315f5d');
   sign(-3.9,2.65,-24.55+.16,2.95,.48,'CỔNG VÀO',0);
   sign(-3.9,2.65,-24.55-.07,2.95,.48,'CỔNG VÀO',PI);
 }
 function sign(x,y,z,w,h,text,ry){
   const c=document.createElement('canvas');c.width=512;c.height=96;
   const g=c.getContext('2d');g.fillStyle='#315f5d';g.fillRect(0,0,512,96);
   g.fillStyle='#fff3d5';g.font='bold 58px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,51);
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
   const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));
   m.position.set(x,y,z);m.rotation.y=ry;group.add(m);
 }

 // ---------- street furniture ----------
 function bench(x,z,ry=0,s=1){
   const f=F(x,z,ry,s);
   for(let j=0;j<3;j++)f.put('box',0,.48,-.17+j*.17,1.65,.09,.14,'#ad794b');
   for(let j=0;j<2;j++)f.put('box',0,.73+j*.19,-.27,1.65,.14,.08,'#b98555');
   for(const sx of [-.62,.62])f.put('box',sx,.25,0,.10,.5,.52,'#414b4b');
 }
 function lamp(x,z){
   add('cyl',x,.12,z,.35,.24,.35,'#454e4c');
   add('cyl',x,1.25,z,.10,2.4,.10,'#414b4b');
   add('box',x,2.52,z,.32,.42,.32,'#fff0bf');
   add('cone',x,2.84,z,.57,.25,.57,'#414b4b');
 }
 function bush(x,z,s=1,c=null){
   add('ico',x,.35*s,z,1.25*s,.85*s,1.05*s,c||pick(['#548f45','#629c4b','#72a651','#4b8347']),rnd()*6);
 }
 function tree(x,z,k=0,s=1){
   const r=rnd()*PI*2, f=F(x,z,r,s);
   if(k===1){
     f.put('cyl6',0,.65,0,.34,1.3,.34,'#88603e');
     const cs=pick([['#3e7650','#477f50','#548c55'],['#386f4c','#427b50','#4e8955'],['#4b8050','#568c55','#62995b']]);
     f.put('cone',0,1.55,0,2.45,2.0,2.45,cs[0]);
     f.put('cone',0,2.35,0,1.95,1.85,1.95,cs[1],.3);
     f.put('cone',0,3.1,0,1.35,1.55,1.35,cs[2],.6);
   }else if(k===4){
     f.put('cyl6',0,1.2,0,.25,2.4,.25,'#e0d8bd');
     const cs=['#a5bd62','#b6c970','#91ad55'];
     f.put('ico',0,2.65,0,1.65,2.5,1.6,cs[0]);
     f.put('ico',.5,2.15,.1,1.15,1.65,1.2,cs[1]);
     f.put('ico',-.45,2.3,-.15,1.2,1.8,1.15,cs[2]);
   }else{
     f.put('cyl6',0,.8,0,.35,1.6,.35,'#8a6240');
     const palettes={
      0:['#5c984b','#6da957','#508b46','#7cb45e'],
      2:['#eaa7bd','#f4bfd0','#e297b2','#f7d0da'],
      3:['#d99b4d','#e7b35e','#cf8543','#edc46f'],
      5:['#438b65','#529d70','#3d7e5c','#65aa78']
     };
     const cs=palettes[k]||palettes[0];
     f.put('ico',0,2.05,0,2.35,2.05,2.25,cs[0]);
     f.put('ico',.72,1.75,.15,1.55,1.45,1.5,cs[1]);
     f.put('ico',-.65,1.8,-.2,1.6,1.5,1.55,cs[2]);
     f.put('ico',.05,2.75,-.05,1.55,1.4,1.5,cs[3]);
   }
 }
 function flowerCluster(x,z,r,palette,count=12,y=0){
   for(let i=0;i<count;i++){
     const a=rnd()*PI*2,d=Math.sqrt(rnd())*r;
     const fx=x+Math.cos(a)*d,fz=z+Math.sin(a)*d;
     detail('flower',fx,y+.13,fz,.43,.26,.4,pick(['#527f3e','#629447','#709e4c']),rnd()*3);
     detail('flower',fx,y+.30,fz,.27,.16,.27,palette[i%palette.length],rnd()*3);
   }
 }
 const palettes=[
  ['#ef9eb5','#f7c2d0','#fff0e5'],
  ['#b49ad9','#cbb4e8','#987fc6'],
  ['#f2cf65','#f6df8c','#fff5d8'],
  ['#ed9475','#f4b27e','#fff0d2'],
  ['#fff6df','#f2d36d','#eeb2c3']
 ];
 function bed(x,z,w,d,pal=0,ry=0){
   const f=F(x,z,ry);
   f.put('box',x*0,.07,0,w+.22,.16,d+.22,'#d0c2a6');
   f.put('box',0,.13,0,w,.16,d,'#806344');
   const nx=Math.max(1,Math.round(w/.48)),nz=Math.max(1,Math.round(d/.48));
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
     const p=f.p(-w/2+(i+.5)*w/nx,-d/2+(j+.5)*d/nz);
     detail('flower',p[0],.29,p[1],.48,.28,.46,(i+j)%2?'#648f43':'#527f3e',rnd()*3);
     detail('flower',p[0]+range(-.08,.08),.46+rnd()*.08,p[1]+range(-.08,.08),.29,.18,.29,palettes[pal][(i+j)%3],rnd()*3);
   }
 }
 const reserved=[];
 function reserve(x,z,rx,rz){reserved.push({x,z,rx,rz});}
 function isReserved(x,z,pad=0){return reserved.some(r=>((x-r.x)/(r.rx+pad))**2+((z-r.z)/(r.rz+pad))**2<1);}

 reserve(20.2,18,5.8,5.8); // existing fountain
 reserve(PX,PZ,PRX+.7,PRZ+.7);

 // Plaza planters, seating and lamps.
 for(const [x,z,ry] of [[-10,-16,0],[12.7,-16,0],[-10.8,-22.8,0],[12.8,-22.5,0]]){
   bed(x,z,2.8,1.5,x<0?0:3,ry);
 }
 bench(-10,-19.3,-PI/2);bench(13,-19.3,PI/2);
 for(const [x,z] of [[-6.1,-12.7],[-1.7,-12.7],[5.3,-12.7],[8.5,-12.7],[-7.2,-24.5],[.0,-24.5]])lamp(x,z);
 bed(-8.6,-13.1,3.4,1.1,0);
 bed(1.5,-13.0,3.1,1.1,2);
 bed(10.2,-13.0,2.8,1.1,0);
 reserve(1.5,-13.1,13,1.5);

 // Low entrance fences extending from the gate.
 for(const side of [-1,1]){
   for(let i=0;i<3;i++){
     const x=-3.9+side*(3+i*1.65),z=-24.55;
     add('box',x,.55,z,.13,1.1,.13,'#a77b50');
     add('box',x+side*.8,.45,z,1.65,.09,.09,'#d7c5a4');
     add('box',x+side*.8,.82,z,1.65,.09,.09,'#d7c5a4');
   }
 }

 // ---------- garden connections ----------
 path([[-15.1,6],[-20,5],[-25,7],[-28.5,12]]);
 path([[-15.1,25],[-20,25],[-25,26],[-28.8,25]]);
 path([[-15.1,40],[-19.5,40],[-20,48]]);
 path([[-15.1,60],[-20,61],[-26,62],[-30,65]]);
 path([[14.9,30],[20,30],[24,32]]);
 path([[14.9,46],[21,46],[27,48],[34,49]]);
 path([[14.9,64],[20,64],[26,63],[33,65]]);
 path([[-10,71.13],[-10,75.4]],2.0,false);
 path([[6,71.13],[6,81.7]],1.8,false);
 path([[-15.1,73.7],[-18,76],[-20,78]]);
 path([[-20,78],[-16,80.6],[-6,81],[6,81],[13,80],[15.5,76.5],[14.9,73.7]]);

 // Lake promenade along the eastern shore.
 path([[-29,11],[-26.8,17],[-27.5,25],[-27.4,32],[-29.5,36]],1.6);

 // ---------- bridges ----------
 function streamAt(st,coord,axis=0){
   const p=curve(st);
   for(let i=0;i<p.length-1;i++){
     const a=p[i],b=p[i+1];
     if((a[axis]-coord)*(b[axis]-coord)<=0){
       const t=(coord-a[axis])/((b[axis]-a[axis])||1);
       return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
     }
   }
   return p[0];
 }
 function bridge(cx,cz,len,w,ry){
   const f=F(cx,cz,ry),n=Math.ceil(len/.38);
   const h=t=>.18+.62*Math.sin(PI*Math.max(0,Math.min(1,t)));
   for(let i=0;i<n;i++){
     const t=(i+.5)/n;
     f.put('box',-len/2+t*len,h(t),0,len/n+.03,.16,w,i%2?'#b78350':'#c99460');
   }
   for(const side of [-1,1]){
     let prev=null;
     for(let i=0;i<=6;i++){
       const t=i/6,lx=-len/2+t*len,y=h(t);
       f.put('box',lx,y+.43,side*(w/2-.08),.13,.95,.13,'#8b5e3b');
       const p=f.p(lx,side*(w/2-.08));
       if(prev){
         const dx=p[0]-prev[0],dz=p[1]-prev[1],dy=y+.83-prev[2],dist=Math.hypot(dx,dz);
         add('box',(p[0]+prev[0])/2,(y+.83+prev[2])/2,(p[1]+prev[1])/2,Math.hypot(dist,dy),.11,.11,'#e0bd8b',Math.atan2(-dz,dx),0,Math.atan2(dy,dist));
       }
       prev=[p[0],p[1],y+.83];
     }
   }
   reserve(cx,cz,Math.abs(Math.cos(ry))*len/2+Math.abs(Math.sin(ry))*w/2+1,Math.abs(Math.sin(ry))*len/2+Math.abs(Math.cos(ry))*w/2+1);
 }
 const sb=streamAt(streamSouth,6,0);
 bridge(sb[0],sb[1],11.7,2.15,-PI/2);
 path([[6,91.6],[6,94],[10,96]],1.8);

 // Western crossing near the upper part of the lake stream.
 const wb=streamAt(streamMain,-10,1);
 bridge(wb[0],wb[1],7.2,1.9,0);
 path([[wb[0]+3.6,wb[1]],[-43,-10],[-37,-13],[-26,-14.1],[-15.1,-14.1]]);
 path([[wb[0]-3.6,wb[1]],[wb[0]-7,wb[1]+1],[wb[0]-10,wb[1]+5]]);

 const wb2=streamAt(streamSouth,62,1);
 bridge(wb2[0],wb2[1],7.4,1.9,.0);
 path([[wb2[0]+3.7,62],[-34,62],[-30,65],[-26,62]]);
 path([[wb2[0]-3.7,62],[-49,63],[-53,57]]);

 // ---------- southern picnic garden and gazebo ----------
 function gazebo(x,z,s=1){
   const f=F(x,z,PI/8,s);
   f.put('cyl',0,.15,0,6.5,.3,6.5,'#cbbda3');
   f.put('cyl',0,.34,0,6.0,.18,6.0,'#b98b5c');
   for(let i=0;i<8;i++){
     const a=i*PI/4;
     const px=Math.cos(a)*2.65,pz=Math.sin(a)*2.65;
     f.put('box',px,1.65,pz,.18,2.65,.18,'#f0e3c7');
     if(i!==1&&i!==2){
       const a2=(i+1)*PI/4;
       const mx2=(px+Math.cos(a2)*2.65)/2,mz2=(pz+Math.sin(a2)*2.65)/2;
       const dx=Math.cos(a2)*2.65-px,dz=Math.sin(a2)*2.65-pz;
       f.put('box',mx2,.95,mz2,Math.hypot(dx,dz),.12,.12,'#f0e3c7',Math.atan2(-dz,dx));
     }
   }
   f.put('cyl',0,2.98,0,6.8,.22,6.8,'#f2e5cb');
   f.put('cone',0,3.85,0,7.4,1.65,7.4,'#477f79');
   f.put('cone',0,4.35,0,4.6,1.25,4.6,'#538d83');
   f.put('ico',0,5.05,0,.32,.4,.32,'#d8b86f');
   f.put('cyl',0,.95,0,1.45,.12,1.45,'#f1e5ca');
   f.put('cyl',0,.65,0,.2,.65,.2,'#8b603e');
   f.put('box',1.75,.7,0,.48,.12,1.5,'#9d6c45');
   f.put('box',-1.75,.7,0,.48,.12,1.5,'#9d6c45');
   reserve(x,z,4.2*s,4.2*s);
 }
 gazebo(-11,78.0,.95);
 // clear connecting route to gazebo
 function picnic(x,z,c1,c2,ry=0){
   const f=F(x,z,ry);
   for(let i=0;i<4;i++)for(let j=0;j<3;j++)
     f.put('box',(i-1.5)*.62,.035,(j-1)*.62,.62,.045,.62,(i+j)%2?c1:c2);
   f.put('box',.7,.25,-.45,.55,.4,.4,'#b88a50');
   f.put('cyl',-.6,.09,.3,.35,.08,.35,'#fff4dc');
   reserve(x,z,1.8,1.5);
 }
 picnic(-3.7,77.8,'#d98778','#fff0d7',.15);
 picnic(-19.0,78.1,'#d8b85e','#fff2cf',-.15);
 picnic(11.0,77.8,'#8da8c8','#fff3dd',.1);

 function picnicTable(x,z,ry=0){
   const f=F(x,z,ry);
   f.put('box',0,.78,0,2.1,.13,1.05,'#b98451');
   for(const side of [-1,1]){
     f.put('box',0,.46,side*.95,2.1,.11,.38,'#c69561');
     f.put('box',side*.7,.37,0,.13,.74,1.85,'#805b3d');
   }
   reserve(x,z,1.7,1.7);
 }
 picnicTable(-23,62,.2);picnicTable(-25,67,-.2);
 bed(-17.8,81.8,1.2,2.4,0);
 reserve(-5,78.5,12,4.2);

 // Western picnic pergola gives the desktop west side its own seating garden.
 {
   const x=-21.8,z=64.5;
   // Keep this secondary area open: benches and flower edging around the picnic tables.
   bench(-19.5,66.8,-PI/2);
   lamp(-19.4,61.5);
   bed(-28,61.8,1.4,3.5,2);
   reserve(x,z,3.2,5);
 }

 // ---------- outdoor cafe beside the eastern fountain ----------
 const CX=30,CZ=32;
 reserve(CX,CZ,7.1,6.0);
 ellipse(CX,CZ,6.8,5.7,.025,'#bca98c');
 ellipse(CX,CZ,6.5,5.4,.034,'#d5b993');
 for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++){
   const x=CX+i*.85,z=CZ+j*.85;
   if(((x-CX)/6.3)**2+((z-CZ)/5.2)**2<1)
     detail('box',x,.05,z,.80,.035,.80,(i+j)%2?'#e5c9a4':'#dcc09e');
 }
 function cafeTable(x,z,c1,c2='#fff1d5'){
   add('cyl',x,.43,z,.16,.8,.16,'#6d503b');
   add('cyl',x,.85,z,1.35,.12,1.35,'#f3e7cf');
   for(let i=0;i<4;i++){
     const a=i*PI/2+.4,dx=Math.cos(a)*1.05,dz=Math.sin(a)*1.05;
     const f=F(x+dx,z+dz,-a);
     f.put('box',0,.45,0,.43,.10,.43,'#9d6e47');
     f.put('box',.20,.72,0,.08,.55,.43,'#9d6e47');
     f.put('box',0,.22,0,.10,.44,.10,'#4b504b');
   }
   add('cyl',x,1.4,z,.09,2.7,.09,'#75604b');
   // Alternating fabric panels.
   const pos=[],cols=[],n=12;
   for(let i=0;i<n;i++){
     const a=i/n*PI*2,b=(i+1)/n*PI*2;
     const col=new THREE.Color(i%2?c1:c2);
     for(const v of [[x,2.85,z],[x+Math.cos(b)*1.5,2.25,z+Math.sin(b)*1.5],[x+Math.cos(a)*1.5,2.25,z+Math.sin(a)*1.5]]){
       pos.push(...v);cols.push(col.r,col.g,col.b);
     }
   }
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
   g.computeVertexNormals();
   canopies.push(g);
 }
 const canopies=[];
 cafeTable(CX-2.7,CZ-1.6,'#d98570');
 cafeTable(CX+2.4,CZ-1.8,'#5e9b91');
 cafeTable(CX-2.4,CZ+2.2,'#e0b45d');
 cafeTable(CX+2.8,CZ+2.0,'#d98570');

 // Small coffee kiosk at the outer edge of the cafe.
 {
   const f=F(CX+8.0,CZ-.3,0);
   f.put('box',0,1.15,0,2.1,2.3,3.5,'#f0dfbf');
   f.put('box',-1.12,1.05,0,.4,.18,3.7,'#a87548');
   f.put('box',-1.07,1.55,0,.08,.9,2.8,'#526c68');
   for(let i=0;i<6;i++)f.put('box',-.25,2.45,-1.65+i*.66,3.0,.18,.66,i%2?'#fff0d4':'#528e83');
   reserve(CX+8,CZ,2.2,2.7);
 }
 bed(CX,CZ+6.6,5,1.2,0);bed(CX,CZ-6.6,5,1.2,2);

 // ---------- formal flower gardens ----------
 function flowerGarden(cx,cz,w,d){
   reserve(cx,cz,w/2+.8,d/2+.8);
   ellipse(cx,cz,w*.62,d*.62,.0,'#a7c47e');
   const cols=3,rows=2;
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
     const bw=(w-1.6)/cols,bd=(d-1.2)/rows;
     const x=cx-w/2+bw/2+i*(bw+.8);
     const z=cz-d/2+bd/2+j*(bd+1.2);
     bed(x,z,bw,bd,(i+j*2)%5);
   }
   path([[cx-w/2-1,cz],[cx+w/2+1,cz]],.9,false);
   bench(cx,cz-d/2-1.1,0);
 }
 flowerGarden(-23.2,43.5,8.6,9.2);
 path([[-19,40],[-19,43.5],[-18,43.5]],1.3);
 flowerGarden(29,49,10,7.2);
 flowerGarden(43,17,9,8);
 flowerGarden(-24,-5,8,8);
 path([[-15.1,-5],[-18.5,-5],[-19,-5]],1.4);


 // Low flower borders fill the narrow sides of the mobile view.
 for(const side of [-1,1]){
   for(let z=-7;z<69;z+=5.6){
     const x=side<0?-17.2:16.9;
     if(side>0&&z>11&&z<24)continue;
     if(near('path',x,z,.8))continue;
     const edgeX=side<0?-16.6:16.2;
     if(near('path',edgeX,z,.7))continue;
     // Existing benches are along the ring; place flower strips farther out.
     const fx=side<0?-17.5:17.15;
     bed(fx,z,1.05,3.7,(Math.floor((z+7)/5.6)+(side>0?1:0)+5)%5);
   }
 }

 // ---------- shoreline details ----------
 function rocksAround(e,phase=0,count=65){
   for(let i=0;i<count;i++){
     const t=i/count*PI*2;
     const w=1+.10*Math.sin(3*t+phase+.6)+.06*Math.cos(5*t+phase-1)+.04*Math.sin(2*t);
     const x=e.x+Math.cos(t)*(e.rx*w+.15),z=e.z+Math.sin(t)*(e.rz*w+.15);
     if(isReserved(x,z)||near('path',x,z,.2))continue;
     const s=range(.35,.95);
     if(i%3===0)add('rock',x,.12*s,z,s*1.3,.65*s,s,pick(['#aaa99a','#c0bba8','#969f91']),rnd()*6);
     else if(i%3===1){
       for(let j=0;j<4;j++)detail('grass',x+range(-.3,.3),.38,z+range(-.3,.3),.15,range(.6,1.1),.15,pick(['#5b8d48','#719e4b','#87a950']),rnd()*3);
     }
   }
 }
 rocksAround(L,0,100);
 rocksAround(southLake,1,55);
 rocksAround(southLake2,2,45);

 // Small island with a flowering tree.
 ellipse(L.x-3,L.z-2,2.5,2.0,.025,'#d8cba7');
 ellipse(L.x-3,L.z-2,2.0,1.5,.035,'#8caf60');
 tree(L.x-3,L.z-2,2,.85);
 flowerCluster(L.x-3,L.z-1,1.2,palettes[4],6,.04);
 islands.push([L.x-3,L.z-2]);

 for(let i=0;i<150;i++){
   const a=rnd()*PI*2,d=Math.sqrt(rnd());
   const which=i%3;
   const e=which===0?southLake:which===1?southLake2:L;
   const x=e.x+Math.cos(a)*e.rx*d*.88,z=e.z+Math.sin(a)*e.rz*d*.88;
   if(!inWater(x,z,-.5)||isReserved(x,z,-.5))continue;
   if(Math.hypot((x-(L.x-3))/2.8,(z-(L.z-2))/2.2)<1)continue;
   if(i%4===0){
     const s=range(.45,.8);
     detail('cyl',x,.035,z,s,.035,s*.8,'#5e9c55',rnd()*3);
     if(i%8===0)detail('flower',x,.1,z,.25,.14,.25,pick(['#fff3e8','#f4b6cb']));
   }else if(i%2===0){
     detail('box',x,.027,z,range(.7,1.8),.012,.065,'#a4d9d8',range(-.15,.15));
   }
 }

 // Wooden fishing dock and rowboats on the main lake.
 {
   const dockZ=23;
   for(let i=0;i<9;i++)add('box',-28.2-i*.43,.25,dockZ,.40,.13,1.65,i%2?'#b88856':'#c69764');
   for(const x of [-28.5,-31.5])for(const z of [dockZ-.8,dockZ+.8])add('cyl',x,.35,z,.18,1.1,.18,'#87603f');
 }
 function boat(x,z,ry,c){
   const f=F(x,z,ry);
   f.put('ico',0,.22,0,1.15,.48,2.5,c);
   f.put('ico',0,.36,0,.85,.16,2.05,'#8e6545');
   f.put('box',0,.47,0,.95,.09,.25,'#e1c49b');
   f.put('box',0,.47,-.65,.8,.09,.22,'#e1c49b');
 }
 boat(-35,27,.5,'#e9dfc5');
 boat(-43,29,-.6,'#c97860');
 boat(11,86.5,PI/2+.1,'#e7d8b7');

 // ---------- dense, composed tree clusters ----------
 const AZs=[Math.atan2(.62,.78),Math.atan2(.62,.78)-.75];
 const EL=Math.atan2(.95,1);
 function blocksOffice(x,z,h,r){
   for(const az of AZs){
     for(const yy of [h*.45,h*.75,h]){
       const k=Math.cos(EL)/Math.sin(EL)*yy;
       const px=x-Math.sin(az)*k,pz=z-Math.cos(az)*k;
       if(px>-9.5-r&&px<11+r&&pz>-9.5-r&&pz<70+r){
         // Allow background trees north/west if their own position is behind.
         return true;
       }
     }
   }
   return false;
 }
 function campus(x,z,pad=0){return x>-13-pad&&x<12.8+pad&&z>-12-pad&&z<71.6+pad;}
 function blocked(x,z,pad=0){
   return campus(x,z,4.0+pad)||isRoad(x,z,.6+pad)||isParking(x,z,.5+pad)||
     inWater(x,z,1.3+pad*.5)||isReserved(x,z,pad)||near('path',x,z,.55+pad)||
     (Math.abs(x+15.1)<1.2+pad&&z>-15.3&&z<74.9)||
     (Math.abs(x-14.9)<1.2+pad&&z>-15.3&&z<74.9)||
     (Math.abs(z+14.1)<1.2+pad&&x>-16&&x<16)||
     (Math.abs(z-73.7)<1.2+pad&&x>-16&&x<16);
 }
 function species(x,z){
   const r=rnd();
   if(x<-26&&z<10)return r<.55?2:r<.8?0:4;
   if(x>14&&z<8)return r<.62?1:r<.85?5:0;
   if(x>38)return r<.48?3:r<.75?0:1;
   if(z>88)return r<.55?2:r<.8?3:0;
   if(x<-52)return r<.55?5:r<.8?1:0;
   if(z<-33)return r<.5?1:r<.78?5:4;
   if(x<0&&z>30)return r<.4?2:r<.75?0:4;
   return r<.45?0:r<.7?5:r<.85?3:2;
 }
 const trees=[];
 const treeGrid=new Map();
 function canTree(x,z,spacing){
   const ix=Math.floor(x/6),iz=Math.floor(z/6);
   for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++)
     for(const t of treeGrid.get(i+','+j)||[])if(Math.hypot(t[0]-x,t[1]-z)<spacing)return false;
   return true;
 }
 const groves=[];
 // Jittered clusters distributed over the whole visible landscape.
 for(let gx=-76;gx<=84;gx+=10)for(let gz=-52;gz<=112;gz+=10){
   groves.push([gx+range(-2,2),gz+range(-2,2),range(3.8,5.8)]);
 }
 for(const [gx,gz] of groves){
   const count=9;
   for(let j=0;j<count;j++){
     const a=rnd()*PI*2,d=Math.sqrt(rnd())*5.3;
     const x=gx+Math.cos(a)*d,z=gz+Math.sin(a)*d;
     const s=range(.85,1.4);
     if(blocked(x,z,.65)||!canTree(x,z,2.9))continue;
     if(blocksOffice(x,z,3.6*s,1.25*s))continue;
     const k=species(x,z);
     tree(x,z,k,s);
     trees.push([x,z]);
     const key=Math.floor(x/6)+','+Math.floor(z/6);
     if(!treeGrid.has(key))treeGrid.set(key,[]);treeGrid.get(key).push([x,z]);
     if(rnd()<.65){
       const bx=x+range(-1.5,1.5),bz=z+range(-1.5,1.5);
       if(!blocked(bx,bz,.1))bush(bx,bz,range(.65,1.15));
     }
   }
 }

 // Fill narrow mobile margins with low planting, avoiding room obstruction.
 for(let z=-15;z<=76;z+=2.1){
   for(const side of [-1,1]){
     const x=side<0?range(-21.5,-19.1):range(18.2,19.5);
     if(blocked(x,z,-.1))continue;
     if(trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<1.7))continue;
     if(rnd()<.55)bush(x,z,range(.65,1));
     else flowerCluster(x,z,.85,palettes[Math.floor((z+15)/12)%5],7);
   }
 }

 // Grass tufts and meadow flowers give the remaining lawn texture.
 for(let i=0;i<6500;i++){
   const x=range(-76,84),z=range(-52,112);
   if(campus(x,z,.4)||isRoad(x,z)||isParking(x,z)||inWater(x,z,.7)||isReserved(x,z,-.2)||near('path',x,z,.15))continue;
   const s=range(.18,.43);
   detail('grass',x,s*.45-.02,z,s*.65,s,s*.65,pick(['#83ad5c','#a7c773','#739f50','#b0ca7c','#8fb966']),rnd()*6);
   if(i%5===0)detail('flower',x+.15,.16,z+.1,.16,.12,.16,pick(['#fff5d9','#f2d978','#efb2c4']));
 }

 // Combine striped cafe canopies into one mesh.
 if(canopies.length){
   const pos=[],col=[];
   for(const g of canopies){pos.push(...g.attributes.position.array);col.push(...g.attributes.color.array);g.dispose();}
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
   g.computeVertexNormals();
   const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide,flatShading:true}));
   m.castShadow=true;m.receiveShadow=true;group.add(m);
 }

 let drawCalls=0;
 for(const [layer,data] of Object.entries(surfaces)){
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(data.pos,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(data.col,3));
   const normals=new Float32Array(data.pos.length);
   for(let i=1;i<normals.length;i+=3)normals[i]=1;
   g.setAttribute('normal',new THREE.BufferAttribute(normals,3));
   const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:layer==='water'?.32:1,side:THREE.DoubleSide}));
   m.receiveShadow=true;group.add(m);drawCalls++;
 }
 const solid=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.88,flatShading:true});
 const dummy=new THREE.Object3D(),color=new THREE.Color();
 for(const [key,items] of batches){
   const small=key.startsWith('d_');
   const geo=geos[small?key.slice(2):key];
   const m=new THREE.InstancedMesh(geo,solid,items.length);
   items.forEach((it,i)=>{
     dummy.position.set(it.x,it.y,it.z);
     dummy.rotation.set(it.rx,it.ry,it.rz,'YXZ');
     dummy.scale.set(it.sx,it.sy,it.sz);
     dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
     m.setColorAt(i,color.set(it.c));
   });
   m.instanceMatrix.needsUpdate=true;
   m.castShadow=!small;m.receiveShadow=true;
   m.computeBoundingSphere();group.add(m);drawCalls++;
 }
 return {group,trees:trees.length,drawCalls};
}
