/* Era 1, The Fires A3: May Fourth, the night of May 3 to 4, 1851.
   What is on record: the fire began about 11 at night in a paint and upholstery store on the south side of
   Portsmouth Square, ran through the hollow space under the plank streets, burned for about ten hours and took
   some 18 blocks and 2,000 buildings. Witnesses blamed a man from Sydney-Town. Nobody proved it.
   Invented for the game: Paddy Keane, the boarding house, Josiah Crane, his warehouse and the man with the can.
   The street: Montgomery Street, -Z is north, +X is east toward the cove. */
import {THREE,V,clamp,lerp,smooth,rnd,scene,camera,mat,M,put,flush,boxGeo,cols,ramps,solid,rod,nameBoard,barrel,crateBox,gable,grid,tint,fbm,atmosphere,person,animate,mateo,tomas,body,P,T,fighter,gap,reel,brawl,walkFoe,foeView,drawFoe,state,clock,tell,fail,pass,cam,keys,sound,noiseBed} from '../core/engine.js';
import {makeFire} from '../core/fire.js';
import {store,shack,masts,helpSign} from '../core/town.js';

/* ---------- light: the middle of the night, lit by the fire ---------- */
atmosphere({fog:0x343a5c,near:30,far:420,horizon:[.3,.17,.2],top:[.012,.03,.13],glow:[.9,.3,.12],dark:[.05,.07,.16],lite:[.24,.17,.24],disc:0,stars:.8,sunDir:[-.45,.6,.35],sun:0xa9c2ff,sunPower:2.3,above:0x7f9be6,below:0x4a5074,ambient:2.1,env:.7,exposure:1.15});

/* ---------- the street ---------- */
const slope=(x,z)=>x<-48?smooth(48,230,-x)*46*(.6+.6*fbm(x*.012,z*.012)):0;
grid(90,90,(u,v)=>{const x=lerp(-300,170,u),z=lerp(-260,260,v);return[x,x>110?-(x-110)*.05:slope(x,z)-.03,z]},([x,y,z])=>{tint.setHex(0x5f5a5c);if(x<-48)tint.lerp(new THREE.Color(0x3d4236),.7)});
cols.push({x0:-60,x1:60,y0:-3,y1:0,z0:-100,z1:70,ship:0,nocam:true});
for(let z=52;z>-86;z-=2.3)put(M.shack,boxGeo(12.6,.1,2.24),0,-.03,z-1.15);                    // plank roadway
for(const s of [-1,1])solid(M.wood,s>0?6.3:-8,s>0?8:-6.3,0,.16,s>0?-86:-24,52,{nocam:true});    // raised walks
solid(M.wood,-8,-6.3,0,.16,-61,-32,{nocam:true});solid(M.wood,-8,-6.3,0,.16,-86,-69,{nocam:true});
const wall=(x0,x1,z0,z1)=>cols.push({x0,x1,y0:0,y1:14,z0,z1,ship:0,nocam:true});
wall(-9,9,51,52);wall(-9,9,-87,-86);wall(20.05,21,-90,55);wall(-36,-35.05,-90,55);wall(-36,21,54,55);wall(-36,21,-90,-89);
// board fences that close the back lane
solid(M.shack,-27.4,-18.6,0,3,-24.3,-24);solid(M.shack,-27.4,-18.6,0,3,-69.3,-69);
for(let k=0;k<70;k++){const x=-56-rnd()*140,z=lerp(-170,170,rnd());shack(x,slope(x,z),z,Math.PI/2+(rnd()-.5)*.7)}
for(let k=0;k<24;k++)shack(lerp(28,90,rnd()),0,lerp(-130,120,rnd()),rnd()<.5?0:Math.PI/2);
masts(46,104,170,-150,150);
for(const [x,z] of [[5.3,24],[5.2,-52]])for(const [a,b] of [[0,0],[.1,.85]])barrel(x+a,0,z+b,0);
crateBox(-12,0,-25.1,1,0);crateBox(-13.2,0,-25.2,1.1,0);crateBox(-12.6,1,-25.2,.7,0);crateBox(-20.2,0,-52,1.1,0);crateBox(-20.1,0,-50.8,.9,0);crateBox(-25.8,0,-36,1.1,0);crateBox(-17.5,0,-68.2,1,0);crateBox(5.4,0,-20,1,0);crateBox(-5.4,0,4,1.1,0);
// a hand-pumped fire engine at the south end
{const x=-4.4,z=40;put(M.red,boxGeo(1.3,.8,2.8),x,.95,z);put(M.brass,boxGeo(.5,.7,.5),x,1.65,z);for(const a of [-1,1]){rod(M.mast,V(x+a*1.15,1.55,z-1.9),V(x+a*1.15,1.55,z+1.9),.05,.05,6);for(const b of [-1,1])rod(M.varnish,V(x+a*.68,.5,z+b*.95),V(x+a*.8,.5,z+b*.95),.5,.5,14)}rod(M.rope,V(x,.9,z-1.4),V(-6,.1,z-5),.06,.06,5);cols.push({x0:x-1.2,x1:x+1.2,y0:0,y1:1.7,z0:z-1.9,z1:z+1.9,ship:0,nocam:true})}

