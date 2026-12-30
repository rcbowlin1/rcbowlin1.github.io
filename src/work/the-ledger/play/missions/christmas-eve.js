/* Era 1, The Fires A1: Christmas Eve, December 24, 1849.
   What is on record: the fire began about 6 in the morning at Dennison's Exchange, a gambling house on Kearny Street
   facing Portsmouth Square. The Parker House next door burned. The city had no fire company. Alcalde Geary had
   buildings pulled down ahead of the fire, and men caught looting were given hard labor.
   Invented for the game: the people in the tents, the looters' names, and tents on the square itself.
   The square: Kearny Street is the east side (+X), Washington Street the north (-Z), Clay Street the south. */
import {THREE,$,V,clamp,lerp,smooth,rnd,T,scene,camera,mat,M,put,flush,boxGeo,cols,nets,solid,rod,flag,nameBoard,barrel,crateBox,gable,grid,tint,fbm,atmosphere,sun,person,animate,mateo,tomas,body,P,fighter,gap,walkFoe,reel,brawl,foeView,drawFoe,state,clock,tell,fail,pass,cam,keys,sound,noiseBed} from '../core/engine.js';
import {makeFire} from '../core/fire.js';
import {ruts,tufts} from '../core/ground.js';
import {store as storeAt,tent as tentAt,shack as shackAt,masts,helpSign,lead} from '../core/town.js';

/* ---------- light: the hour before a winter sunrise ---------- */
atmosphere({fog:0x4d5878,near:25,far:520,horizon:[.33,.27,.33],top:[.035,.07,.2],glow:[.9,.42,.25],dark:[.09,.11,.19],lite:[.36,.3,.36],disc:0,stars:.9,sunDir:[.62,.42,-.38],sun:0x9db4e6,sunPower:1.9,above:0x7088bf,below:0x6b5a50,ambient:2.1,env:.75,exposure:1.15});

/* ---------- the square ---------- */
const MUD=new THREE.Color(0x8f7760),WET=new THREE.Color(0x6b584a),GRASS=new THREE.Color(0x5c6040),DARK=new THREE.Color(0x3b4538);
const slope=(x,z)=>x<-38?(-38-x)*.16*smooth(0,30,-38-x)+smooth(60,240,-x)*55*fbm(x*.01,z*.01):0;
grid(120,120,(u,v)=>{const x=lerp(-330,150,u**.8),z=lerp(-240,240,v);return[x,x>95?-(x-95)*.05:slope(x,z),z]},([x,y,z])=>{tint.copy(MUD).lerp(WET,smooth(.45,.62,fbm(x*.17,z*.17))).lerp(GRASS,smooth(.55,.7,fbm(x*.09+5,z*.09))*(Math.abs(x)<26&&Math.abs(z)<26?.5:.15));if(x<-45)tint.lerp(DARK,.7)});
cols.push({x0:-60,x1:60,y0:-3,y1:0,z0:-60,z1:60,ship:0,nocam:true});
const puddle=mat(0x2c2f3a,{roughness:.06,metalness:.5,flatShading:false});
for(let k=0;k<26;k++){const x=lerp(-26,29,rnd()),z=lerp(-34,34,rnd()),g=new THREE.CircleGeometry(.6+rnd()*1.7,14);g.rotateX(-Math.PI/2);g.scale(1,1,.45+rnd()*.5);put(puddle,g,x,.012+k*.0004,z,0,rnd()*3,0)}
ruts([[24,-40,24,40],[-36,-34,46,-33],[-36,34,30,35],[-30,30,20,-28]]);
tufts(900,d=>{const x=-26+d()*48,z=-34+d()*68;return Math.abs(x+4)<3&&Math.abs(z)<3?null:[x,.0,z]},0x6d7f4a);
// edges of the play area
for(const [a,b,c,d] of [[-38,-36.5,-45,45],[48,49,-45,45],[-45,49,-42,-40.5],[-45,49,40.5,42]])cols.push({x0:a,x1:b,y0:0,y1:14,z0:c,z1:d,ship:0,nocam:true});
solid(M.shack,27.2,30,0,.16,-32,36,{nocam:true});                                   // plank walk on Kearny Street
// liberty pole
rod(M.mast,V(-4,0,0),V(-4,15,0),.16,.07,10);solid(M.shack,-4.6,-3.4,0,.35,-.6,.6,{nocam:true});flag('us',-3.9,14.6,0);cols.push({x0:-4.15,x1:-3.85,y0:0,y1:15,z0:-.15,z1:.15,ship:0,nocam:true});
// the old adobe custom house, which will not burn
solid(M.adobe,-36,-27.5,0,3.1,-12,9,{});put(M.tile,gable(10.6,2,22.4),-31.7,3.05,-1.5);for(const z of [-9,-5.5,2.5,6])put(M.glass,boxGeo(.1,1.1,.9),-27.48,1.7,z);put(M.varnish,boxGeo(.12,2.2,1.3),-27.46,1.1,-1.5);
for(const z of [-11,-7,-3.6,.6,4,8])rod(M.mast,V(-25.4,0,z),V(-25.4,2.55,z),.1,.09,7);put(M.tile,boxGeo(3,.12,21.4),-26.1,2.75,-1.5,0,0,-.13);
// houses that only fill the view: Washington Street, Clay Street, the slope to the west
const shack=(x,z,ry)=>shackAt(x,slope(x,z),z,ry);
for(let x=-33;x<29;x+=7.4)shack(x+rnd(),-46-rnd()*2,0);for(let x=-33;x<34;x+=7.2)shack(x+rnd(),46.5+rnd()*2,Math.PI);
for(let k=0;k<120;k++){const x=-52-rnd()*150,z=lerp(-150,150,rnd());shack(x,z,Math.PI/2+(rnd()-.5)*.7)}
for(let k=0;k<26;k++){const z=lerp(-120,120,rnd());if(Math.abs(z)<42&&k%2)continue;shack(Math.abs(z)<42?58+rnd()*26:lerp(-40,86,rnd()),Math.abs(z)<42?z:Math.sign(z)*(56+rnd()*70),rnd()<.5?0:Math.PI/2)}
// masts of the ship fleet, two blocks east in the cove
masts(54,104,174,-150,150);
// water barrels
const WATER=[V(-15,0,-6),V(9,0,-9),V(15.5,0,9.5)];for(const w of WATER)for(const [a,b] of [[0,0],[.85,.25],[.3,.9]])barrel(w.x+a,0,w.z+b,0);
for(const w of WATER)put(puddle,new THREE.CircleGeometry(.27,12).rotateX(-Math.PI/2),w.x,.945,w.z);
crateBox(-12,0,-9.5,1,0);crateBox(-10.9,0,-9.9,.8,0);crateBox(-17,0,9.6,1,0);crateBox(-17.9,0,9.9,.8,0);crateBox(2,0,24,1,0);
flush();

