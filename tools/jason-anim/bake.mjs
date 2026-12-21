globalThis.document={createElementNS:()=>({style:{},addEventListener(){}}),createElement:()=>({style:{},getContext:()=>null})};
globalThis.window=globalThis;globalThis.self=globalThis;
import fs from 'fs';
import * as THREE from 'three';
import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
console.warn=()=>{};
// Mixamo -> кость Jason (имена после GLTFLoader: точки убираются)
const MAP=[['Hips','spine'],['Spine','spine001'],['Spine1','spine002'],['Spine2','spine003'],['Neck','spine004'],['Head','spine006'],
['LeftShoulder','shoulderL'],['LeftArm','upper_armL'],['LeftForeArm','forearmL'],['LeftHand','handL'],
['RightShoulder','shoulderR'],['RightArm','upper_armR'],['RightForeArm','forearmR'],['RightHand','handR'],
['LeftUpLeg','thighL'],['LeftLeg','shinL'],['LeftFoot','footL'],['LeftToeBase','toeL'],
['RightUpLeg','thighR'],['RightLeg','shinR'],['RightFoot','footR'],['RightToeBase','toeR']];
const NB=MAP.length,HM=3.188;
// id, файл, fps, конец (с), loop, удары [время клипа, сила], скорость игры
const CLIPS=[
 {id:'walk',f:'walk',fps:30,end:1.4,loop:1},
 {id:'stun',f:'stun',fps:15,end:4.27,loop:1},
 {id:'a0',f:'atk1',fps:24,end:2.45,h:[[1.0,0],[1.65,1]]},
 {id:'a1',f:'atk2',fps:24,end:2.55,h:[[1.03,0],[2.0,1]]},
 {id:'a2',f:'combo1',fps:24,end:2.5,h:[[1.25,0],[1.87,1]]},
 {id:'a3',f:'combo2',fps:24,end:3.15,h:[[1.3,0],[2.17,1],[2.87,1]]},
 {id:'a4',f:'jump',fps:30,end:2.45,h:[[1.7,2]]},
];
const out=[],meta={bones:MAP.map(x=>x[1]),hm:HM,clips:{}};let off=0;
for(const C of CLIPS){
  const b=fs.readFileSync(`anim/${C.f}.fbx`);const o=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  const sm=[];o.traverse(n=>{if(n.isSkinnedMesh)sm.push(n)});const sk=sm[0].skeleton;
  const B=MAP.map(([m])=>o.getObjectByName('mixamorig'+m));
  // bind-кватернионы мира из boneInverses (надёжнее позы файла)
  const Wb=B.map(bn=>{const i=sk.bones.indexOf(bn);const M=sk.boneInverses[i].clone().invert();const q=new THREE.Quaternion();M.decompose(new THREE.Vector3(),q,new THREE.Vector3());return q});
  o.updateMatrixWorld(true);
  let chk=0;B.forEach((bn,i)=>{const q=bn.getWorldQuaternion(new THREE.Quaternion());chk=Math.max(chk,q.angleTo(Wb[i]))});
  const clip=o.animations[0],mx=new THREE.AnimationMixer(o);mx.clipAction(clip).play();
  let n=Math.floor(C.end*C.fps+1e-6)+1;const Q=[],H=[],yaw=[],ft=[];
  const prev=new Array(NB).fill(null);const LP=[];
  for(let i=0;i<n;i++){
    mx.setTime(Math.min(clip.duration-1e-4,i/C.fps));o.updateMatrixWorld(true);
    const row=[];
    for(let k=0;k<NB;k++){
      const wa=B[k].getWorldQuaternion(new THREE.Quaternion());
      const d=wa.clone().multiply(Wb[k].clone().invert());   // Δ = Wa * Wb⁻¹
      if(prev[k]&&d.dot(prev[k])<0){d.x=-d.x;d.y=-d.y;d.z=-d.z;d.w=-d.w}
      prev[k]=d.clone();row.push(d.x,d.y,d.z,d.w);
    }
    Q.push(row);
    const hp=B[0].getWorldPosition(new THREE.Vector3());H.push([hp.x,hp.y,hp.z]);LP.push([13,9,20,16].map(k=>B[k].getWorldPosition(new THREE.Vector3())));
    const hq=B[0].getWorldQuaternion(new THREE.Quaternion());yaw.push(new THREE.Euler().setFromQuaternion(hq,'YXZ').y);
    const lf=B[16].getWorldPosition(new THREE.Vector3()),rf=B[20].getWorldPosition(new THREE.Vector3());ft.push(Math.abs(lf.z-rf.z)+Math.abs(lf.y-rf.y)*2);
  }
  // цикл: если последний кадр совпадает с первым — выкинуть
  if(C.loop){let md=0;for(let k=0;k<NB;k++){const a=new THREE.Quaternion(...Q[0].slice(k*4,k*4+4)),c=new THREE.Quaternion(...Q[n-1].slice(k*4,k*4+4));md=Math.max(md,a.angleTo(c))}
    console.log(C.id,'loop closure angle',md.toFixed(3));if(md<.03){Q.pop();H.pop();yaw.pop();ft.pop();n--}}
  // yaw0: центр «прицела» — круговое среднее азимутов самой дальней конечности (рука/нога) в моменты ударов
  let y0=0;if(C.h){let sx=0,sy=0;for(const [t] of C.h.slice(0,1)){const i=Math.min(n-1,Math.round(t*C.fps));let best=null;for(const p of LP[i]){const dx=p.x-H[i][0],dz=p.z-H[i][2],rr=Math.hypot(dx,dz);if(!best||rr>best.rr)best={rr,az:Math.atan2(dx,dz)}}sx+=Math.cos(best.az);sy+=Math.sin(best.az)}y0=Math.atan2(sy,sx)}
  const stand=C.id=='walk'?ft.indexOf(Math.min(...ft)):0;
  // int16: кватернионы /32767, бёдра (x,y,z относительно кадра 0, в долях роста) *8192
  const arr=new Int16Array(n*(NB*4+3));let p=0;
  for(let i=0;i<n;i++){for(const v of Q[i])arr[p++]=Math.round(v*32767);for(let c=0;c<3;c++)arr[p++]=Math.round((H[i][c]-H[0][c])/HM*8192)}
  meta.clips[C.id]={fps:C.fps,n,dur:n/C.fps,loop:C.loop?1:0,off,len:arr.length,h:C.h||null,yaw0:+y0.toFixed(3),stand,hy0:+(H[0][1]/HM).toFixed(4)};
  out.push(Buffer.from(arr.buffer));off+=arr.length*2;
  console.log(C.id.padEnd(5),'frames',n,'bindcheck',chk.toFixed(4),'yaw0',y0.toFixed(2),C.id=='walk'?'stand frame '+stand:'','hipsZ end',((H.at(-1)[2]-H[0][2])/HM).toFixed(3),'hipsY max',((Math.max(...H.map(h=>h[1]))-H[0][1])/HM).toFixed(3));
}
fs.writeFileSync('jason-anim.bin',Buffer.concat(out));meta.size=off;fs.writeFileSync('jason-anim.meta.json',JSON.stringify(meta));
console.log('bin bytes',off);