/* ---------- Crane's warehouse: brick and iron, the one building that does not burn ---------- */
const brick=mat(0x8c6152),mortar=mat(0x6d4a40);const WH={x:8,z0:-72,z1:-56,h:7.4,door:-64};
solid(brick,8,8.6,0,WH.h,-72,-65.3);solid(brick,8,8.6,0,WH.h,-62.7,-56);solid(brick,8,8.6,3,WH.h,-65.3,-62.7);solid(brick,8.6,24,0,WH.h,-72,-56);
for(let y=.45;y<WH.h;y+=.45)put(mortar,boxGeo(.05,.05,16),7.99,y,-64);
put(M.iron,boxGeo(.5,.3,16.5),7.9,WH.h+.1,-64);for(const z of [-70,-67.4,-60.6,-58])for(const y of [1.7,5]){put(M.iron,boxGeo(.14,1.7,1.2),7.95,y,z);put(mortar,boxGeo(.18,.16,1.5),7.95,y+.95,z)}
{const s=nameBoard('J. CRANE','WAREHOUSE',7.8,4.1,-64,-Math.PI/2);s.scale.set(1.5,1.3,1)}
const gates=[-1,1].map(k=>{const q=new THREE.Mesh(boxGeo(.14,2.95,1.28),M.iron);q.position.set(8.05,1.5,-64+k*.65);scene.add(q);return q});

/* ---------- what burns ---------- */
const fire=makeFire({wind:[.25,-1],spread:.05,reach:12,flames:640,smokes:190,lights:5,power:.36});
const bld=(name,side,z0,z1,h,wallM,front,o={})=>store(fire,{name,label:'the block',side,x0:8*side,z0,z1,h,wall:wallM,front,fuel:190,max:.5,depth:side>0?12:11,...o});
const early=[bld('AUCTION ROOMS',1,37.3,51,4.6,M.shack,M.pale),bld('DRY GOODS',1,20.4,37,5.8,M.pale,M.blue),bld('HARDWARE',-1,35,51,5.4,M.shack,M.band),bld('SALOON',-1,19,34.7,4.2,M.wood,M.ochre),bld('PROVISIONS',-1,3,18.7,5.8,M.pale,M.shack)];
const late=[bld('IMPORTER',1,-8,5.6,4.4,M.shack,M.band),bld('LIQUORS',-1,-11,2.7,4.2,M.shack,M.pale),bld('HOTEL',1,-22,-8.3,6.4,M.wood,M.pale),bld('PRINTING',-1,-24,-11.3,5.6,M.pale,M.blue),
  bld('CHANDLERY',1,-39,-22.3,4.4,M.shack,M.ochre),bld('BATHS',-1,-46,-32,4.6,M.pale,M.band),bld('TOBACCO',1,-55.7,-39.3,5.4,M.shack,M.blue),bld('STORAGE',-1,-61,-46.3,5.2,M.wood,M.shack),bld('ASSAYER',-1,-84,-69,4.4,M.shack,M.pale),
  store(fire,{label:'the block',side:-1,x0:-27,z0:-40,z1:-24.4,h:3.4,wall:M.shack,fuel:190,max:.5,depth:8}),store(fire,{label:'the block',side:-1,x0:-27,z0:-55,z1:-40.4,h:3.8,wall:M.wood,front:M.pale,fuel:190,max:.5,depth:8}),store(fire,{label:'the block',side:-1,x0:-27,z0:-69,z1:-55.4,h:3.2,wall:M.pale,fuel:190,max:.5,depth:8})];
/* the boarding house, two floors you can walk through. Ground floor y 0, upper floor y 3.2
   front door x 8, z 12.8. Stairs at the back climb toward +z. The boy's room is upstairs in the front corner, the gallery door beside it */