/* ---------- what can burn ---------- */
const fire=makeFire({wind:[-1,.12],spread:.031,reach:13});
// a frame building on the east side of Kearny Street, with a recessed doorway at z = door
const store=(name,z0,z1,h,door,o)=>storeAt(fire,{name,x0:30,z0,z1,h,door,...o,fuel:o.fuel*1.5});
const elDorado=store('EL DORADO',-31,-18.4,4.6,-24.6,{label:'the El Dorado',wall:M.tent,front:M.pale,fuel:62});
const parker=store('PARKER HOUSE',-17,-3.6,6.6,-13.6,{label:'the Parker House',wall:M.pale,front:M.band,fuel:105,extra(){ // two floors and a gallery over the street
  solid(M.wood,27.2,30,3.42,3.6,-16.6,-4,{nocam:true});for(const z of [-16.4,-12.2,-8.2,-4.2])rod(M.mast,V(27.4,0,z),V(27.4,6.1,z),.09,.08,8);solid(M.wood,27,30,6.1,6.22,-16.7,-3.9,{nocam:true,ghost:true});
  for(const [a,b] of [[-16.6,-8.7],[-6.9,-4]]){solid(M.band,27.3,27.42,4.35,4.45,a,b,{ghost:true});cols.push({x0:27.25,x1:27.45,y0:3.6,y1:4.45,z0:a,z1:b,ship:0,nocam:true});for(let z=a+.2;z<b;z+=.42)put(M.band,boxGeo(.06,.8,.06),27.36,4,z)}}});
const dennison=store('DENNISON’S EXCHANGE',-2.6,9.4,5,3.4,{label:'Dennison’s Exchange',wall:M.shack,front:M.ochre,fuel:88});
const stores=store('PROVISIONS',11,18.4,3.6,14.6,{label:'the provision store',front:M.wood,fuel:66});
const eating=store('RESTAURANT',19.8,26,3.5,23,{label:'the restaurant',front:M.blue,fuel:62});
const south=store('DRY GOODS',27.6,35,4,31.2,{label:'the dry goods store',front:M.pale,fuel:70});
// a cargo net the lodgers hung from the gallery
{const n={a:V(25.35,0,-7.8),b:V(27.1,3.6,-7.8),side:V(0,0,1),foot:V(24.9,0,-7.8),exit:V(28,3.6,-7.8),w0:1.9,w1:1.7,ship:0,noCatch:true},u=n.b.clone().sub(n.a).normalize();n.n=V(-u.y,u.x,0);nets.push(n);
 const at=(t,q)=>n.a.clone().lerp(n.b,t).addScaledVector(n.side,q*lerp(n.w0,n.w1,t)/2);for(let k=-2;k<=2;k++)rod(M.rope,at(0,k/2),at(1.02,k/2),.03,.03,4);for(let t=.08;t<1;t+=.1)rod(M.ratline,at(t,-1),at(t,1),.028,.028,4);for(const q of [-1,1])put(M.cloth,boxGeo(.1,.45,.12),at(.4,q).x-.05,at(.4,q).y,at(.4,q).z)}
flush();
const tent=(x,z,w,d,m)=>tentAt(fire,x,z,w,d,m);
const tA=tent(20,-13),tB=tent(21,2),tC=tent(18.5,18),tD=tent(10.5,24,3.2,3.8),tE=tent(11,-22,3.8,4.6),spare=[[14.5,-4],[13.5,5],[21.5,-24],[6,-14],[4.5,14],[3,-29],[-2,30]].map(([x,z],i)=>tent(x,z,3+i%3*.4,3.6+i%2*.6,i%3?M.tent:M.sail));
// sparks that land around the adobe late in the mission
const sparks=[[-24.7,-8.5],[-24.7,7.6],[-17.3,9.8]].map(([x,z])=>fire.flame({x0:x-.6,x1:x+.6,z0:z-.6,z1:z+.6,h:2,top:.9,n:9}));
fire.ready();

