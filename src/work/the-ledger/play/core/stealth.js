/* Being seen. sees() asks whether anything solid stands between two points, so a crate hides a man who crouches behind it.
   lookCone() is the patch of ground a watcher can see, drawn on the street. */
import {THREE,cols,scene} from './engine.js';
export function sees(a,b){for(const c of cols){if(c.y1-c.y0<.6)continue;let t0=0,t1=1,ok=true;
    for(const ax of ['x','y','z']){const d=b[ax]-a[ax],lo=c[ax+'0'],hi=c[ax+'1'];if(Math.abs(d)<1e-6){if(a[ax]<lo||a[ax]>hi){ok=false;break}continue}
      let p=(lo-a[ax])/d,q=(hi-a[ax])/d;if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q);if(t0>t1){ok=false;break}}
    if(ok&&t1>.01&&t0<.99)return false}return true}
// is point b inside the view of someone at a who faces `face`? half is half the angle of view
export function inView(a,face,b,range,half){const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);return l<range&&(-Math.sin(face)*dx-Math.cos(face)*dz)/(l||1)>Math.cos(half)}
export function lookCone(range,half,color=0xff5a3c){const g=new THREE.CircleGeometry(range,28,Math.PI/2-half,half*2);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));m.visible=false;scene.add(m);return m}
