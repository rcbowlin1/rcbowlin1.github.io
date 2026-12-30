/* A saddled horse. Tomás rides it when P.riding is true (speeds are in T in engine.js). Also used for horses that stand about. */
import {THREE,scene,bake} from './engine.js';
export function horse({coat=0x8a4f2c,mane=0x2a1a12,sock=0xe8dcc6,blanket=0xb5382c,saddle=true}={}){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);
  const part=(geo,c,x,y,z,to=b,rx=0)=>{const o=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c}));o.position.set(x,y,z);o.rotation.x=rx;to.add(o);return o},cap=(r,l)=>new THREE.CapsuleGeometry(r,l,6,14);
  part(cap(.29,.85),coat,0,1.14,.05,b,Math.PI/2).scale.set(.92,1,1.05);part(new THREE.SphereGeometry(.33,14,10),coat,0,1.17,.52).scale.set(.9,1,1);part(new THREE.SphereGeometry(.31,14,10),coat,0,1.15,-.42).scale.set(.88,1.05,.95);
  if(saddle){part(new THREE.CylinderGeometry(.305,.305,.62,16,1,true,-1.9,3.8),blanket,0,1.17,.02,b,Math.PI/2).scale.set(1,1,1.08);part(cap(.15,.2),0x4a2b18,0,1.44,.04,b,Math.PI/2).scale.set(1.15,1,.45);part(cap(.045,.16),0x4a2b18,0,1.53,-.2);part(cap(.13,.12),0x4a2b18,0,1.5,.3,b,0).scale.set(1.2,.6,.4)}
  const neck=new THREE.Group();neck.position.set(0,1.28,-.6);b.add(neck);
  part(cap(.15,.5),coat,0,.24,-.2,neck,-.7).scale.set(.75,1,1.15);part(cap(.045,.55),mane,0,.35,-.09,neck,-.7);
  part(cap(.105,.34),coat,0,.5,-.6,neck,-1.98+3.14).scale.set(.85,1,1.05);part(new THREE.SphereGeometry(.1,10,8),mane,0,.39,-.82,neck).scale.set(.8,.75,.8);
  for(const s of [-1,1]){part(new THREE.ConeGeometry(.04,.14,6),coat,s*.065,.72,-.42,neck);part(new THREE.SphereGeometry(.02,6,5),0x0d0a08,s*.088,.57,-.55,neck)}
  const tail=new THREE.Group();tail.position.set(0,1.3,.82);b.add(tail);part(cap(.06,.6),mane,0,-.32,.1,tail,-.2);
  const legs=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([s,e])=>{const u=new THREE.Group();u.position.set(s*.17,1.02,e<0?-.45:.6);b.add(u);part(cap(e<0?.085:.11,.36),coat,0,-.22,0,u);const k=new THREE.Group();k.position.y=-.5;u.add(k);part(cap(.052,.36),coat,0,-.2,0,k);part(cap(.056,.08),sock,0,-.36,0,k);part(new THREE.CylinderGeometry(.06,.075,.08,10),0x1a1512,0,-.47,-.01,k);return{u,k,s,e}});
  bake(g);scene.add(g);const me={g,b,neck,tail,legs,phase:0};
  // speed 0 stands, about 6 trots, above 8 gallops
  me.move=(x,y,z,face,speed,dt,air=false)=>{g.position.set(x,y,z);g.rotation.y=face;const run=Math.min(1,Math.max(0,(speed-7)/3)),a=Math.min(1,speed/5);me.phase+=dt*(speed?4+speed*.95:0);const q=me.phase,k=1-Math.exp(-14*dt);
    for(const l of legs){const trot=l.s*l.e>0?0:Math.PI,gal=(l.e<0?0:2.6)+(l.s<0?.5:0),w=q+trot*(1-run)+gal*run,to=air?(l.e<0?.9:-.7):Math.sin(w)*(.55+.3*run)*a,bend=air?(l.e<0?-1.3:.6):-Math.max(0,Math.cos(w))*(.8+.5*run)*a;
      l.u.rotation.x+=(to-l.u.rotation.x)*k;l.k.rotation.x+=(bend-l.k.rotation.x)*k}
    b.position.y=Math.abs(Math.sin(q))*.07*a;b.rotation.x=air?.14:Math.sin(q)*.05*run;neck.rotation.x=(speed?-.12*run+Math.sin(q)*.06*a:Math.sin(performance.now()/1900)*.05);tail.rotation.x=.25+.5*a+Math.sin(q*.7)*.12};
  return me}