/* ---------- people ---------- */
const SAFE=V(-21,0,0);
// kind: walk (follows you), carry (over your shoulders), lower (down a rope from the gallery)
const folk=[
  {who:'the cook from Lima',s:tB,kind:'walk',at:[19.5,0,2],look:{coat:0x8a5a3a,pants:0x3d3a38,hat:0xb79a62,brim:.3,skin:0x9a6a46}},
  {who:'the man with fever',s:tA,kind:'carry',at:[18.4,0,-13],look:{coat:0xb8ac90,pants:0x4b4a4a,hat:null,skin:0xd6ab8a,hair:0x6b4526,tash:true}},
  {who:'the lodger',s:parker,kind:'lower',at:[28.6,3.6,-5.6],look:{coat:0x2b2b33,pants:0x55504a,hat:0x15151a,brim:.24,skin:0xd9ae8c,scarf:0xe8e2d4}},
  {who:'the laundress',s:tC,kind:'walk',at:[17,0,18],look:{coat:0x7d3f4c,pants:0x4b3a3a,hat:null,skirt:0x4d5f74,scarf:0xc9b07a,skin:0xa8744e}},
  {who:'the guitar player',s:elDorado,kind:'carry',at:[31,.16,-24.6],look:{coat:0x37503f,pants:0x3a3430,hat:null,skin:0xa8744e,sash:0xb03a2a}}];
const NEED=4;
for(const f of folk){f.m=person(f.look);if(f.small)f.m.g.scale.setScalar(f.small);f.b=fighter(body(...f.at));f.sign=helpSign();scene.add(f.m.g)}
const looters=[{coat:0x3d3a34,pants:0x2c2b2e,hat:0x201d1a,brim:.26,skin:0xd2a37f,scarf:0x7a2f22,tash:true},{coat:0x6a5a3a,pants:0x33302c,hat:0x4a3522,brim:.3,skin:0xd2a37f,hair:0x7a4a22}].map((l,i)=>{const m=person(l);scene.add(m.g);return{m,v:foeView(m),b:fighter(body(14.6,0,16.6+i*2.6)),home:V(14.6+i*.5,0,16.6+i*2.6)}});
// people who are only there to be seen: a bucket line, Alcalde Geary, men running from the fire
const coats=[0x51606e,0x7a4a35,0x8f7d5a,0x46553f,0x5c4660,0x9c8f78,0x394a5c],extra=(o)=>{const m=person(o);m.g.traverse(c=>c.castShadow=false);scene.add(m.g);return m};
const line=[...Array(7)].map((_,i)=>({m:extra({coat:coats[i],pants:0x3d3833,hat:[0x2a221c,0x8c6d44,0x4a3a2c][i%3],brim:.22+i%3*.05,skin:[0xd6ab8a,0xa8744e,0xb9835a][i%3],tash:i%2===0}),x:lerp(-13,24.6,i/6),z:lerp(-4,1.5,i/6)}));
const geary=extra({coat:0x23262e,pants:0x2b2b30,hat:0x111114,brim:.24,skin:0xd9ae8c,sash:0x111114,scarf:0xf0ece0,tash:true});
const runners=[...Array(4)].map((_,i)=>({m:extra({coat:coats[6-i],pants:0x45403a,hat:i%2?0x3a2d20:null,skin:0xc99c78}),t:i*4.1,z:[-19,8,27,-6][i]}));
const pailGeo=new THREE.CylinderGeometry(.17,.13,.27,12),pail=new THREE.Mesh(pailGeo,M.varnish);pail.position.set(0,-.42,0);tomas.armR.k.add(pail);for(const l of line){const q=new THREE.Mesh(pailGeo,M.varnish);q.position.set(0,-.42,0);l.m.armR.k.add(q)}
// the alarm bell, Geary's rope and hooks, and the thief
const BELL=V(-7.4,0,0),bell=new THREE.Mesh(new THREE.CylinderGeometry(.1,.27,.34,14),M.brass);bell.position.set(-7.4,1.75,0);scene.add(bell);rod(M.mast,V(-7.4,0,-.5),V(-7.4,2.2,-.5),.07,.06,6);rod(M.mast,V(-7.4,0,.5),V(-7.4,2.2,.5),.07,.06,6);rod(M.mast,V(-7.4,2.15,-.65),V(-7.4,2.15,.65),.06,.06,6);flush();
const HOOKS=[V(29.6,2.4,30),V(29.6,2.4,34.2)],HAUL=V(20.5,0,32.4),GEARY=V(17.2,0,36.6),rope=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,1,6),M.rope),rope2=rope.clone();scene.add(rope,rope2);
const between=(m,a,b)=>{m.position.lerpVectors(a,b,.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())};
const crew=[[20.3,29.8],[20.3,35]].map(([x,z],i)=>({m:extra({coat:coats[i+2],pants:0x3d3833,hat:i?null:0x2a221c,skin:0xc99c78,tash:!i}),x,z}));
const thief={m:person({coat:0x4b3b52,pants:0x2c2b2e,hat:0x2b2420,brim:.18,skin:0xd2a37f,scarf:0x2f2f36}),b:fighter(body(-8,0,-22)),i:0,out:false};scene.add(thief.m.g);thief.v=foeView(thief.m);
const LOOP=[V(2,0,-17),V(1,0,20),V(-12,0,17),V(-13,0,-14)],purse=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),M.varnish);scene.add(purse);
// the El Dorado's jammed door
const door={hp:3,mesh:new THREE.Group(),col:{x0:29.9,x1:30.1,y0:0,y1:2.35,z0:-25.4,z1:-23.8,ship:0,nocam:true}};{const q=new THREE.Mesh(boxGeo(.12,2.2,1.5),M.varnish),c=new THREE.Mesh(boxGeo(.16,.14,1.9),M.shack);c.position.set(-.05,.2,0);c.rotation.x=.25;q.castShadow=true;door.mesh.add(q,c);door.mesh.position.set(29.98,1.25,-24.6);scene.add(door.mesh);cols.push(door.col)}