const FLOOR=mat(0xb98d5f,{map:M.wood.map}),UP=3.2,DOOR=12.8,houseRamp={x0:17.5,x1:19.7,z0:7.4,z1:13.4,ya:0,yb:UP,ship:0};
const house=fire.add({name:'the boarding house',x0:8,x1:20,z0:6,z1:20,h:6.4,fuel:175,inside:true,keep:[FLOOR],sign:(()=>{const s=nameBoard('BOARDING HOUSE','ROOMS BY THE WEEK',7.7,7,13,-Math.PI/2);s.scale.set(1.9,1.35,1);return s})(),build(){
  const W=M.pale,I=M.shack;                                                                 // outer and inner boards
  solid(W,8,8.2,0,UP,6,DOOR-.85);solid(W,8,8.2,0,UP,DOOR+.85,20);solid(W,8,8.2,2.45,UP,DOOR-.85,DOOR+.85);        // front, ground floor
  solid(W,8,8.2,UP,6.4,6,16.3);solid(W,8,8.2,UP,6.4,18.1,20);solid(W,8,8.2,UP+2.45,6.4,16.3,18.1);                 // front, upper floor, with the gallery door
  solid(W,19.8,20,0,6.4,6,20);solid(W,8,20,0,6.4,6,6.2);solid(W,8,20,0,6.4,19.8,20);
  put(FLOOR,boxGeo(11.6,.06,13.6),14,.04,13);solid(FLOOR,8.2,17.4,UP-.2,UP,6.2,19.8);solid(FLOOR,17.4,19.8,UP-.2,UP,13.4,19.8);solid(I,8,20,6.35,6.45,6,20);put(M.wood,gable(14.6,2.4,12.6),14,6.42,13,0,Math.PI/2,0);solid(W,7.88,8.05,6.4,7.6,6,20,{ghost:true});put(M.band,boxGeo(.4,.16,14.4),7.9,7.65,13);
  for(let k=0;k<14;k++)put(FLOOR,boxGeo(2.2,.12,.46),18.6,(k+.6)*UP/14,7.4+(k+.5)*6/14);solid(I,17.3,17.4,UP,UP+1,6.2,13.4,{nocam:true}); // stairs and the rail round the stairwell
  solid(I,12.4,12.5,0,UP-.2,15.2,19.8);solid(I,8.2,12.4,0,UP-.2,15.1,15.2);                                      // a closed room downstairs
  solid(I,13,13.12,UP,6.35,6.2,8.2);solid(I,13,13.12,UP,6.35,9.8,11.6);solid(I,13,13.12,UP+2.4,6.35,8.2,9.8);solid(I,8.2,13.12,UP,6.35,11.5,11.62); // the boy's room
  for(const [x,y,z] of [[9.2,.3,7.6],[9.2,UP+.3,7.4],[15.5,UP+.3,18.9],[9.2,UP+.3,14]]){solid(M.varnish,x-.9,x+.9,y-.3,y+.05,z-.45,z+.45,{nocam:true});put(M.sail,boxGeo(1.7,.12,.8),x,y+.12,z)}put(M.varnish,boxGeo(1.6,.1,.9),14.5,.85,18);for(const a of [-.6,.6])rod(M.mast,V(14.5+a,0,18),V(14.5+a,.8,18),.05,.05,5);
  for(const z of [8.2,10.4,15.6,18])for(const y of [1.55,4.8]){if(y>3&&z>15)continue;put(M.band,boxGeo(.1,1.45,1.05),7.97,y,z);put(M.glass,boxGeo(.12,1.25,.86),7.95,y,z)}
  solid(FLOOR,5.7,8,UP-.18,UP,6,20,{nocam:true});for(const z of [6.3,10.6,15.4,19.7])rod(M.mast,V(5.9,0,z),V(5.9,UP,z),.09,.08,8);for(const [a,b] of [[6,15],[17.4,20]]){solid(M.band,5.75,5.85,UP+.85,UP+.95,a,b,{ghost:true});cols.push({x0:5.7,x1:5.88,y0:UP,y1:UP+.95,z0:a,z1:b,ship:0,nocam:true});for(let z=a+.2;z<b;z+=.45)put(M.band,boxGeo(.06,.85,.06),5.8,UP+.43,z)}
}});ramps.push(houseRamp);
const box=(x,z,w,d,h,o)=>fire.flame({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,...o});
// jets that burst up through the hollow plank street. o: seconds offset in the cycle
const jets=[[-3.6,34,0],[3.6,34,1.7],[0,20.5,.9],[-3.8,-4,.4],[3.2,-14,2],[-23,-46,.6],[-12,-65,1.6]].map(([x,z,o])=>{const f=box(x,z,2.6,1.8,3.2,{n:7}),glow=new THREE.Mesh(new THREE.PlaneGeometry(2.8,2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xff6a1c,transparent:true,opacity:0,depthWrite:false}));glow.position.set(x,.035,z);scene.add(glow);return{f,glow,o}});
const hall=box(10.7,DOOR,1.1,3,1.5,{top:.8,n:8}),stairFire=box(18.6,13.2,2.2,1.6,1.9,{y0:UP,n:8}),roomFire=box(15.8,16.2,1.4,1.4,1.3,{y0:UP,top:.8,n:6});
const oil=[box(-14,-28.6,1.3,3.6,1.3,{top:.7}),box(-23,-39,4.2,1.3,1.3,{top:.7}),box(-19.5,-63.4,1.3,3.4,1.3,{top:.7})];
// fire across the street in front of the engine, until the hose is working
const barrier=[-6,-2,2,6].map(x=>box(x,27,3.8,1.3,2.9,{n:9})),barrierCol={x0:-9,x1:9,y0:0,y1:14,z0:26.2,z1:27.8,ship:0,nocam:true};cols.push(barrierCol);
// the wrecked store that blocks the street, burning from the start
for(let k=0;k<22;k++)rod(M.hull2,V(lerp(-7.6,7.6,rnd()),rnd()*.4,-40-rnd()*3.6),V(lerp(-7.6,7.6,rnd()),.5+rnd()*2.2,-40-rnd()*3.6),.12,.1,5);wall(-8,8,-44.2,-39.6);
const wreck=[-5,0,5].map(x=>box(x,-42,4.6,2.4,3.4,{n:9})),far=[[-14,64,16],[4,72,20],[24,66,16],[-40,70,16],[46,58,14],[-64,40,12]].map(([x,z,w])=>box(x,z,w,5,9,{n:7,dark:true}));
fire.ready();flush();

