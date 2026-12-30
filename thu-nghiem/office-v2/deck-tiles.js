// Consistent paving over the previously plain campus deck.
// Existing walkway tiles, corridors and room interiors are excluded and left untouched.
export function buildDeckTiles(THREE, {scene, root, parts, tileA, tileB, baseMaterial, spine}) {
  root.updateMatrixWorld(true);
  const deck=[-12.3,12.1,-11.3,70.9];
  const blockers=[];
  const baseSlabs=[];
  const color=o=>o.material&&o.material.color?o.material.color.getHexString():'';
  function box(o){const b=new THREE.Box3().setFromObject(o);return [b.min.x,b.max.x,b.min.z,b.max.z,b.min.y,b.max.y];}
  function addBlock(b){
    if(b[1]<=deck[0]||b[0]>=deck[1]||b[3]<=deck[2]||b[2]>=deck[3])return;
    blockers.push(b.slice(0,4));
  }
  const partObjects=new Set(parts.map(p=>p.g));
  for(const p of parts){
    p.g.traverse(o=>{
      if(!o.isMesh||Array.isArray(o.material))return;
      const b=box(o);
      if(b[5]<=.085 || b[4]>.45)return;
      // Protect whole cluster foundations and all existing outdoor steps.
      const w=b[1]-b[0],d=b[3]-b[2];
      if((w>2&&d>2)||b[5]>.085)addBlock(b);
    });
  }
  for(const o of root.children){
    if(partObjects.has(o)||!o.isMesh||o.isInstancedMesh)continue;
    const c=color(o);
    if(c==='d9cdb4'||c==='bfb096')continue;
    const b=box(o);
    if(o.material===baseMaterial && b[5]>.085){baseSlabs.push(b);continue;}
    if(b[5]>.085 && b[4]<.3)addBlock(b);
  }
  // Keep the existing spine walkway intact as one continuous strip, including its grout.
  addBlock(spine.bounds);
  // Preserve existing connecting corridors as whole strips.
  for(const r of spine.corridors)addBlock(r);

  function subtract(rect,b){
    const x0=Math.max(rect[0],b[0]),x1=Math.min(rect[1],b[1]);
    const z0=Math.max(rect[2],b[2]),z1=Math.min(rect[3],b[3]);
    if(x1-x0<1e-6||z1-z0<1e-6)return [rect];
    const out=[];
    if(x0>rect[0]+1e-6)out.push([rect[0],x0,rect[2],rect[3]]);
    if(x1<rect[1]-1e-6)out.push([x1,rect[1],rect[2],rect[3]]);
    if(z0>rect[2]+1e-6)out.push([x0,x1,rect[2],z0]);
    if(z1<rect[3]-1e-6)out.push([x0,x1,z1,rect[3]]);
    return out;
  }
  // Spatial bins keep clipping inexpensive.
  const bins=new Map(), BS=4;
  for(const b of blockers){
    for(let i=Math.floor(b[0]/BS);i<=Math.floor(b[1]/BS);i++)
      for(let j=Math.floor(b[2]/BS);j<=Math.floor(b[3]/BS);j++){
        const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(b);
      }
  }
  function clip(rect,x,z){
    // A cell can span bins; collect candidates over its extent.
    const candidates=new Set();
    for(let i=Math.floor(rect[0]/BS);i<=Math.floor(rect[1]/BS);i++)
      for(let j=Math.floor(rect[2]/BS);j<=Math.floor(rect[3]/BS);j++)
        for(const b of bins.get(i+','+j)||[])candidates.add(b);
    let pieces=[rect];
    for(const b of candidates){
      pieces=pieces.flatMap(p=>subtract(p,b));
      if(!pieces.length)break;
    }
    return pieces;
  }

  const {ox,oz,tw,td}=spine;
  const grout=[], tiles=[];
  const mod=(n,m)=>((n%m)+m)%m;
  const i0=Math.floor((deck[0]-ox)/tw),i1=Math.ceil((deck[1]-ox)/tw);
  const j0=Math.floor((deck[2]-oz)/td),j1=Math.ceil((deck[3]-oz)/td);
  // Inset slightly from the rounded outer edge of the existing deck.
  const bounds=[deck[0]+.04,deck[1]-.04,deck[2]+.04,deck[3]-.04];
  for(let i=i0;i<i1;i++)for(let j=j0;j<j1;j++){
    const x0=ox+i*tw,x1=x0+tw,z0=oz+j*td,z1=z0+td;
    const cell=[Math.max(x0,bounds[0]),Math.min(x1,bounds[1]),Math.max(z0,bounds[2]),Math.min(z1,bounds[3])];
    if(cell[1]-cell[0]<.015||cell[3]-cell[2]<.015)continue;
    for(const p of clip(cell))grout.push(p);
    const inner=[Math.max(x0+.015,bounds[0]),Math.min(x1-.015,bounds[1]),Math.max(z0+.015,bounds[2]),Math.min(z1-.015,bounds[3])];
    if(inner[1]-inner[0]<.015||inner[3]-inner[2]<.015)continue;
    for(const p of clip(inner))tiles.push({p,c:mod(i+j,2)?'#f5ecd9':'#e8ddc5'});
  }
  
  // Cover exposed margins of existing base slabs at a height just above each slab.
  function levels(p){
    let remaining=[p];
    const high=[];
    for(const b of baseSlabs){
      if(b[5]<.12)continue;
      const next=[];
      for(const r of remaining){
        const x0=Math.max(r[0],b[0]),x1=Math.min(r[1],b[1]);
        const z0=Math.max(r[2],b[2]),z1=Math.min(r[3],b[3]);
        if(x1-x0>1e-6&&z1-z0>1e-6){
          high.push({p:[x0,x1,z0,z1],h:b[5]});
          next.push(...subtract(r,b));
        }else next.push(r);
      }
      remaining=next;
    }
    return [...remaining.map(p=>({p,h:0})),...high];
  }
  const layeredGrout=[],layeredTiles=[];
  for(const p of grout)for(const q of levels(p))layeredGrout.push({p:q.p,offset:q.h?q.h-.08:0});
  for(const t of tiles)for(const q of levels(t.p))layeredTiles.push({p:q.p,c:t.c,offset:q.h?q.h-.08:0});
  grout.length=0;grout.push(...layeredGrout);
  tiles.length=0;tiles.push(...layeredTiles);

  const group=new THREE.Group();group.name='Tiled campus deck';scene.add(group);
  function make(list,baseTop,baseBottom,material){
    const pos=[],nor=[],col=[];
    const c=new THREE.Color();
    function quad(a,b,d,e,n,color){
      for(const v of [a,b,d,a,d,e]){pos.push(...v);nor.push(...n);col.push(color.r,color.g,color.b);}
    }
    for(const item of list){
      const [x0,x1,z0,z1]=item.p||item;
      const offset=item.offset||0;
      const top=baseTop+offset,bottom=baseBottom===null?null:baseBottom+offset;
      c.set(item.c||'#cdbfa6');
      quad([x0,top,z0],[x0,top,z1],[x1,top,z1],[x1,top,z0],[0,1,0],c);
      if(bottom!==null){
        quad([x0,bottom,z1],[x1,bottom,z1],[x1,top,z1],[x0,top,z1],[0,0,1],c);
        quad([x1,bottom,z0],[x0,bottom,z0],[x0,top,z0],[x1,top,z0],[0,0,-1],c);
        quad([x1,bottom,z1],[x1,bottom,z0],[x1,top,z0],[x1,top,z1],[1,0,0],c);
        quad([x0,bottom,z0],[x0,bottom,z1],[x0,top,z1],[x0,top,z0],[-1,0,0],c);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    g.computeBoundingSphere();
    const m=new THREE.Mesh(g,material);m.receiveShadow=true;group.add(m);
  }
  const material=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.8});
  make(grout,.096,null,material);
  make(tiles,.12,.094,material);
  return {group,count:tiles.length,tw,td};
}