/* ---------- rules ---------- */
// the five jobs, in order. Each one opens the next
const JOBS=['bell','folk','break','sparks','thief'];let job='bell',jobAt=0,rings=0,ringT=0,hook=false,hooked=0,hauling=false,pull=0,stroke=0,hasPurse=false;
const next=j=>{job=j;jobAt=clock},flat=(a,x,z)=>Math.hypot(P.p.x-x,P.p.z-z)<a,nearHook=()=>hook&&hooked<2&&HOOKS.slice(hooked).some(h=>flat(1.9,h.x-.9,h.z)),nextHook=()=>HOOKS[hooked],alight=()=>sparks.filter(s=>s.level>0);
let saved=0,lost=0,target=null,pick=0,lastFire='Dennison’s Exchange',lowering=0;
const carried=()=>folk.find(f=>f.state==='carried'),following=()=>folk.filter(f=>f.state==='follow'),waiting=()=>folk.filter(f=>f.state==='trapped');
const guarded=f=>f.s===tC&&looters.some(l=>!l.b.out&&l.b.p.distanceTo(f.b.p)<9),shut=f=>f.s===elDorado&&door.hp>0;
const closeTo=f=>Math.hypot(P.p.x-f.b.p.x,P.p.z-f.b.p.z)<2.2&&Math.abs(P.p.y-f.b.p.y)<1.3;
const reachable=()=>[...folk].filter(f=>(f.state==='trapped'||f.state==='down')&&closeTo(f)&&!guarded(f)&&!shut(f)).sort((a,b)=>a.b.p.distanceTo(P.p)-b.b.p.distanceTo(P.p))[0];
const timeLeft=f=>f.s.state==='burning'?(.74-f.s.burn)*f.s.fuel:45+(1-f.s.heat)*70+fire.distTo(dennison,f.b.p)*3;
const barrelNear=()=>WATER.find(w=>Math.hypot(P.p.x-w.x-.3,P.p.z-w.z-.3)<2.2);
function home(f){f.state='safe';saved++;f.slot=saved;sound('bell');tell('Mateo',[`${saved} out.`,'Sit, sit. You are safe here.','Another. Good. Go!','Gracias a Dios.'][saved%4]+(saved===NEED?' That is four. One more, if you can.':''))}
function lose(f){f.state='lost';lost++;sound('heavy');if(f.s===parker)f.b.p.y=0;if(lost>folk.length-NEED)return fail(`The fire took too many. Tomás brought out ${saved} of the ${NEED} he needed.`);tell('Mateo',`We were too late for ${f.who}. Keep going, Tomás.`)}
function finish(){if(job==='folk'&&saved+lost===folk.length&&saved>=NEED){next('break');sound('bell');tell('Alcalde Geary','You there! I need hands on a rope, or we lose the next street too!')}}
// Geary's firebreak: two hooks on the last building of the row, then haul with A and D by turns
function stepBreak(dt){if(job!=='break'){if(JOBS.indexOf(job)<2)south.heat=Math.min(south.heat,.9);return}south.heat=Math.min(south.heat,.9);P.lowering=hauling;
  if(hauling){P.face=-Math.PI/2;pull=Math.max(0,pull-dt*.04);const want=stroke%2?'KeyD':'KeyA',other=stroke%2?'KeyA':'KeyD';if(keys[want]&&!keys[other]){stroke++;pull+=.065;P.push=.24;sound('rope');if(stroke%4===0)cam.shake=.08}
    if(pull>=1){hauling=P.lowering=false;fire.collapse(south);cam.shake=.4;next('sparks');for(const s of sparks)s.level=.25;tell('Alcalde Geary','Down she goes! There is nothing left here for it to eat.');return}}
  if(clock-jobAt>BREAK_TIME){hauling=P.lowering=false;fail('The fire crossed Clay Street before the building came down.')}}
