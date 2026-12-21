/* Project X — анимации маньяка (Jason) из Mixamo-клипов, перенесённые на скелет GLB_JASON.
 *
 * Клипы (FBX, 33 кости Mixamo) запечены офлайн: для 22 костей хранится МИРОВАЯ дельта поворота относительно позы
 * покоя (Δ = Wanim·Wbind⁻¹), плюс смещение таза. Позы покоя обоих скелетов почти совпадают (A-поза), поэтому в игре
 * целевой мировой поворот кости Jason = Δ·Wbind(Jason), а локальный поворот считается через родителя.
 * Клипы: walk (ходьба/цикл), stun (Dizzy Idle, цикл), a0 «просто атака», a1 «просто атака 2», a2 «комбо», a3 «комбо 2»,
 * a4 «прыжок и атака» (только на улице). Блок подключается ДО основного скрипта; jaInit(w) вызывается из загрузчика
 * GLB_JASON, jaAnimate(m) — из animJason(m). Если что-то не загрузилось (JA.ok=0), игра откатывается на процедурную анимацию.
 * Кооп: хост шлёт в снапшоте m.a (время удара) и m.ak (вид удара); клиенты проигрывают те же клипы по тем же данным.
 */
const JATK=[ // k: вид удара; c — клип; r — скорость проигрывания; end — конец (с клипа); h — удары [время клипа, сила 0/1/2]
 {c:'a0',r:1.4,end:2.45,h:[[1.0,0],[1.65,1]]},
 {c:'a1',r:1.4,end:2.55,h:[[1.03,0],[2.0,1]]},
 {c:'a2',r:1.4,end:2.5,h:[[1.25,0],[1.87,1]]},
 {c:'a3',r:1.4,end:3.15,h:[[1.3,0],[2.17,1],[2.87,1]]},
 {c:'a4',r:1.1,end:2.45,h:[[1.7,2]]}  // прыжок и удар: только вне здания
];
function jaPick(){const r=Math.random();return r<.3?0:r<.55?1:r<.78?2:3}
const JA={ok:0,d:0,clips:null};
function jaData(){if(JA.d)return JA.d==1;JA.d=2;try{
 const M=JANIM.meta,bin=Uint8Array.from(atob(JANIM.b64),c=>c.charCodeAt(0)).buffer;JA.nb=M.bones.length;JA.clips={};
 for(const id in M.clips){const c=Object.assign({},M.clips[id]);c.st=JA.nb*4+3;c.q=new Int16Array(bin,c.off,c.len);JA.clips[id]=c}
 const c=JA.clips.a4,n=c.n,z=new Float32Array(n),e=c.q[(n-1)*c.st+JA.nb*4+2];for(let i=0;i<n;i++)z[i]=Math.max(0,Math.min(1,c.q[i*c.st+JA.nb*4+2]/(e||1)));JA.jz=z;
 JA.bones=M.bones;JA.o1=new Float32Array(JA.nb*4+3);JA.o2=new Float32Array(JA.nb*4+3);JA.o3=new Float32Array(JA.nb*4+3);JA.o4=new Float32Array(JA.nb*4+3);JA.d=1;return true}catch(e){console.warn('jaData',e);return false}}
// доля пройденного пути прыжка (0…1) в момент t клипа a4: логика двигает маньяка по записанному профилю таза
function jaJumpF(t){if(!jaData())return Math.min(1,t/1.5);const c=JA.clips.a4,u=Math.max(0,Math.min(c.n-1,t*c.fps)),i=Math.floor(u),f=u-i;return JA.jz[i]+(JA.jz[Math.min(c.n-1,i+1)]-JA.jz[i])*f}
// выборка клипа в момент t в массив o (22 кватерниона x,y,z,w + таз x,y,z в долях роста)
function jaSample(id,t,o){const c=JA.clips[id],q=c.q,st=c.st,n=c.n,NB=JA.nb;let u=t*c.fps,i0,i1;
 if(c.loop){u=((u%n)+n)%n;i0=Math.floor(u);i1=(i0+1)%n}else{u=Math.max(0,Math.min(n-1,u));i0=Math.floor(u);i1=Math.min(n-1,i0+1)}
 const f=u-i0,a=i0*st,b=i1*st;
 for(let k=0;k<NB;k++){const j=k*4,ax=q[a+j]/32767,ay=q[a+j+1]/32767,az=q[a+j+2]/32767,aw=q[a+j+3]/32767;let bx=q[b+j]/32767,by=q[b+j+1]/32767,bz=q[b+j+2]/32767,bw=q[b+j+3]/32767;
  if(ax*bx+ay*by+az*bz+aw*bw<0){bx=-bx;by=-by;bz=-bz;bw=-bw}
  let x=ax+(bx-ax)*f,y=ay+(by-ay)*f,z=az+(bz-az)*f,w=aw+(bw-aw)*f;const l=1/(Math.hypot(x,y,z,w)||1);o[j]=x*l;o[j+1]=y*l;o[j+2]=z*l;o[j+3]=w*l}
 for(let k=0;k<3;k++){const j=NB*4+k;o[j]=(q[a+j]+(q[b+j]-q[a+j])*f)/8192}}
