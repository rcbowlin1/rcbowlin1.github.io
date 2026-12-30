/* A squad of guards with torches: they walk their routes, see what stands in their light, and go to look when a stone lands near them.
   hid runs from 1 (nobody has noticed) down to 0 (caught). The level decides what happens then. */
import {THREE,V,scene,mat,M,person,animate,body,fighter,foeView,drawFoe,P,cam,sound,walkFoe} from './engine.js';
import {lit} from './town.js';
import {sees,inView,lookCone,facing,spin,patrol} from './stealth.js';
export function squad(outfits,{far=12,near=6.5,half=.62,power=13}={}){
  const guards=outfits.map((o,i)=>{const m=person(o);scene.add(m.g);const torch=new THREE.Group(),h=new THREE.Mesh(new THREE.CylinderGeometry(.022,.028,.6,6),M.mast),f=new THREE.Mesh(new THREE.SphereGeometry(.1,10,8),lit);f.scale.y=1.7;f.position.y=.4;torch.add(h,f);scene.add(torch);const l=new THREE.PointLight(0xffa24e,0,17,1.6);scene.add(l);
    const g={m,b:fighter(body(0,0,0)),torch,l,cone:lookCone(1,half),route:[],n:0,wait:0,face:0,base:0,sp:0,i,lure:null};g.p=g.b.p;g.v=foeView(m);return g});
  const s={guards,hid:1,seen:false,foes:()=>guards.map(g=>g.b),
    place(routes){s.hid=1;s.seen=false;guards.forEach((g,i)=>{const r=routes[i]??[[0,-300]];g.route=r.map(([x,z])=>V(x,0,z));g.n=r.length>1?1:0;g.wait=0;g.lure=null;fighter(g.b,{hp:4});g.b.v.set(0,0,0);g.b.p.copy(g.route[0]);g.b.ground=true;g.b.on=null;g.base=g.face=r.length>1?facing(g.route[0],g.route[1]):r[0][2]??0;g.sp=0})},
    hear(x,z,r=13){let n=0;for(const g of guards)if(Math.hypot(g.p.x-x,g.p.z-z)<r){g.lure={x,z,t:4.2,go:5};n++}return n},
    step(dt,clock){let worst=0;s.seen=false;if(s.hid<1)s.hid=Math.min(1,s.hid+dt*.05);const run=Math.hypot(P.v.x,P.v.z)>5;
      for(const g of guards){if(g.lure){const u=g.lure;if(Math.hypot(u.x-g.p.x,u.z-g.p.z)>1.2&&u.go>0){u.go-=dt;walkFoe(g.b,u.x,u.z,2.6,dt);g.sp=2.6;g.face=spin(g.face,facing(g.p,u),dt*6)}else{g.sp=0;u.t-=dt;g.face+=Math.sin(u.t*2)*.6*dt;if(u.t<0)g.lure=null}}else patrol(g,dt,clock);
        const p=g.p,d=Math.hypot(p.x-P.p.x,p.z-P.p.z),reach=P.crouch?near:far;g.cone.scale.setScalar(reach);if(inView(p,g.face,P.p,reach,half)&&sees(V(p.x,p.y+1.6,p.z),V(P.p.x,P.p.y+(P.crouch?.8:1.5),P.p.z)))worst=Math.max(worst,d<4?1.2:.45);if(run&&d<6)worst=Math.max(worst,.6)}
      if(worst){s.seen=true;s.hid=Math.max(0,s.hid-worst*dt);cam.hurt=Math.max(cam.hurt,.3)}return s.hid<=0},
    // mode: 'watch' shows the patch of light each man can see, 'fight' draws them as foes, anything else hides them
    draw(mode,run,t,live){for(const g of guards){const on=mode==='watch'||mode==='fight';g.m.g.visible=on&&!g.b.gone;g.torch.visible=mode==='watch';g.cone.visible=mode==='watch'&&live;if(mode==='fight')drawFoe(g.v,g.b,run);else if(on){g.m.g.position.copy(g.p);g.m.g.rotation.y=g.face;animate(g.m,'ground',g.sp,run);g.m.armR.u.rotation.x=1.15}
      const f=g.face;g.torch.position.set(g.p.x+Math.cos(f)*.36-Math.sin(f)*.32,g.p.y+1.45,g.p.z-Math.sin(f)*.36-Math.cos(f)*.32);g.l.position.copy(g.torch.position).setY(g.p.y+2);g.l.intensity=mode==='watch'?power+Math.sin(t*11+g.i*2)*1.6:0;if(g.cone.visible){g.cone.position.set(g.p.x,g.p.y+.07,g.p.z);g.cone.rotation.y=f;g.cone.material.opacity=.3+(s.seen?.12*Math.sin(t*14):0)}}}};
  return s}
// a stone thrown where the player looks. step() returns the spot when it lands
export function pebble(){const o=new THREE.Mesh(new THREE.IcosahedronGeometry(.09,0),mat(0xcfc6b4));o.visible=false;scene.add(o);let v=null;return{o,busy:()=>!!v,throw(){if(v)return false;v=V(-Math.sin(cam.yaw)*13,5.2,-Math.cos(cam.yaw)*13);o.position.set(P.p.x,P.p.y+1.5,P.p.z);o.visible=true;sound('step');return true},
  step(dt,floor=0){if(!v)return null;v.y-=13*dt;o.position.addScaledVector(v,dt);if(o.position.y>floor+.08)return null;v=null;sound('land');return o.position},reset(){v=null;o.visible=false}}}
