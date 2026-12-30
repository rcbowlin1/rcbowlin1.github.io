/* Gold Rush town parts shared by every Era 1 mission: frame buildings, tents, background houses, ship masts,
   warning signs over people, and people who follow the player. Change a design here and every mission gets it. */
import {THREE,V,lerp,rnd,scene,mat,M,put,boxGeo,solid,rod,nameBoard,gable,walkFoe} from './engine.js';

// a frame building with a false front and a recessed doorway. x0 is the street side; side 1 runs back toward +x, -1 toward -x
export function store(fire,{name,label,side=1,x0,z0,z1,h,door=(z0+z1)/2,depth=11,wall=M.shack,front=wall,fuel=85,max,extra}){
  const X=v=>x0+side*v,c=(z0+z1)/2,w=z1-z0,box=(m,a,b,y0,y1,q0,q1,o)=>solid(m,Math.min(X(a),X(b)),Math.max(X(a),X(b)),y0,y1,q0,q1,o),part=(m,a,b,d,v,y,z)=>put(m,boxGeo(a,b,d),X(v),y,z);let sign=null;
  if(name){sign=nameBoard(name,'',X(-.24),h+.42,c,-side*Math.PI/2);sign.scale.set(Math.min(1.9,w/3.9),1.35,1)}
  return fire.add({name:label,x0:Math.min(x0,X(depth)),x1:Math.max(x0,X(depth)),z0,z1,h,fuel,max,sign,build(){
    const d0=door-.8,d1=door+.8;box(front,0,1.9,0,h,z0,d0);box(front,0,1.9,0,h,d1,z1);box(front,0,1.9,2.35,h,d0,d1);box(wall,1.9,depth,0,h,z0,z1);part(M.glass,.06,2.3,1.5,1.86,1.15,door);
    put(M.wood,gable(w+.5,Math.min(2.4,w*.24),depth+.4),X(depth/2),h-.02,c,0,Math.PI/2,0);box(front,-.12,.08,h,h+1.15,z0,z1,{ghost:true});part(M.band,.4,.16,w+.35,-.1,h+1.2,c);part(M.band,.3,.12,w+.2,-.08,h-.12,c);
    for(const z of [z0+.08,z1-.08,d0,d1]){const t=z===d0||z===d1?2.4:h;part(M.mast,.16,t,.16,-.04,t/2,z)}
    for(let y=1.55;y<h-.7;y+=2.7)for(let z=z0+1.1;z<z1-.7;z+=1.9){if(y<2.4&&Math.abs(z-door)<1.5)continue;part(M.band,.1,1.45,1.05,-.03,y,z);part(M.glass,.12,1.25,.86,-.05,y,z);part(M.band,.14,1.25,.05,-.06,y,z)}extra?.()}})}

// a wall tent with its opening to the west
export function tent(fire,x,z,w=3.4,d=4.2,m=M.tent,fuel=52){return fire.add({name:'the tents',x0:x-d/2,x1:x+d/2,z0:z-w/2,z1:z+w/2,h:2.7,fuel,build(){
    for(const k of [-1,1])solid(m,x-d/2,x+d/2,0,1,z+k*w/2-.05,z+k*w/2+.05,{nocam:true});solid(m,x+d/2-.06,x+d/2,0,1,z-w/2,z+w/2,{nocam:true});put(m,gable(w+.3,1.75,d+.1),x,.97,z,0,Math.PI/2,0);
    for(const a of [-1,1])rod(M.mast,V(x+a*(d/2-.05),0,z),V(x+a*(d/2-.05),2.85,z),.05,.045,6);put(M.wood,boxGeo(d-.3,.05,w-.3),x,.025,z);put(M.shack,boxGeo(1.9,.34,.8),x+d/2-1.2,.2,z+w/2-.6);put(M.sail,boxGeo(1.8,.1,.76),x+d/2-1.2,.42,z+w/2-.6);
    for(const k of [-1,1])for(const a of [-1,1])rod(M.rope,V(x+a*d/2*.9,1,z+k*w/2),V(x+a*d/2*1.05,.02,z+k*(w/2+1.1)),.015,.015,3)}})}