// смешивание двух поз: o = a*(1-w) + b*w
function jaMix(a,b,w,o){const NB=JA.nb;if(w<=0){if(o!==a)o.set(a);return}if(w>=1){if(o!==b)o.set(b);return}
 for(let k=0;k<NB;k++){const j=k*4;let bx=b[j],by=b[j+1],bz=b[j+2],bw=b[j+3];if(a[j]*bx+a[j+1]*by+a[j+2]*bz+a[j+3]*bw<0){bx=-bx;by=-by;bz=-bz;bw=-bw}
  const x=a[j]+(bx-a[j])*w,y=a[j+1]+(by-a[j+1])*w,z=a[j+2]+(bz-a[j+2])*w,ww=a[j+3]+(bw-a[j+3])*w,l=1/(Math.hypot(x,y,z,ww)||1);o[j]=x*l;o[j+1]=y*l;o[j+2]=z*l;o[j+3]=ww*l}
 for(let k=0;k<3;k++){const j=NB*4+k;o[j]=a[j]+(b[j]-a[j])*w}}
const JA_LEAN=['spine001','spine002','spine003','spine004','spine006','shoulderL','upper_armL','forearmL','handL','shoulderR','upper_armR','forearmR','handR'],JA_HEAD=['spine004','spine006'];
function jaInit(w){if(!jaData())throw new Error('нет данных анимации');const J=JVS,order=[];J.sc.traverse(o=>{if(o.isBone)order.push(o)});
 const Qi=w.quaternion.clone().invert();           // убрать обёртку (π по Y): считаем в осях GLB (лицо в +Z), как у Mixamo
 JA.n=order.length;JA.names=order.map(o=>o.name);JA.par=order.map(o=>order.indexOf(o.parent));
 JA.q0=order.map(o=>J.q0[o.name].clone());JA.Jb=order.map(o=>Qi.clone().multiply(J.wq[o.name]));
 JA.map=JA.bones.map(n=>JA.names.indexOf(n));if(JA.map.some(i=>i<0))throw new Error('нет костей: '+JA.bones.filter((n,i)=>JA.map[i]<0));
 JA.mapped=new Int16Array(JA.n).fill(-1);JA.map.forEach((bi,k)=>JA.mapped[bi]=k);
 JA.lean=new Uint8Array(JA.n);JA.head=new Uint8Array(JA.n);JA.names.forEach((n,i)=>{if(JA_LEAN.includes(n))JA.lean[i]=1;if(JA_HEAD.includes(n))JA.head[i]=1});
 JA.objs=order;JA.W=order.map(()=>new T.Quaternion());JA.rootP=Qi.clone().multiply(order[0].parent.getWorldQuaternion(new T.Quaternion()));
 JA.qa=new T.Quaternion();JA.qb=new T.Quaternion();JA.qc=new T.Quaternion();JA.ax=new T.Vector3(1,0,0);JA.ay=new T.Vector3(0,1,0);
 JA.stride=JA.clips.walk.q[(JA.clips.walk.n-1)*JA.clips.walk.st+JA.nb*4+2]/8192*(JA.clips.walk.n/(JA.clips.walk.n-1))*JVH||2.25;   // метров на цикл ходьбы
 JA.stand=JA.clips.walk.stand/JA.clips.walk.fps;JA.ok=1}
