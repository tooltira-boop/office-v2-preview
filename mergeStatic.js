// Reusable static-mesh merge. Keeps bots, sleepers, door leaves (hinge groups tagged userData.doorLeaf),
// transparent materials, multi-materials and instanced meshes separate so animation still works.
import * as THREE from './vendor/three.module.js';

function mergeGeos(list){
  let count=0; for(const g of list) count+=g.attributes.position.count;
  const pos=new Float32Array(count*3), nor=new Float32Array(count*3), uv=new Float32Array(count*2);
  let off=0;
  for(const g of list){
    pos.set(g.attributes.position.array, off*3);
    if(g.attributes.normal) nor.set(g.attributes.normal.array, off*3);
    if(g.attributes.uv) uv.set(g.attributes.uv.array, off*2);
    off+=g.attributes.position.count;
  }
  const out=new THREE.BufferGeometry();
  out.setAttribute('position',new THREE.BufferAttribute(pos,3));
  out.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  out.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  out.computeBoundingSphere();
  return out;
}

const SIG_KEYS=['type','roughness','metalness','opacity','transparent','side','vertexColors','flatShading','emissiveIntensity','alphaTest','depthWrite','depthTest','fog','toneMapped','wireframe','blending','premultipliedAlpha','normalScale','map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','alphaMap','envMap','lightMap','bumpMap','displacementMap'];
function matSig(m){
  const parts=[m.type, m.color?m.color.getHexString():'', m.emissive?m.emissive.getHexString():''];
  for(const k of SIG_KEYS){ const v=m[k]; if(v===undefined) continue; parts.push(k+'='+(v && v.isTexture ? 'tex:'+v.uuid : String(v))); }
  if(m.onBeforeCompile && m.onBeforeCompile.toString()!=='function onBeforeCompile() {}') parts.push('obc');
  parts.push('cs='+(m.customProgramCacheKey?m.customProgramCacheKey.toString():''));
  return parts.join(',');
}

export function mergeStatic(root, dynamicRoots=[]){
  root.updateMatrixWorld(true);
  const dynamic=new Set(dynamicRoots.filter(Boolean));
  const keep=o=>{ let n=o; while(n){ if(dynamic.has(n) || (n.userData && (n.userData.doorLeaf || n.userData.noMerge))) return true; n=n.parent; } return false; };
  const buckets=new Map();
  const toRemove=[];
  let before=0;
  root.traverse(o=>{
    if(!o.isMesh || o.isInstancedMesh) return;
    before++;
    if(Array.isArray(o.material) || o.material.transparent) return;
    if(keep(o)) return;
    const m=o.material;
    const key=[matSig(m), o.castShadow?1:0, o.receiveShadow?1:0].join('|');
    if(!buckets.has(key)) buckets.set(key,{mat:m,cast:o.castShadow,recv:o.receiveShadow,geos:[]});
    const g=o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    buckets.get(key).geos.push(g);
    toRemove.push(o);
  });
  const oldGeos=new Set();
  for(const o of toRemove){ if(o.parent) o.parent.remove(o); if(o.geometry) oldGeos.add(o.geometry); }
  for(const g of oldGeos) g.dispose();
  const mergedRoot=new THREE.Group(); mergedRoot.name='mergedStatic';
  let mergedMeshes=0;
  for(const b of buckets.values()){
    if(!b.geos.length) continue;
    const mesh=new THREE.Mesh(mergeGeos(b.geos), b.mat);
    mesh.castShadow=b.cast; mesh.receiveShadow=b.recv;
    mesh.matrixAutoUpdate=false;
    mergedRoot.add(mesh); mergedMeshes++;
  }
  root.add(mergedRoot);
  let after=0; root.traverse(o=>{ if(o.isMesh) after++; });
  return {meshesBefore:before, meshesAfter:after, mergedMeshes, removed:toRemove.length, mergedRoot};
}