/* ---------- people ---------- */
const look=(o)=>{const m=person(o);scene.add(m.g);return m};
const boy={m:look({coat:0x6f7f5c,pants:0x4d443b,hat:null,skin:0xe3b897,hair:0x9c4a22}),b:fighter(body(10,UP,8.6)),at:V(10,UP,9.2),state:'trapped',sign:helpSign()};boy.m.g.scale.setScalar(.72);
const duck={m:look({coat:0x3a4a3c,pants:0x2f2d2c,hat:0x5a4632,brim:.17,skin:0xd2a37f,hair:0x6b4a2a,scarf:0xb8452f}),b:fighter(body(4,0,0)),state:'hid',i:0,t:0};
const can=new THREE.Mesh(new THREE.CylinderGeometry(.14,.16,.34,10),M.brass);can.position.set(0,-.5,0);duck.m.armR.k.add(can);
const mate={m:look({coat:0x54432f,pants:0x2b2a2d,hat:0x201d1a,brim:.2,skin:0xd2a37f,scarf:0x2f4a6a,tash:true}),b:fighter(body(-25.4,0,-52)),home:V(-25.4,0,-52)};mate.v=foeView(mate.m);
const extra=o=>{const m=look(o);m.g.traverse(c=>c.castShadow=false);return m},SK=[0xd6ab8a,0xa8744e,0xb9835a];
const pumpers=[0,1,2,3].map(i=>({m:extra({coat:0xb03326,pants:0x2f3038,hat:0x1b1d20,brim:.2,skin:SK[i%3],tash:i%2===0}),x:-4.4+(i<2?-1.75:1.75),z:40+(i%2?-1:1)*1,ry:i<2?-Math.PI/2:Math.PI/2}));
const runners=[...Array(6)].map((_,i)=>({m:extra({coat:[0x51606e,0x7a4a35,0x8f7d5a,0x46553f,0x5c4660,0x394a5c][i],pants:0x45403a,hat:i%2?0x3a2d20:null,skirt:i===2?0x5b6478:undefined,skin:SK[i%3]}),t:i*.23,x:[-5.4,-1.8,1.6,4.6,-3,3][i]}));
const pail=new THREE.Mesh(new THREE.CylinderGeometry(.17,.13,.27,12),M.varnish);pail.position.set(0,-.42,0);tomas.armR.k.add(pail);
const foreman={m:extra({coat:0xb03326,pants:0x2f3038,hat:0x1b1d20,brim:.22,skin:SK[0],tash:true,scarf:0xf0ece0})};
// the loose hose, the water it throws, and the clues
const coil=()=>{const g=new THREE.Group();for(let i=0;i<3;i++){const q=new THREE.Mesh(new THREE.TorusGeometry(.36-i*.05,.055,6,18),M.varnish);q.rotation.x=Math.PI/2;q.position.y=.07+i*.1;q.castShadow=true;g.add(q)}return g};
const HOSE=V(5.2,0,43.5),PUMP=V(-2.3,0,40),NOZZLE=V(-4.4,2.1,38.2),hoseMesh=coil(),handHose=coil();hoseMesh.position.copy(HOSE);scene.add(hoseMesh);handHose.scale.setScalar(.7);handHose.position.y=-.45;tomas.armR.k.add(handHose);
const spray=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(660),3)),new THREE.PointsMaterial({color:0xcfeaf8,size:.17,transparent:true,opacity:.9,depthWrite:false}));spray.frustumCulled=false;scene.add(spray);
const stain=new THREE.Mesh((()=>{const s=new THREE.Shape();for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,r=1+.13*Math.sin(a*3+1)+.09*Math.sin(a*5);s[i?'lineTo':'moveTo'](Math.cos(a)*r*1.25,Math.sin(a)*r*.8)}return new THREE.ShapeGeometry(s)})(),new THREE.MeshStandardMaterial({color:0x1a120c,roughness:.12,metalness:.3,transparent:true,opacity:.86}));stain.position.set(7.8,.95,-5.2);stain.rotation.y=-Math.PI/2;scene.add(stain);
const canClue=new THREE.Mesh(new THREE.CylinderGeometry(.15,.17,.36,10),M.brass);canClue.rotation.z=1.45;canClue.position.set(-6.9,.32,-6.5);scene.add(canClue);
const crack=new THREE.Mesh(new THREE.PlaneGeometry(.12,1.2),new THREE.MeshBasicMaterial({color:0xffc46a}));crack.position.set(7.86,1.75,-60.6);crack.rotation.y=-Math.PI/2;scene.add(crack);
const clues=[{at:V(6.9,0,-5.2),what:'look at the wall',who:'Tomás',line:'Lamp oil. This wall is soaked, and the fire is not here yet.'},
  {at:V(-6.4,0,-6.5),what:'pick up the can',who:'Tomás',line:'An empty oil can, with a warehouse stencil. The letter C.'},
  {at:V(-6,0,9.4),what:'ask the foreman',who:'Foreman',line:'A man with a can went by us twice tonight. He was not carrying water.'}];for(const c of clues){c.sign=helpSign();c.sign.position.copy(c.at).setY(2.6)}
const doorMesh=new THREE.Mesh(boxGeo(.12,2.35,1.55),M.varnish),doorCol={x0:12.95,x1:13.15,y0:UP,y1:UP+2.4,z0:8.2,z1:9.8,ship:0};doorMesh.position.set(13.05,UP+1.2,9);scene.add(doorMesh);cols.push(doorCol);let doorHp=3;

/* ---------- rules ---------- */
const MEET=V(-3,0,16),WATER=V(5.3,0,24.4);
const PATH=[V(7.3,0,-1.2),V(3,0,-6),V(1,0,-20),V(-7,0,-28),V(-22,0,-28.4),V(-23,0,-40),V(-23,0,-58),V(-20,0,-65),V(-7,0,-65),V(5,0,-64),V(9.4,0,-64)],SEG=[0];for(let i=1;i<PATH.length;i++)SEG.push(SEG[i-1]+PATH[i].distanceTo(PATH[i-1]));const LEN=SEG.at(-1);
// the seven jobs, in order. Each one opens the next
const JOBS=['hose','pump','house','boy','clues','chase','look'];let job='hose',held=false,pumping=false,pressure=0,stroke=0,lostT=0,safeAt=0,fellIn=false;
const step=()=>job==='house'&&(inHouse()||carrying())?4:JOBS.indexOf(job)+1,byPump=()=>Math.hypot(P.p.x-PUMP.x,P.p.z-PUMP.z)<2.1,nearClue=()=>job==='clues'&&clues.find(c=>!c.found&&Math.hypot(P.p.x-c.at.x,P.p.z-c.at.z)<2),found=()=>clues.filter(c=>c.found).length,atCrack=()=>job==='look'&&Math.hypot(P.p.x-7.2,P.p.z+60.6)<2.1;
function openStreet(){pumping=P.lowering=false;job='house';for(const b of barrier)b.level=0;barrierCol.y0=-61;barrierCol.y1=-60;sound('bell')}
// W and S by turns push the pump handles down. Pressure leaks away while nobody pumps
function stepPump(dt){if(job==='hose'||job==='pump')house.burn=.1;if(job!=='pump'){pressure=Math.max(0,pressure-dt*.25);return}
  P.lowering=pumping;pressure=Math.max(0,pressure-dt*(pumping?.045:.12));
  if(pumping){P.face=Math.PI/2;const want=stroke%2?'KeyS':'KeyW',other=stroke%2?'KeyW':'KeyS';if(keys[want]&&!keys[other]){stroke++;pressure=Math.min(1,pressure+.105);P.push=.24;sound('step')}}
  for(const b of barrier)b.level=1-.75*smooth(.35,1,pressure);
  if(pressure>=1){openStreet();tell('Foreman','That has it! The street is open. Go!')}}
