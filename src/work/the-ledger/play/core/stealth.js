/* Being seen. sees() asks whether anything solid stands between two points, so a crate hides a man who crouches behind it.
   lookCone() is the patch of ground a watcher can see, drawn on the street. */
import {THREE,cols,scene,cam} from './engine.js';
export function sees(a,b){for(const c of cols){if(c.y1-c.y0<.6)continue;let t0=0,t1=1,ok=true;
    for(const ax of ['x','y','z']){const d=b[ax]-a[ax],lo=c[ax+'0'],hi=c[ax+'1'];if(Math.abs(d)<1e-6){if(a[ax]<lo||a[ax]>hi){ok=false;break}continue}
      let p=(lo-a[ax])/d,q=(hi-a[ax])/d;if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q);if(t0>t1){ok=false;break}}
    if(ok&&t1>.01&&t0<.99)return false}return true}
// is point b inside the view of someone at a who faces `face`? half is half the angle of view
export function inView(a,face,b,range,half){const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);return l<range&&(-Math.sin(face)*dx-Math.cos(face)*dz)/(l||1)>Math.cos(half)}
export function lookCone(range,half,color=0xff5a3c){const g=new THREE.CircleGeometry(range,28,Math.PI/2-half,half*2);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));m.visible=false;scene.add(m);return m}
// small moves that every watcher and walker shares. facing: the turn that looks from a to b. spin: turn part of the way there.
// stroll: step a point toward (x,z), returns the speed it moved at
export const facing=(a,b)=>Math.atan2(-(b.x-a.x),-(b.z-a.z));
export const spin=(f,to,k)=>{let d=(to-f)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return f+d*Math.min(1,k)};
export const stroll=(o,x,z,sp,dt)=>{const dx=x-o.x,dz=z-o.z,l=Math.hypot(dx,dz);if(l<.06)return 0;const s=Math.min(l,sp*dt);o.x+=dx/l*s;o.z+=dz/l*s;return s/dt};
// a guard {p,route,n,wait,face,base,sp} walks his route, stops at each end and looks round. One point means he stands and looks round
export function patrol(g,dt,clock,sp=1.9){const q=g.route[g.n],p=g.p;if(!q)return;if(g.wait>0){g.wait-=dt;g.sp=0;g.face=spin(g.face,g.base+Math.sin((2.6-g.wait)*2.1)*.75,dt*5);return}
  if(g.route.length===1){g.sp=0;g.face=spin(g.face,g.base+Math.sin(clock*.55)*.9,dt*3);return}g.sp=stroll(p,q.x,q.z,sp,dt);g.face=spin(g.face,facing(p,q),dt*5);if(Math.hypot(p.x-q.x,p.z-q.z)<.1){g.n=(g.n+1)%g.route.length;g.base=facing(p,g.route[g.n]);g.wait=2.6}}
// how far, as an angle, the player's view at eye is off a point
export const aimOff=(eye,q)=>{const x=q.x-eye.x,y=q.y-eye.y,z=q.z-eye.z,l=Math.hypot(x,y,z),c=Math.cos(cam.pitch);return Math.acos(Math.max(-1,Math.min(1,(-x*Math.sin(cam.yaw)*c+y*Math.sin(cam.pitch)-z*Math.cos(cam.yaw)*c)/l)))};