const BREAK_TIME=75,SPARK_TIME=70;
function stepSparks(dt){if(job!=='sparks')return;for(const s of sparks)if(s.level>0){if(s.wet>0){s.level=0;sound('bell');continue}s.level=Math.min(1,s.level+dt*.75/SPARK_TIME*1.4)}
  if(!alight().length){next('thief');thief.b.p.set(-13,0,-14);thief.i=0;tell('Mateo','That man has the laundress’s purse! The one running!')}
  else if(clock-jobAt>SPARK_TIME)fail('The sparks caught the adobe’s porch, with everyone Tomás saved beside it.')}
function stepThief(dt){const b=thief.b;if(job!=='thief')return;if(b.out){b.v.x*=.9;b.v.z*=.9;return}
  if(reel(b,dt))return;const to=LOOP[thief.i],l=Math.hypot(to.x-b.p.x,to.z-b.p.z);if(l<1.6)thief.i=(thief.i+1)%LOOP.length;const g=gap(b);lead(thief,to.x,to.z,g>16?4.2:5.3,dt)}
fire.onIgnite=s=>{if(s.name!=='the tents'||!lastFire.includes('tents'))lastFire=s.name;const f=folk.find(f=>f.s===s&&f.state==='trapped');if(f&&state==='play')tell('Mateo',`${s.name[0].toUpperCase()+s.name.slice(1)}! ${f.who[0].toUpperCase()+f.who.slice(1)} is still in there!`)};
fire.onGone=()=>{sound('heavy');cam.shake=Math.max(cam.shake,.12)};
const roar=noiseBed(260,.5),crackle=noiseBed(2300,1.2);

function stepFolk(dt){
  for(const f of folk){
    if(f.state==='trapped'&&f.s.burn>.74)lose(f);
    else if(f.state==='carried'){f.b.p.copy(P.p);if(Math.hypot(P.p.x-SAFE.x,P.p.z-SAFE.z)<6){P.carry=false;f.b.p.y=0;home(f)}}
    else if(f.state==='follow'&&Math.hypot(f.b.p.x-SAFE.x,f.b.p.z-SAFE.z)<16)f.state='flee'; // close enough to run the rest alone
    else if(f.state==='follow'||f.state==='flee'){const to=f.state==='flee'?SAFE:P.p,l=Math.hypot(to.x-f.b.p.x,to.z-f.b.p.z);
      if(l>(f.state==='flee'?.5:1.7))lead(f,to.x,to.z,f.state==='flee'?5:l>5?6.6:4.6,dt);else{walkFoe(f.b,to.x,to.z,0,dt);f.b.speed=0}
      if(Math.hypot(f.b.p.x-SAFE.x,f.b.p.z-SAFE.z)<6)home(f)}
    else if(f.state==='safe'){const a=f.slot*.75,x=SAFE.x-3.2+Math.cos(a)*2.6,z=SAFE.z+Math.sin(a)*4.6,l=Math.hypot(x-f.b.p.x,z-f.b.p.z);if(l>.3)lead(f,x,z,2.4,dt);else f.b.speed=0}}
  // the lodger goes down on a rope while E is held
  const f=folk[2];lowering=0;if(f.state==='trapped'&&closeTo(f)&&keys.KeyE&&P.stun<=0){lowering=1;P.lowering=true;f.down=(f.down||0)+dt/2.6;if(f.down>=1){f.state='flee';f.b.p.set(26,0,-5.6);f.b.ground=true;tell('The lodger','Bless you, sir! I am running!')}}else P.lowering=false}
function stepLooters(dt){for(const l of looters){if(reel(l.b,dt))continue;const b=l.b,here=gap(b)<8&&P.mode==='move'&&Math.hypot(P.p.x-16,P.p.z-18)<11;
    if(here){if(!l.seen){looters.forEach(o=>o.seen=true);tell('Looter','This tent is ours. Walk on.')}brawl(b,dt)}
    else{b.wind=0;if(Math.hypot(l.home.x-b.p.x,l.home.z-b.p.z)>.4)walkFoe(b,l.home.x,l.home.z,2,dt);else{walkFoe(b,l.home.x,l.home.z,0,dt);b.speed=0;b.face=-Math.PI/2}}}}
function stepAir(dt){const smoke=fire.smokeAt(P.p),heat=fire.heatAt(P.p);let hurt=smoke>.3?smoke*.42*(P.crouch?.15:1):0;if(heat>0)hurt+=heat*1.15;
  if(hurt>.02){P.hp-=hurt*dt;P.calm=Math.min(P.calm,3);cam.hurt=Math.max(cam.hurt,Math.min(.75,hurt*.8));if(P.hp<=0)fail('Tomás was overcome by the smoke. Crouch with C to stay under it, and throw water before you go in.')}}
function choose(){pick-=1/90;const list=waiting();if(target&&target.state==='trapped'&&pick>0)return;pick=2;target=list.sort((a,b)=>timeLeft(a)+a.b.p.distanceTo(P.p)*.7-timeLeft(b)-b.b.p.distanceTo(P.p)*.7)[0]||null}