function examine(c){c.found=true;c.sign.visible=false;tell(c.who,c.line);sound('land');if(found()===1&&house.state!=='gone'&&!inHouse())fire.collapse(house);
  if(found()===clues.length){job='chase';safeAt=clock+2.4;duck.b.p.copy(PATH[0]);duck.b.face=Math.PI/2}}
const inHouse=()=>P.p.x>8&&P.p.x<20&&P.p.z>6&&P.p.z<20&&house.state!=='gone',upstairs=()=>P.p.y>2.2;
const carrying=()=>boy.state==='carried',duckGap=()=>Math.hypot(P.p.x-duck.b.p.x,P.p.z-duck.b.p.z);
const atBoy=()=>(boy.state==='trapped'||boy.state==='down')&&P.p.distanceTo(boy.b.p)<2&&(doorHp<=0||P.p.x<13),atWater=()=>Math.hypot(P.p.x-WATER.x,P.p.z-WATER.z)<2.2,atDoor=()=>doorHp>0&&Math.hypot(P.p.x-13.05,P.p.z-9)<1.9&&upstairs()&&P.p.x>13;
function along(p){let best=0,bd=1e9;for(let i=1;i<PATH.length;i++){const a=PATH[i-1],b=PATH[i],d=b.clone().sub(a),k=clamp(((p.x-a.x)*d.x+(p.z-a.z)*d.z)/d.lengthSq(),0,1),q=Math.hypot(a.x+d.x*k-p.x,a.z+d.z*k-p.z);if(q<bd){bd=q;best=SEG[i-1]+k*(SEG[i]-SEG[i-1])}}return best}
fire.onIgnite=()=>{};
fire.onGone=s=>{sound('heavy');cam.shake=.5;if(s!==house)return;houseRamp.x0=houseRamp.x1=999;doorCol.y0=-61;doorCol.y1=-60;hall.level=stairFire.level=roomFire.level=0;
  if(state!=='play')return;if(boy.state!=='safe')fail('The boarding house fell with Paddy still inside it.');else if(inHouse())fail('The boarding house fell on Tomás.')};
const roar=noiseBed(260,.5),crackle=noiseBed(2300,1.2);
function stepAir(dt){let hurt=fire.heatAt(P.p)*2.1;if(hurt<0)hurt=0;
  if(inHouse())hurt+=(upstairs()?.2:.1)*(.6+house.burn)*(P.crouch?.12:1);else{const s=fire.smokeAt(P.p);if(s>1)hurt+=(s-1)*.5}
  if(hurt>.02){P.hp-=hurt*dt;P.calm=Math.min(P.calm,3.2);cam.hurt=Math.max(cam.hurt,Math.min(.75,hurt*.8));if(P.hp<=0)fail('Tomás was overcome by the fire and smoke. Crouch with C inside, and stay off boards that glow.')}}
function stepJets(){for(const j of jets){const t=(clock+j.o)%3.4;j.warn=smooth(1,1.4,t)*(1-smooth(3.1,3.3,t));j.f.level=t>2.1&&t<3.1?1:0;if(t>2.1&&!j.lit&&Math.hypot(P.p.x-j.glow.position.x,P.p.z-j.glow.position.z)<14)sound('rope');j.lit=t>2.1}}
function stepBoy(){if(!carrying())return;boy.b.p.copy(P.p);
  if(!fellIn&&P.p.x>13.4&&upstairs()){fellIn=true;stairFire.level=roomFire.level=1;cam.shake=.35;sound('heavy');tell('Paddy','The stairs are gone! There is a door to the gallery!')}
  if(P.p.y<1&&Math.hypot(P.p.x-MEET.x,P.p.z-MEET.z)<3.2){boy.state='safe';P.carry=false;P.bucket=false;boy.b.p.set(MEET.x-1.1,0,MEET.z+.8);safeAt=clock;sound('bell');job='clues';tell('Mateo','I have him. Now look at this block, Tomás. The wind did not do all of this.')}}