// a plain frame house. face: direction of the street side, 'w' 'e' 'n' or 's'
export function frame(x0,x1,z0,z1,h,face,wall,name,line='',glass=M.glass){solid(wall,x0,x1,0,h,z0,z1);const we=face==='w'||face==='e',cx=(x0+x1)/2,cz=(z0+z1)/2,w=we?z1-z0:x1-x0,d=we?x1-x0:z1-z0,ry={s:0,e:Math.PI/2,n:Math.PI,w:-Math.PI/2}[face];
  put(M.wood,gable(w+.6,w*.3,d+.6),cx,h-.02,cz,0,ry,0);const f=(m,g,a,y,o)=>put(m,g,cx+Math.cos(ry)*a+Math.sin(ry)*(d/2+o),y,cz-Math.sin(ry)*a+Math.cos(ry)*(d/2+o),0,ry,0);
  f(M.band,boxGeo(1.3,2.3,.06),0,1.15,.02);f(M.varnish,boxGeo(1.05,2.1,.1),0,1.05,.03);for(let a=-w/2+1.2;a<w/2-.6;a+=2.1)if(Math.abs(a)>1.4){f(M.band,boxGeo(1.05,1.25,.06),a,1.6,.02);f(glass,boxGeo(.85,1.05,.1),a,1.6,.03);f(M.band,boxGeo(.05,1.05,.12),a,1.6,.03)}
  for(const a of [-w/2,w/2])f(M.band,boxGeo(.16,h,.16),a,h/2,0);if(name){const s=nameBoard(name,line,cx+Math.sin(ry)*(d/2+.12),h-.38,cz+Math.cos(ry)*(d/2+.12),ry);s.scale.set(Math.min(1.5,w/4),.95,1)}}

// a house that only fills the view, standing at height y
export const lit=mat(0xffb765,{emissive:0xff9a3c,emissiveIntensity:1.5});
export function shack(x,y,z,ry,w=4+rnd()*2.4,d=5+rnd()*3,h=2.4+rnd()*1.6,day=false){const f=(m,g,dx,dy,dz)=>put(m,g,x+Math.cos(ry)*dx+Math.sin(ry)*dz,y+dy,z-Math.sin(ry)*dx+Math.cos(ry)*dz,0,ry,0);
  if(rnd()<.3){f(M.tent,boxGeo(w*.8,1,d*.8),0,.4,0);f(M.tent,gable(w*.85,1.8,d*.82),0,.88,0);return}
  f([M.shack,M.wood,M.pale][Math.floor(rnd()*3)],boxGeo(w,h,d),0,h/2-.2,0);f(M.wood,gable(w+.4,1.4,d+.5),0,h-.22,0);f(M.varnish,boxGeo(.9,1.8,.08),-w*.22,.85,d/2);f(!day&&rnd()<.35?lit:M.glass,boxGeo(.75,.8,.08),w*.22,1.4,d/2)}

// masts of the ship fleet, seen from town
export function masts(n,x0,x1,z0,z1){for(let k=0;k<n;k++){const x=lerp(x0,x1,rnd()),z=lerp(z0,z1,rnd()),h=15+rnd()*9;rod(M.hull,V(x,0,z),V(x,h,z),.24,.08,4);for(const f of [.5,.74])rod(M.hull,V(x,h*f,z-3.4*(1.5-f)),V(x,h*f,z+3.4*(1.5-f)),.12,.08,3)}}

// yellow warning disc that floats over someone who needs help
export function helpSign(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#ffc857';g.strokeStyle='#14222d';g.lineWidth=6;g.beginPath();g.arc(32,32,27,0,7);g.fill();g.stroke();g.fillStyle='#14222d';g.fillRect(27,14,10,23);g.fillRect(27,43,10,9);
  const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:x,fog:false,depthTest:false,transparent:true}));s.scale.set(.75,.75,1);s.renderOrder=7;scene.add(s);return s}

// walk to a point, stepping sideways around whatever blocks the way. After 4 s stuck, walk straight through
export function lead(f,x,z,sp,dt){const b=f.b,ox=b.p.x,oz=b.p.z,l=Math.hypot(x-ox,z-oz)||1;f.dodge=Math.max(0,(f.dodge||0)-dt);
  if(f.stuck>4){b.p.x+=(x-ox)/l*sp*dt;b.p.z+=(z-oz)/l*sp*dt;b.face=Math.atan2(-(x-ox),-(z-oz));b.speed=sp;if((f.stuck+=dt)>5.2)f.stuck=0;return}
  if(f.dodge>0){const s=f.turn*1.25;walkFoe(b,ox+(x-ox)/l*.4-(z-oz)/l*s,oz+(z-oz)/l*.4+(x-ox)/l*s,sp,dt)}else walkFoe(b,x,z,sp,dt);
  if(Math.hypot(b.p.x-ox,b.p.z-oz)<sp*dt*.35){f.stuck=(f.stuck||0)+dt;if(f.stuck>.25&&f.dodge<=0){f.dodge=.7;f.turn=-(f.turn||1)}}else if(f.dodge<=0)f.stuck=Math.max(0,(f.stuck||0)-dt)}