export default {
  title:'Christmas Eve',passTitle:'The Exchange',spawn:V(-8,0,6),face:-Math.PI/2,yaw:-Math.PI/2,talkFace:-.45,minEye:.35,titleFocus:V(14,0,0),
  intro:'San Francisco, December 24, 1849, near six in the morning. Fire has broken out in a gambling house on Portsmouth Square, and people are asleep in the tents beside it. The city has no fire company, so Tomás will have to be one. Five people need help, and then the fire has to be stopped.',
  history:{when:'December 24, 1849',
    then:['In May 1848 Sam Brannan showed gold to a crowd here in Portsmouth Square. Nineteen months later, gambling houses and hotels line its east side, built in a hurry from boards and canvas.',
      'About six in the morning, fire breaks out in Dennison’s Exchange, a gambling house on Kearny Street. The Parker House hotel is next door. The city has no fire company. This is San Francisco’s first great fire.'],
    today:'Portsmouth Square is still there. It is a one-block park in Chinatown, on Kearny Street between Clay and Washington, at the edge of the Financial District.',
    real:'The fire, Dennison’s Exchange, the Parker House and Alcalde Geary are on record. So is his order to tear down buildings to stop the fire. Which building came down, the bell, the sparks and the purse are invented. So are Tomás, Mateo, the looters you fight and the five people you rescue.'},
  controls:[['W A S D','walk and climb'],['Mouse','look around'],['Shift','run'],['E','use, help someone up, fill a bucket'],['Left click','throw water, punch, break a door'],['A and D','haul the rope, by turns'],['C','crouch under the smoke'],['Space','jump, or climb a net'],['Right click','block'],['F','shove'],['Esc','pause']],
  koText:'The looters knocked Tomás out. Hold the right mouse button to block, or hit them while they draw back.',carryFight:'Left click: set them down and fight',
  talk:[['Mateo Ruiz','Tomás. Get up. That light is not the dawn.'],['Tomás','It is not yet six. What is burning?'],
    ['Mateo Ruiz','Dennison’s Exchange, on Kearny Street. The Parker House is next door, and it is all boards and paint.'],['Tomás','There are people asleep in those tents.'],
    ['Mateo Ruiz','Five who cannot get out alone. Ring the bell for the rest. Bring them to me at the old adobe. Mud brick does not burn.'],['Tomás','And the fire company?'],
    ['Mateo Ruiz','There is none, amigo. There are barrels of water and there is us.'],['Tomás','Then we should stop talking.']],
  titleCam(t){camera.position.set(-1+Math.sin(t*.1)*2,3.4,13);camera.lookAt(20,5.2,-3)},talkCam(){camera.position.set(-11.4,1.85,8.4);camera.lookAt(0,1.75,1.9)},
  foes:()=>job==='thief'?[thief.b]:looters.map(l=>l.b),
  goal(){return`Step ${JOBS.indexOf(job)+1} of 5. ${this.task()}`},
  task(){if(job==='bell')return'Ring the bell and wake the square.';if(job==='break')return!hook?'Get the rope and hooks from Alcalde Geary.':hooked<2?`Hook the corner posts of the dry goods store (${2-hooked} left).`:hauling?'Press A, then D, to haul the building down.':'Take hold of the rope.';
    if(job==='sparks')return`Sparks are landing by the adobe. Throw water on ${alight().length>1?`all ${alight().length} fires`:'the last fire'}.`;if(job==='thief')return hasPurse?'Take the purse to Mateo.':thief.b.out?'Take back the purse.':'Catch the thief.';const c=carried();if(c)return`Carry ${c.who} to Mateo at the adobe.`;if(following().length)return`Lead ${following().length>1?'them':following()[0].who} to Mateo at the adobe.`;const f=target;if(!f)return'Get everyone to the adobe.';
    if(guarded(f))return'Looters are robbing the laundress’s tent. Drive them off.';if(shut(f))return'The El Dorado’s door is jammed. Break it with your fists.';if(f.kind==='lower')return P.p.y>3?'Hold E to lower the lodger on a rope.':'Climb the net to the Parker House gallery.';
    return f.s.state==='burning'?`Hurry! Get ${f.who} out of the fire.`:`Find ${f.who}.`},
  mark(){if(job==='bell')return V(-7.4,2.5,0);if(job==='break')return!hook?GEARY.clone().setY(2.3):hooked<2?nextHook().clone().setY(3):hauling?null:HAUL.clone().setY(1.6);if(job==='sparks'){const s=(P.bucket?alight().map(s=>V(s.x0+.6,1.8,s.z0+.6)):WATER.map(w=>w.clone().setY(1.6))).sort((a,b)=>a.distanceTo(P.p)-b.distanceTo(P.p))[0];return s||null}if(job==='thief')return hasPurse?SAFE.clone().setY(2.4):thief.b.p.clone().add(V(0,thief.b.out?.9:2.3,0));if(carried()||following().length)return SAFE.clone().setY(2.4);return target?target.b.p.clone().add(V(0,2.3,0)):null},
  track:()=>job==='break'?{red:(clock-jobAt)/BREAK_TIME,blue:hooked===2?pull:null,hot:clock-jobAt>50,text:hauling?'Haul it down before the fire crosses':'The fire is close to Clay Street'}:job==='sparks'?{red:(clock-jobAt)/SPARK_TIME,blue:null,hot:clock-jobAt>45,text:'The porch will catch'}:job==='thief'?{red:1,blue:hasPurse?1:clamp(1-gap(thief.b)/30,0,1),text:hasPurse?'You have the purse':'Catch him with a punch'}:({red:fire.share(),blue:null,hot:waiting().some(f=>f.s.state==='burning'),text:`The fire has reached ${lastFire}`}),
  pips:()=>job!=='folk'?{label:'Steps',on:JOBS.map((_,i)=>i<JOBS.indexOf(job)?'good':'wait')}:({label:'Rescued',on:folk.map((_,i)=>i<saved?'good':i>=folk.length-lost?'lost2':'wait')}),
  prompt(){if(lowering)return`Hold E: lowering ${Math.round(folk[2].down*100)}%`;if(job==='bell'&&flat(2.2,BELL.x,BELL.z))return`E: ring the bell (${3-rings} more)`;if(job==='break'){if(!hook&&flat(2.6,GEARY.x,GEARY.z))return'E: take the rope and hooks';if(nearHook())return'E: set the hook';if(hooked===2)return hauling?stroke%2?'Press D':'Press A':flat(2.4,HAUL.x,HAUL.z)?'E: take hold of the rope':''}if(job==='thief'&&thief.b.out&&!hasPurse&&flat(2.2,thief.b.p.x,thief.b.p.z))return'E: take back the purse';const f=!P.carry&&reachable();if(f)return f.kind==='lower'?`Hold E: lower ${f.who} on a rope`:f.kind==='carry'?`E: lift ${f.who}`:`E: help ${f.who}`;
    if(!P.carry&&!P.bucket&&barrelNear())return'E: fill a bucket';if(shut(folk[4])&&Math.hypot(P.p.x-29,P.p.z+24.6)<2)return`Left click: break the door (${door.hp} more)`;
    const hot=fire.list.some(s=>s.state==='burning'&&fire.distTo(s,P.p)<5);if(P.bucket&&hot)return'Left click: throw the water';if(!P.crouch&&fire.smokeAt(P.p)>.45)return'C: crouch under the smoke'},
  use(){if(job==='bell'&&flat(2.2,BELL.x,BELL.z)&&clock>ringT){ringT=clock+.45;rings++;sound('bell');P.push=.3;if(rings===3){next('folk');tell('Mateo','They are waking! Go, bring the ones who cannot run!')}return}
    if(job==='break'){if(!hook&&flat(2.6,GEARY.x,GEARY.z)){hook=true;P.bucket=false;sound('rope');tell('Alcalde Geary','One hook on each corner post. Then pull with my men.');return}if(nearHook()){hooked++;sound('heavy');return}if(hooked===2&&!hauling&&flat(2.4,HAUL.x,HAUL.z)){hauling=true;P.p.set(HAUL.x,0,HAUL.z);P.v.set(0,0,0);return}if(hauling){hauling=P.lowering=false;return}}
    if(job==='thief'&&thief.b.out&&!hasPurse&&flat(2.2,thief.b.p.x,thief.b.p.z)){hasPurse=true;sound('land');return}
    const f=!P.carry&&reachable();if(f){if(f.kind==='lower')return;P.bucket=false;sound('land');if(f.kind==='carry'){f.state='carried';P.carry=true}else{f.state='follow';tell(f.who[0].toUpperCase()+f.who.slice(1),['I am with you.','Which way?','Go, go!'][saved%3])}return}
    if(!P.carry&&!P.bucket&&barrelNear()){P.bucket=true;sound('splash')}},
  dropCarry(){const f=carried();P.carry=false;if(f){f.state='down';f.b.p.set(P.p.x-Math.sin(P.face)*-.7,P.p.y,P.p.z)}},
  beforeStrike(){if(!P.bucket)return false;P.bucket=false;P.push=.42;P.face=cam.yaw;sound('splash');fire.throwWater(P.p,P.face);const n=fire.douse(V(P.p.x-Math.sin(P.face)*2.6,0,P.p.z-Math.cos(P.face)*2.6),2.6);if(n)sound('rope');return true},
  onSwing(){if(shut(folk[4])&&Math.abs(P.p.z+24.6)<1.5&&P.p.x>27.6&&P.p.x<30&&-Math.sin(P.face)>.4){door.hp--;cam.shake=.18;sound('heavy');if(!door.hp){door.col.y0=-61;door.col.y1=-60;tell('Tomás','Open. The house can bill me.')}}},
  reset(){fire.reset();fire.ignite(dennison,.13);saved=lost=0;job='bell';jobAt=rings=ringT=hooked=pull=stroke=0;hook=hauling=hasPurse=false;fighter(thief.b,{hp:1});thief.b.v.set(0,0,0);thief.b.p.set(-13,0,-14);thief.b.ground=true;thief.i=thief.stuck=thief.dodge=0;lastFire='Dennison’s Exchange';door.hp=3;door.col.y0=0;door.col.y1=2.35;
    for(const f of folk){fighter(f.b);f.b.v.set(0,0,0);f.b.p.set(...f.at);f.b.ground=true;f.state='trapped';f.down=f.stuck=f.dodge=0}for(const l of looters){fighter(l.b);l.b.v.set(0,0,0);l.b.p.copy(l.home);l.b.ground=true;l.seen=false}target=null;pick=0;choose()},
  step(dt){fire.step(dt);stepAir(dt);if(state!=='play')return;stepLooters(dt);if(state!=='play')return;stepFolk(dt);if(state!=='play')return;choose();
    if(job==='bell'&&clock>25)next('folk'); // people wake on their own if nobody rings
    finish();stepBreak(dt);if(state!=='play')return;stepSparks(dt);if(state!=='play')return;stepThief(dt);
    if(hasPurse&&flat(6,SAFE.x,SAFE.z))pass()},
  draw(dt,t,live){const run=state==='pause'?0:dt;fire.draw(run,t,state==='title'||state==='talk'?V(8,0,2):P.p);if(live){const h=fire.smokeAt(P.p);roar(.12+h*.35+fire.share()*.25);crackle(.02+h*.09)}else{roar(.05);crackle(0)}
    pail.visible=P.bucket;door.mesh.visible=door.hp>0&&elDorado.state!=='gone';
    mateo.g.position.set(...(state==='talk'?[-7.1,0,4.1]:[-19.6,0,1.4]));mateo.g.rotation.y=state==='talk'?2.65:Math.atan2(-(P.p.x+19.6),-(P.p.z-1.4));animate(mateo,'ground',0,run);
    for(const f of folk){const g=f.m.g,b=f.b;g.visible=f.state!=='lost'&&!(f.state==='trapped'&&shut(f));f.sign.visible=live&&f.state==='trapped'&&f!==target;f.sign.position.set(b.p.x,b.p.y+2.5,b.p.z);
      if(f.state==='carried'){const a=P.face+Math.PI/2;g.position.set(P.p.x-Math.sin(a)*.85,P.p.y+1.22,P.p.z-Math.cos(a)*.85);g.rotation.y=a;animate(f.m,'out',0,run)}
      else{g.position.copy(b.p);const lie=f.kind==='carry'&&(f.state==='trapped'||f.state==='down');g.rotation.y=lie?Math.PI/2:f.state==='trapped'?Math.PI/2:b.face;if(f.down>0&&f.state==='trapped')g.position.set(lerp(28.6,26.2,smooth(0,.25,f.down)),3.6*(1-smooth(.25,1,f.down)),-5.6);
        animate(f.m,lie?'out':f.state==='safe'&&!b.speed?'sit':f.down>0&&f.state==='trapped'?'climb':'ground',b.speed||0,run,f.state==='trapped'&&f.kind==='walk')}}
    looters.forEach(l=>drawFoe(l.v,l.b,run));drawFoe(thief.v,thief.b,run);thief.m.g.visible=job==='thief';purse.visible=job==='thief'&&!hasPurse;purse.position.set(thief.b.p.x+(thief.b.out?.7:Math.sin(thief.b.face)*.28),thief.b.out?.17:thief.b.p.y+1.05,thief.b.p.z+(thief.b.out?.3:Math.cos(thief.b.face)*.28));
    bell.rotation.x=clock<ringT+.5&&job!=='title'?Math.sin((ringT-clock)*18)*.5:0;
    const hand=V(P.p.x-.2,P.p.y+1.1,P.p.z);rope.visible=hook&&south.state!=='gone';rope2.visible=rope.visible&&hooked>0;if(rope.visible)between(rope,hooked===2?HAUL.clone().setY(1.1):hand,hooked?HOOKS[0]:P.p.clone().add(V(.5,.25,0)));if(rope2.visible)between(rope2,hooked===2?HAUL.clone().setY(1.1):hand,hooked===2?HOOKS[1]:P.p.clone().add(V(.5,.25,0)));
    for(const c of crew){c.m.g.visible=job==='break';c.m.g.position.set(c.x,0,c.z);c.m.g.rotation.y=-Math.PI/2;animate(c.m,hauling&&P.push>0?'shove':'ground',0,run)}
    line.forEach((l,i)=>{l.m.g.position.set(l.x,0,l.z);l.m.g.rotation.y=-Math.PI/2+(Math.sin(t*2.2-i*.9)>0?0:Math.PI);animate(l.m,Math.sin(t*4.4-i*1.8)>0?'shove':'ground',0,run)});
    geary.g.position.copy(GEARY);geary.g.rotation.y=-Math.PI/2-.3;animate(geary,Math.sin(t*1.3)>.2?'jabR':'ground',0,run);
    for(const r of runners){r.t=(r.t+run/14)%1.4;const x=lerp(25,-34,r.t);r.m.g.visible=r.t<1;r.m.g.position.set(x,0,r.z+Math.sin(x*.2)*1.5);r.m.g.rotation.y=Math.PI/2;animate(r.m,'ground',5.2,run)}},
  stats:()=>`Rescued: ${saved} of ${folk.length}.`,
  passHtml:()=>`<p>Set down from memory. December 24, 1849.</p><p>The fire began at Dennison’s Exchange near six in the morning. I asked four men how it started and was given five answers.</p><p>I helped ${saved===5?'five people from the square, which was all of them':'four people from the square. There were five. I have not forgotten the arithmetic'}. While they were still in their beds, men were going through their pockets.</p><p>Alcalde Geary stopped the fire by pulling down what it had not yet reached. I had one end of the rope. By the end of January the block stood again, in the same dry boards. It was Christmas Eve. I had forgotten until Mateo said so.</p>`,
  debug:{fire,jobs:()=>job+' pull'+pull.toFixed(1)+' hooks'+hooked,toJob(j){next(j);if(j==='sparks')for(const s of sparks)s.level=.25},sparks,thief,folk,looters,door,SAFE}
};