function jaAnimate(m){const J=JVS,NB=JA.nb;
 const now=performance.now();let dt=(now-(mn.jT||now))/1000;mn.jT=now;dt=Math.max(.001,Math.min(.1,dt));
 // скорость по смещению маньяка между кадрами (на клиенте — по интерполированной позиции)
 let d=Math.hypot(m.x-(mn.lx==null?m.x:mn.lx),m.z-(mn.lz==null?m.z:mn.lz));mn.lx=m.x;mn.lz=m.z;if(d>1)d=0;
 const run=m.st=='chase',moving=d/dt>.35&&!m.atk&&!(m.stun>0);
 mn.jsa=(mn.jsa||0)+((moving?1:0)-(mn.jsa||0))*(1-Math.exp(-dt*8));
 mn.jph=((mn.jph||0)+(m.atk||m.stun>0?0:d/JA.stride))%1;
 // база: стойка ↔ ходьба
 const A=JA.o1,B=JA.o2,C=JA.o3,Dp=JA.o4;
 jaSample('walk',JA.stand,A);jaSample('walk',mn.jph*JA.clips.walk.dur,B);jaMix(A,B,mn.jsa,A);
 // оглушение (Dizzy Idle по кругу)
 mn.jsw=(mn.jsw||0)+((m.stun>0?1:0)-(mn.jsw||0))*(1-Math.exp(-dt*10));mn.jst=(mn.jst||0)+dt;
 if(mn.jsw>.01){jaSample('stun',mn.jst,C);jaMix(A,C,mn.jsw,A)}
 // удар: свой клип; плавный вход и выход
 let ak=mn.jak,at=0,tgt=0,K=null;
 if(m.atk){const k=m.atk.k|0;K=JATK[k]||JATK[0];if(mn.jat==null||mn.jak!==k||m.atk.t<mn.jat-.4||(mn.jaw||0)<.02&&m.atk.t<.2){mn.jak=k;mn.jat=m.atk.t}else{mn.jat+=dt;if(Math.abs(mn.jat-m.atk.t)>.12)mn.jat+=(m.atk.t-mn.jat)*.35}
  at=mn.jat;tgt=at<K.end/K.r-.28?1:0}
 else if(mn.jak!=null&&(mn.jaw||0)>.01){K=JATK[mn.jak]||JATK[0];mn.jat+=dt;at=mn.jat;mn.jnull=1}else{mn.jat=0;mn.jak=null}
 mn.jaw=(mn.jaw||0)+(tgt-(mn.jaw||0))*(1-Math.exp(-dt*(K&&K.c=='a4'?20:15)));
 let hipsY=0,yaw0=0;
 if(K&&mn.jaw>.01){const c=JA.clips[K.c];jaSample(K.c,Math.min(at*K.r,c.dur-.001),Dp);jaMix(A,Dp,mn.jaw,A);hipsY=Dp[NB*4+1]*mn.jaw;yaw0=c.yaw0*mn.jaw;if(!m.atk&&mn.jaw<.02){mn.jak=null;mn.jat=0}}
 // доп. повороты (мир, оси GLB): наклон корпуса при ходьбе/погоне, осмотр головой
 const lean=(run?.11:.035)*mn.jsa,hy=Math.max(-1.1,Math.min(1.1,m.lkH||0))*(m.atk||m.stun>0?0:1);
 const W=JA.W,qa=JA.qa,qb=JA.qb,qc=JA.qc;qb.setFromAxisAngle(JA.ax,lean);qc.setFromAxisAngle(JA.ay,hy);
 for(let i=0;i<JA.n;i++){const k=JA.mapped[i],p=JA.par[i],pw=p>=0?W[p]:JA.rootP;
  if(k>=0){const j=k*4;W[i].set(A[j],A[j+1],A[j+2],A[j+3]).multiply(JA.Jb[i]);if(JA.lean[i])W[i].premultiply(qb);if(JA.head[i])W[i].premultiply(qc);
   qa.copy(pw).invert().multiply(W[i]);JA.objs[i].quaternion.copy(qa)}
  else W[i].copy(pw).multiply(JA.q0[i])}
 // поворот модели на «центр прицела» клипа и опора на пол
 J.w.rotation.y=Math.PI-yaw0;
 J.sc.position.y=J.y0;J.w.updateMatrixWorld(true);jvI.copy(J.w.matrixWorld).invert();let lo=1e9;for(const b of J.feet){jvV.setFromMatrixPosition(b.matrixWorld).applyMatrix4(jvI);if(jvV.y<lo)lo=jvV.y}
 const yf=J.y0+(J.rest-lo);
 if(K&&K.c=='a4'&&mn.jaw>.05){if(mn.jyg==null)mn.jyg=mn.jyl==null?yf:mn.jyl;J.sc.position.y=Math.max(yf,mn.jyg+hipsY*JVH)}
 else{mn.jyg=null;mn.jyl=yf;J.sc.position.y=yf}}
