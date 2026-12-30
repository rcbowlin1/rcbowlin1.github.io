/* A crowd of several hundred simple figures in four draw calls. People stand where they are put, shift about, and lean out of the way when
   the player presses into them, which slows the player down. */
import {THREE,scene,mat,merge,P,camera} from './engine.js';
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),A=new THREE.Vector3(),S=new THREE.Vector3(),C=new THREE.Color();
const shift=(g,x,y,z)=>{g.translate(x,y,z);return g.index?g.toNonIndexed():g};
const PARTS=()=>[
  {m:mat(0xffffff,{flatShading:false}),g:merge([shift(new THREE.CylinderGeometry(.17,.24,.62,9),0,1.08,0),shift(new THREE.SphereGeometry(.2,9,6),0,1.36,0),shift(new THREE.CylinderGeometry(.065,.055,.6,6),-.27,1.08,0),shift(new THREE.CylinderGeometry(.065,.055,.6,6),.27,1.08,0)]),c:[0x51606e,0x7a4a35,0x8f7d5a,0x46553f,0x5c4660,0x394a5c,0xa14b3a,0xb8a888,0x3c4048,0x6b5a3f]},
  {m:mat(0xffffff,{flatShading:false}),g:merge([shift(new THREE.SphereGeometry(.135,10,8),0,1.64,0),shift(new THREE.SphereGeometry(.06,6,5),-.27,.76,0),shift(new THREE.SphereGeometry(.06,6,5),.27,.76,0)]),c:[0xd6ab8a,0xd6ab8a,0xb9835a,0xa8744e,0xe0b896]},
  {m:mat(0xffffff,{flatShading:false}),g:merge([shift(new THREE.CylinderGeometry(.09,.08,.78,7),-.11,.4,0),shift(new THREE.CylinderGeometry(.09,.08,.78,7),.11,.4,0),shift(new THREE.CylinderGeometry(.27,.27,.02,14),0,1.73,0),shift(new THREE.CylinderGeometry(.13,.14,.16,12),0,1.81,0)]),c:[0x2b2a2d,0x3b332b,0x4a4238,0x23272e,0x5a4632]},
  // face: eyes, brows, a beard or a moustache's shadow, and hair at the back. People face -z
  {m:mat(0xffffff,{flatShading:false}),g:merge([shift(new THREE.SphereGeometry(.02,6,5),-.047,1.665,-.122),shift(new THREE.SphereGeometry(.02,6,5),.047,1.665,-.122),shift(new THREE.BoxGeometry(.055,.013,.02),-.048,1.698,-.12),shift(new THREE.BoxGeometry(.055,.013,.02),.048,1.698,-.12),shift(new THREE.BoxGeometry(.085,.02,.03),0,1.597,-.124),shift(new THREE.SphereGeometry(.137,9,6,0,Math.PI,.35,1.5),0,1.645,.012)]),c:[0x2a1c14,0x3d2919,0x1c1512,0x5a3a22,0x6e6a63]}];
export function crowd(max=300){const parts=PARTS().map(p=>{const o=new THREE.InstancedMesh(p.g,p.m,max);o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.count=0;scene.add(o);return{o,c:p.c}}),list=[];
  return{list,parts,
    // spots: [x,z,face]. hold: how hard a person is to push aside, 0 to 1
    set(spots){list.length=0;spots.slice(0,max).forEach(([x,z,f=0,hold=0],i)=>list.push({x,z,hx:x,hz:z,f,hold,n:i,s:.92+((i*37)%17)/100}));parts.forEach(({o,c})=>{o.count=list.length;list.forEach((_,i)=>o.setColorAt(i,C.setHex(c[(i*7+(i>>3))%c.length])));if(o.instanceColor)o.instanceColor.needsUpdate=true})},
    // returns how many people press on the player
    step(dt,r=.85){let near=0;if(P.p.y>1)return 0;for(const q of list){const dx=q.x-P.p.x,dz=q.z-P.p.z,d2=dx*dx+dz*dz;if(d2<r*r){const d=Math.sqrt(d2)||.01,k=(r-d)*(1-q.hold);q.x+=dx/d*k*dt*9;q.z+=dz/d*k*dt*9;P.p.x-=dx/d*(r-d)*dt*5*(.35+q.hold);P.p.z-=dz/d*(r-d)*dt*5*(.35+q.hold);near++}else{q.x+=(q.hx-q.x)*dt*.8;q.z+=(q.hz-q.z)*dt*.8}}
      if(near){const k=Math.exp(-Math.min(3,near)*2.1*dt);P.v.x*=k;P.v.z*=k}return near},
    part(x,z,r,dt){for(const q of list){const dx=q.x-x,dz=q.z-z,d=Math.hypot(dx,dz);if(d<r){q.x+=dx/(d||1)*(r-d)*dt*8;q.z+=dz/(d||1)*(r-d)*dt*8}}},
    draw(t,on=true){for(const {o} of parts){o.visible=on;if(!on)continue;list.forEach((q,i)=>{const b=Math.sin(t*1.7+q.n*2.1);Q.setFromAxisAngle(UP,q.f+Math.sin(t*.5+q.n)*.25);M4.compose(A.set(q.x+b*.03,Math.max(0,b)*.035,q.z),Q,Math.hypot(q.x-camera.position.x,q.z-camera.position.z)<1.9?S.set(0,0,0):S.set(q.s,q.s,q.s));o.setMatrixAt(i,M4)});o.instanceMatrix.needsUpdate=true}}}}
// spots spread over a rectangle, all facing one point. skip(x,z) leaves a gap
export function spread(n,x0,x1,z0,z1,to,skip,gap=.78,seed=7){let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647,out=[];for(let i=0;i<n*14&&out.length<n;i++){const x=x0+r()*(x1-x0),z=z0+r()*(z1-z0);if(skip?.(x,z)||out.some(q=>(q[0]-x)**2+(q[1]-z)**2<gap*gap))continue;out.push([x,z,Math.atan2(-(to.x-x),-(to.z-z))])}return out}