function stepDuck(dt){const d=duck,b=d.b;if(job==='chase'&&d.state==='hid'&&clock>safeAt){safeAt=clock;d.state='pour';for(const s of late)fire.ignite(s,.12+rnd()*.1);tell('Foreman','That is him! In the importer’s doorway!')}if(d.state==='pour'){b.speed=0;if(clock-safeAt>2.6||duckGap()<6){d.state='run';d.s=0;tell('Man with the can','Who are you looking at? Clear off!');sound('step')}return}
  if(d.state!=='run')return;const g=duckGap(),me=along(P.p),lead=d.s-me;
  const want=lead<4.5?8:lead<13?6.7:lead<20?5.2:mate.b.out||P.p.z<-54?4.4:2.2;b.speed+=(want-b.speed)*Math.min(1,dt*4);d.s=Math.min(LEN,d.s+b.speed*dt);
  let i=1;while(i<PATH.length-1&&SEG[i]<d.s)i++;const p=PATH[i-1].clone().lerp(PATH[i],(d.s-SEG[i-1])/(SEG[i]-SEG[i-1])),dx=p.x-b.p.x,dz=p.z-b.p.z;if(Math.hypot(dx,dz)>.001){const to=Math.atan2(-dx,-dz);let q=(to-b.face)%(Math.PI*2);if(q>Math.PI)q-=Math.PI*2;if(q<-Math.PI)q+=Math.PI*2;b.face+=q*Math.min(1,dt*9)}b.p.copy(p);
  oil.forEach((o,k)=>{const at=[SEG[3]+7.5,SEG[4]+12,SEG[7]+1][k];if(!o.done&&d.s>at){o.done=true;o.level=1;sound('splash');if(k===0)tell('Man with the can','Follow me through that!')}});
  if(g>30){if((lostT+=dt)>3.5)return fail('The man with the can got away, and Tomás never saw where he went.')}else lostT=Math.max(0,lostT-dt);
  if(d.s>=LEN){d.state='in';job='look';sound('heavy');tell('Tomás','He had a key. The man had a key.')}}
function stepMate(dt){if(duck.state!=='run'&&duck.state!=='in')return;const b=mate.b;if(reel(b,dt))return;if(gap(b)<10&&P.p.x<-18){if(!mate.seen){mate.seen=true;tell('Lookout','Leave him be, or answer to me!')}brawl(b,dt)}else{b.wind=0;b.speed=0;walkFoe(b,b.p.x,b.p.z,0,dt);b.speed=0}}

export default {
  title:'May Fourth',passTitle:'The Man Had a Key',spawn:V(0,0,46),face:0,yaw:0,talkFace:.5,minEye:.35,titleFocus:V(0,0,10),
  intro:'San Francisco, the night of May 3, 1851. The worst fire yet has jumped from the Plaza to Montgomery Street. A boy is trapped upstairs in a boarding house. Open the street, bring him out, and find out who is feeding the fire.',
  history:{when:'The night of May 3 to 4, 1851',
    then:['Tonight’s fire began about eleven, in a paint and upholstery store on Portsmouth Square. The wind has carried it into the business district.',
      'The streets are planks with hollow space beneath, and the fire runs through that space. It will burn for about ten hours and take some 2,000 buildings on at least 18 blocks. By some estimates that is three quarters of the city.'],
    today:'You are on Montgomery Street near Washington Street, in today’s Financial District. The Transamerica Pyramid now stands at that corner.',
    real:'The fire, its path under the plank streets and the volunteer fire companies are on record. Witnesses blamed a man from Sydney-Town, and nobody proved it. Paddy Keane, the boarding house, Josiah Crane and the man with the can are invented.'},
  controls:[['W A S D','walk'],['Mouse','look around'],['Shift','run'],['E','use, lift, look closer'],['W and S','work the pump, by turns'],['Left click','throw water, punch, break a door'],['C','crouch under the smoke'],['Space','jump over low flames'],['Right click','block'],['F','shove'],['Esc','pause']],
  koText:'The lookout knocked Tomás out. Hold the right mouse button to block, or run past him.',carryFight:'Left click: set the boy down and fight',
  talk:[['Mateo Ruiz','It began on the Plaza, in a paint shop. Now it is ahead of every engine in the city.'],['Tomás','How? The wind is not that fast.'],
    ['Mateo Ruiz','It goes under us. The streets are hollow. When the boards glow, amigo, be standing somewhere else.'],['Tomás','Is anyone still in the boarding house?'],
    ['Mateo Ruiz','One boy, upstairs. I called to him from the street. He says his name is Paddy, and that he would like to leave now.'],['Tomás','He has manners.'],
    ['Mateo Ruiz','He has a few minutes. The street is shut by fire, and the engine company has lost its hose.'],['Tomás','Then I will start with the hose.']],
  titleCam(t){camera.position.set(-4.6+Math.sin(t*.1),3,33);camera.lookAt(5.5,4.4,6)},talkCam(){camera.position.set(-3,1.8,49.4);camera.lookAt(1.2,1.7,42)},
  foes:()=>duck.state==='run'||duck.state==='in'?[mate.b]:[],
  goal(){return`Step ${step()} of 7. ${this.task()}`},
  task(){if(job==='hose')return held?'Take the hose to the fire engine.':'The engine has water and no hose. Find the hose.';if(job==='pump')return pumping?'Press W, then S, to work the pump.':'Take the pump handle.';if(boy.state!=='safe'){if(carrying())return!inHouse()?'Bring Paddy to Mateo in the street.':upstairs()?'Get out through the gallery door and drop to the street.':'Get Paddy out of the house.';
      if(!inHouse())return'Reach the boarding house. Stay off boards that glow.';if(!upstairs())return'Find the stairs at the back of the house.';return doorHp>0?'Paddy is behind the jammed door. Break it.':'Lift Paddy.'}
    if(job==='clues')return'Search the block for three clues.';return duck.state==='hid'?'Three clues point to one man.':duck.state==='pour'?'Stop the man with the can.':duck.state==='run'?'Follow the man with the can. Do not lose him.':'A light shows in the shutter. Look inside.'},
  mark(){const p=(x,y,z)=>V(x,y,z);if(job==='hose')return held?p(-4.4,2.4,40):p(5.2,1.3,43.5);if(job==='pump')return pumping?null:p(-2.9,2.2,40);if(job==='clues'){const c=clues.filter(c=>!c.found).sort((a,b)=>a.at.distanceTo(P.p)-b.at.distanceTo(P.p))[0];return c?c.at.clone().setY(1.9):null}if(job==='look')return p(7.8,3,-60.6);if(duck.state==='hid'&&job==='chase')return null;if(boy.state!=='safe'){if(carrying())return inHouse()?upstairs()?p(7.4,UP+1.6,17.2):p(8,1.6,DOOR):MEET.clone().setY(2.3);if(!inHouse())return upstairs()&&P.p.x>5.5?p(8,UP+1.5,17.2):p(8,1.6,DOOR);return upstairs()?boy.b.p.clone().add(p(0,1.9,0)):p(18.6,1.4,7.4)}
    return duck.b.p.clone().add(p(0,2.3,0))},
  track(){if(job==='hose')return{red:0,blue:null,text:'Fire has closed Montgomery Street'};if(job==='pump')return{red:1,blue:pressure,text:'Water pressure'};if(job==='clues'||job==='chase'&&duck.state==='hid')return{red:found()/3,blue:null,text:`Clues found: ${found()} of 3`};if(job==='look')return{red:1,blue:1,text:'Crane’s warehouse is not burning'};if(duck.state==='run'||duck.state==='in')return{red:duck.s/LEN,blue:along(P.p)/LEN,hot:duckGap()>24,text:duckGap()>24?'You are losing him':'Keep him in sight'};return{red:house.burn,blue:null,hot:house.burn>.6,text:house.state==='gone'?'The boarding house has fallen':house.burn>.6?'The boarding house is about to fall':'The boarding house is burning'}},
  pips(){if(job!=='house'&&duck.state!=='run')return{label:'Steps',on:JOBS.map((_,i)=>i<step()-1?'good':'wait')};if(duck.state==='run'||duck.state==='in'){const n=Math.ceil((1-lostT/3.5)*6);return{label:'In sight',on:[...Array(6)].map((_,i)=>i<n?'good':'lost2')}}const n=boy.state==='safe'?6:Math.ceil((1-house.burn)*6);return{label:'Paddy',on:[...Array(6)].map((_,i)=>i<n?'good':'lost2')}},
  prompt(){if(job==='hose'){if(!held&&P.p.distanceTo(HOSE)<2)return'E: pick up the hose';if(held&&byPump())return'E: fit the hose to the engine'}if(job==='pump'){if(pumping)return stroke%2?'Press S':'Press W';if(byPump())return'E: take the pump handle'}const c=nearClue();if(c)return'E: '+c.what;if(atCrack())return'E: look through the shutter';if(!P.carry&&atBoy())return'E: lift Paddy';if(atDoor())return`Left click: break the door (${doorHp} more)`;if(!P.carry&&!P.bucket&&atWater()&&boy.state==='trapped')return'E: fill a bucket';
    if(P.bucket&&fire.list.some(s=>s.flame&&s.level>.5&&s.wet<=0&&Math.abs(s.y0-P.p.y)<1.5&&fire.distTo(s,P.p)<3))return'Left click: throw the water';if(inHouse()&&!P.crouch&&P.hp<4.5)return'C: crouch under the smoke';
    const j=jets.find(j=>j.warn>.3&&fire.distTo(j.f,P.p)<1);if(j)return'The boards are glowing. Move!'},
  use(){if(job==='hose'){if(!held&&P.p.distanceTo(HOSE)<2){held=true;sound('rope')}else if(held&&byPump()){held=false;job='pump';sound('rope');tell('Foreman','Good man. Now take a handle. Down, then up!')}return}if(job==='pump'){if(pumping){pumping=P.lowering=false}else if(byPump()){pumping=true;P.p.set(PUMP.x,0,PUMP.z);P.v.set(0,0,0)}return}
    const c=nearClue();if(c)return examine(c);if(atCrack())return pass();if(!P.carry&&atBoy()){P.bucket=false;P.carry=true;const first=boy.state==='trapped';boy.state='carried';sound('land');if(first)tell('Paddy','Mind my hand. It is burned.');return}if(!P.carry&&!P.bucket&&atWater()){P.bucket=true;sound('splash')}},
  dropCarry(){P.carry=false;boy.state='down';boy.b.p.copy(P.p)},
  beforeStrike(){if(!P.bucket||atDoor())return false;P.bucket=false;P.push=.42;P.face=cam.yaw;sound('splash');fire.throwWater(P.p,P.face);fire.douse(V(P.p.x-Math.sin(P.face)*2.2,P.p.y,P.p.z-Math.cos(P.face)*2.2),1.8);return true},
  onSwing(){if(atDoor()&&-Math.sin(P.face)<-.35){doorHp--;cam.shake=.18;sound('heavy');if(!doorHp){doorCol.y0=-61;doorCol.y1=-60;tell('Paddy','I was going to open it. It would not go.')}}},
  reset(){fire.reset();job='hose';held=pumping=false;pressure=stroke=0;for(const b of barrier)b.level=1;barrierCol.y0=0;barrierCol.y1=14;for(const c of clues)c.found=false;for(const s of early)fire.ignite(s,.2+(s.z0%3)*.05);fire.ignite(house,.1);for(const s of [...wreck,...far,hall])s.level=1;for(const o of oil)o.done=false;for(const j of jets){j.warn=0;j.lit=false}
    houseRamp.x0=17.5;houseRamp.x1=19.7;doorHp=3;doorCol.y0=UP;doorCol.y1=UP+2.4;lostT=safeAt=0;fellIn=false;boy.state='trapped';boy.b.p.copy(boy.at);Object.assign(duck,{state:'hid',s:0});fighter(duck.b);duck.b.p.copy(PATH[0]);fighter(mate.b);mate.b.v.set(0,0,0);mate.b.p.copy(mate.home);mate.b.ground=true;mate.b.face=-Math.PI/2;mate.seen=false},
  step(dt){fire.step(dt);if(state!=='play')return;stepPump(dt);stepJets();stepAir(dt);if(state!=='play')return;stepBoy();stepDuck(dt);if(state!=='play')return;stepMate(dt);if(state!=='play')return;
    if(job==='look'&&duckGap()>45)fail('Tomás turned back before he saw whose door it was.')},
  draw(dt,t,live){const run=state==='pause'?0:dt;fire.draw(run,t,state==='title'?V(0,0,20):P.p);if(live){roar(inHouse()?.5:.28);crackle(inHouse()?.12:.05)}else{roar(.06);crackle(0)}
    for(const j of jets)j.glow.material.opacity=(j.warn||0)*(.65+.25*Math.sin(t*22));
    pail.visible=P.bucket;doorMesh.visible=doorHp>0&&house.state!=='gone';const open=duck.state==='run'&&duck.s>LEN-7?1:0;gates.forEach((g,i)=>{const z=-64+(i?1:-1)*(.65+1.25*open);g.position.z+=(z-g.position.z)*Math.min(1,run*6)});
    if(state==='talk'){mateo.g.position.set(-1.1,0,44.2);mateo.g.rotation.y=Math.PI+.55}else{mateo.g.position.copy(MEET);mateo.g.rotation.y=Math.atan2(-(P.p.x-MEET.x),-(P.p.z-MEET.z))}animate(mateo,'ground',0,run);
    const g=boy.m.g;boy.sign.visible=live&&boy.state!=='safe'&&!carrying()&&!inHouse();boy.sign.position.set(8,UP+1.6,9);
    if(carrying()){const a=P.face+Math.PI/2;g.position.set(P.p.x-Math.sin(a)*.62,P.p.y+1.24,P.p.z-Math.cos(a)*.62);g.rotation.y=a;animate(boy.m,'out',0,run)}else{g.position.copy(boy.b.p);g.rotation.y=boy.state==='safe'?-1.2:-Math.PI/2;animate(boy.m,boy.state==='safe'?'ground':'sit',0,run)}
    const d=duck.m.g;d.visible=duck.state==='pour'||duck.state==='run';d.position.copy(duck.b.p);d.rotation.y=duck.b.face;animate(duck.m,duck.state==='pour'?'shove':'ground',duck.b.speed||0,run);
    hoseMesh.visible=job==='hose'&&!held;hoseMesh.position.y=.02;handHose.visible=held;for(const c of clues)c.sign.visible=live&&job==='clues'&&!c.found;canClue.visible=!clues[1].found;crack.visible=duck.state==='run'||duck.state==='in';
    foreman.m.g.position.set(-6.7,.16,9.4);foreman.m.g.rotation.y=Math.atan2(-(P.p.x+6.7),-(P.p.z-9.4));foreman.m.g.visible=job!=='hose'&&job!=='pump';animate(foreman.m,'ground',0,run);
    spray.visible=pressure>.04;if(spray.visible){const a=spray.geometry.attributes.position,reach=3+9.5*smooth(0,.8,pressure);for(let i=0;i<220;i++){const u=(i/220+t*1.6)%1,j=Math.sin(i*12.99)*u*.8,sweep=Math.sin(t*1.3)*5.2*u+1.6*u;a.setXYZ(i,NOZZLE.x+sweep+j,Math.max(.05,NOZZLE.y+u*3.4*pressure-u*u*(4.6*pressure+.6)+j*.3),NOZZLE.z-u*reach)}a.needsUpdate=true}
    drawFoe(mate.v,mate.b,run);
    for(const p of pumpers){p.m.g.position.set(p.x,0,p.z);p.m.g.rotation.y=p.ry;animate(p.m,Math.sin(t*5+(p.x<-4.4?0:Math.PI))>0?'shove':'ground',0,run)}
    for(const r of runners){r.t=(r.t+run/13)%1.25;const z=lerp(-30,50,r.t);r.m.g.visible=r.t<1&&!(duck.state==='run'||duck.state==='in');r.m.g.position.set(r.x+Math.sin(z*.3)*.5,0,z);r.m.g.rotation.y=Math.PI;animate(r.m,'ground',6,run)}},
  stats:()=>'Paddy Keane is alive.',
  passHtml:()=>'<p>Set down from memory. May 4, 1851.</p><p>The city burned for about ten hours. They say eighteen blocks and two thousand buildings. I went into one of them, because there was a boy in it.</p><p>His name is Patrick Keane and he says he is eight. The burn is on his left hand and his neck. He thanked me for the door.</p><p>I followed a man who carried lamp oil to a brick warehouse. Everything else on that block was burning. The sign over the door says J. Crane. The man did not knock. He had a key. I looked through the shutter and counted eleven cans.</p><p>I have written the name down. Nobody has asked me for it.</p>',
  debug:{fire,jobs:()=>job+(pumping?' pumping':'')+' '+pressure.toFixed(2)+' clues '+found(),skip(){if(job==='hose'||job==='pump')openStreet()},clues,house,boy,duck,mate,jets,oil,PATH,setDoor:n=>doorHp=n}
};
