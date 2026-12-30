/* Era 1, mission M1: Gold from the American River, May 1848. The prologue: nothing here can be lost.
   What is on record: about 850 people and 200 buildings in March 1848, two wharves being built, two large hotels, a school
   for 40 children. Sam Brannan walked the streets around May 12 with a bottle of gold dust, waving his hat. Within about a week the
   town was nearly deserted, the schoolmaster bought a gold pan and left. The Californian stopped printing on May 29.
   Invented: Tomás, the letters, what everyone says, the horse thieves, the launch. +X is east toward the cove, -Z is north. */
import {THREE,V,clamp,lerp,smooth,fbm,rnd,scene,camera,mat,M,put,flush,collect,boxGeo,cols,solid,rod,flag,flags,nameBoard,barrel,crateBox,gable,grid,tint,atmosphere,makeWater,sun,person,animate,mateo,body,P,T,fighter,gap,reel,brawl,foeView,drawFoe,state,clock,wet,tell,cut,pass,cam,keys,sound} from '../core/engine.js';
import {shack,helpSign,frame} from '../core/town.js';
import {ship,launchBoat} from '../core/boats.js';
import {GOLD,GREEN,SAND,farShores} from '../core/land.js';
import {ruts,tufts} from '../core/ground.js';
import {horse} from '../core/horse.js';

/* ---------- light: a clear morning in May ---------- */
atmosphere({sunDir:[.35,.85,.3],sunPower:3.2,ambient:.85});

/* ---------- land ---------- */
const trail=z=>12*Math.sin((z-44)*.037)*smooth(44,70,z);
const ground=(x,z)=>{if(x>66.5)return Math.max(-4,-(x-66.5)*.27);let h=0;if(z>42)h=Math.max(h,smooth(7,20,Math.abs(x-trail(z)))*(3+9*fbm(x*.035,z*.035))*smooth(42,56,z)*smooth(61,40,x));if(x<-41)h=Math.max(h,smooth(41,230,-x)*62*(.5+.7*fbm(x*.011,z*.011)));if(z<-50)h=Math.max(h,smooth(50,190,-z)*58*Math.exp(-(((x-4)/95)**2))*smooth(66,42,x)*(.7+.5*fbm(x*.02,z*.02)));return h};
const DIRT=new THREE.Color(0xc0a27a);
grid(170,190,(u,v)=>{const x=lerp(-330,96,u),z=lerp(-260,290,v);return[x,ground(x,z)-.03,z]},([x,y,z])=>{const n=fbm(x*.05+3,z*.05),dune=z>40&&x>-60;tint.copy(GREEN).lerp(GOLD,smooth(.4,.75,n)*.75);if(dune)tint.lerp(SAND,smooth(.62,.36,fbm(x*.09,z*.09+7))*.9);
  if(z>38&&Math.abs(x-trail(z))<4)tint.lerp(DIRT,.85);if(z<46&&z>-46&&x>-38){const st=(x>23&&x<30.5)||(x>51&&x<61)||(z>22&&z<32&&x>-10)||(z<-22&&z>-27&&x>-24);tint.lerp(DIRT,st?.9:.35+.35*n)}if(x>59)tint.lerp(SAND,.9)});
farShores();const water=makeWater();water.position.y=-.9;
const block=(x0,x1,z0,z1)=>cols.push({x0,x1,y0:0,y1:14,z0,z1,ship:0,nocam:true});
cols.push({x0:-60,x1:80,y0:-3,y1:0,z0:-60,z1:250,ship:0,nocam:true});
block(-41,-40,-48,46);block(68.5,69.5,-48,46);block(-41,70,-48,-46.5);block(-41,-8,44,46);block(8,70,44,46);
for(let z=46;z<226;z+=5){const a=Math.min(trail(z),trail(z+5)),b=Math.max(trail(z),trail(z+5));block(a-14,a-6.8,z,z+5);block(b+6.8,b+14,z,z+5)}block(-30,30,224,226);
for(let k=0;k<260;k++){const z=lerp(48,235,rnd()),s=rnd()<.5?-1:1,x=trail(z)+s*(7.4+rnd()*26),r=.35+rnd()*.8;if(x>52)continue;const g=new THREE.IcosahedronGeometry(r,1);g.scale(1.2,.75,1);put(rnd()<.6?M.oak:M.scrub,g,x,ground(x,z)+r*.35,z,0,rnd()*3,0)}
// logs across the trail
const logs=[168,126,86].map(z=>{const x=trail(z);rod(M.hull2,V(x-6.8,.34,z+.5),V(x+6.8,.36,z-.4),.36,.28,10);cols.push({x0:x-6.9,x1:x+6.9,y0:0,y1:.56,z0:z-.3,z1:z+.3,ship:0,nocam:true});return z});

for(let z=216;z>46;z-=10)ruts([[trail(z),z,trail(z-10),z-10]]);
tufts(2600,d=>{if(d()<.6){const z=46+d()*170,s=d()<.5?-1:1,x=trail(z)+s*(4.6+d()*d()*16);return[x,ground(x,z)-.03,z]}const x=-38+d()*96,z=-45+d()*88;if((x>22&&x<62&&z>-44)||(z>21&&z<33&&x>-10)||Math.hypot(x,z)<7)return null;return[x,-.02,z]});

/* ---------- the town ---------- */
ruts([[27,-44,27,42],[56,-44,56,30],[57,28,-6,28],[-20,-24.6,54,-24.6],[4,28,2,46]]);
// an adobe with a veranda on its street side (north or east)
function adobe(x0,x1,z0,z1,face,name,h=3.1){solid(M.adobe,x0,x1,0,h,z0,z1);const e=face==='e',cx=(x0+x1)/2,cz=(z0+z1)/2;put(M.tile,e?gable(x1-x0+1.6,2,z1-z0+1):gable(z1-z0+1.6,2,x1-x0+1),cx,h-.05,cz,0,e?0:Math.PI/2,0);
  const n=Math.floor((e?z1-z0:x1-x0)/3.4);for(let k=0;k<=n;k++){const q=lerp(e?z0+.3:x0+.3,e?z1-.3:x1-.3,k/n);rod(M.mast,e?V(x1+2.1,0,q):V(q,0,z0-2.1),e?V(x1+2.1,2.5,q):V(q,2.5,z0-2.1),.1,.09,7);if(k<n){const m=lerp(e?z0+.3:x0+.3,e?z1-.3:x1-.3,(k+.5)/n),door=k===Math.floor(n/2);if(e)put(door?M.varnish:M.glass,boxGeo(.12,door?2.2:1.1,door?1.3:.9),x1+.02,door?1.1:1.7,m);else put(door?M.varnish:M.glass,boxGeo(door?1.3:.9,door?2.2:1.1,.12),m,door?1.1:1.7,z0-.02)}}
  if(e)put(M.tile,boxGeo(2.9,.12,z1-z0+.8),x1+1.2,2.72,cz,0,0,-.13);else put(M.tile,boxGeo(x1-x0+.8,.12,2.9),cx,2.72,z0-1.2,-.13,0,0);if(name){const s=nameBoard(name,'',cx,2.42,z0-2.62,Math.PI);s.scale.set(1.2,.7,1)}}
adobe(-36,-27.5,-12,9,'e');adobe(7,25,31,40,'n','CITY HOTEL');
frame(-21,-12,20,28,3,'e',M.band,'SCHOOL');for(const [a,b] of [[-17.2,23.3],[-15.8,23.3],[-17.2,24.7],[-15.8,24.7]])rod(M.band,V(a,5,b),V(a,6.6,b),.08,.08,5);put(M.wood,new THREE.ConeGeometry(1.4,1.1,4),-16.5,7.1,24,0,Math.PI/4,0);put(M.brass,new THREE.CylinderGeometry(.12,.3,.4,12),-16.5,6.1,24);
frame(31,41,-37,-28,3.4,'w',M.pale,'THE CALIFORNIAN','WEEKLY NEWSPAPER');frame(31,41,-21.5,-12,3.6,'w',M.shack,'GENERAL STORE');frame(31,39,-9.5,-2,3,'w',M.band);frame(31,41,5,14.5,3.6,'w',M.pale,'PROVISIONS');frame(31,40,34,42,3.2,'n',M.shack);
frame(43.5,51,-42,-31,3.4,'e',M.band);frame(43.5,51,-20,-9,4,'e',M.blue,'WAREHOUSE');frame(43,51,-5,2,2.9,'e',M.shack);frame(43.5,51,6,19,3.8,'e',M.pale,'MERCHANTS');frame(43.5,51,34,42,3,'e',M.shack);
frame(-20,-12,-38,-29,3,'s',M.shack);frame(-6,3,-39,-29,3.2,'s',M.pale);frame(9,17,-38,-29,2.9,'s',M.band);
// flagpole, with the 29-star flag flown until July 4, 1848
rod(M.mast,V(0,0,0),V(0,13,0),.15,.07,10);flag('us29',.1,12.6,0);cols.push({x0:-.16,x1:.16,y0:0,y1:13,z0:-.16,z1:.16,ship:0,nocam:true});
// hitching rail in front of the hotel
const RAIL=V(2,0,27);for(const x of [-1.2,2,5.2])rod(M.mast,V(x,0,27),V(x,1.1,27),.07,.07,6);rod(M.mast,V(-1.4,1.02,27),V(5.4,1.02,27),.06,.06,6);cols.push({x0:-1.3,x1:5.3,y0:0,y1:1.1,z0:26.92,z1:27.08,ship:0,nocam:true});
// houses that only fill the view
for(let k=0;k<34;k++){const x=-48-rnd()*62,z=lerp(-80,56,rnd());shack(x,ground(x,z),z,Math.PI/2+(rnd()-.5)*.8,undefined,undefined,undefined,true)}for(let k=0;k<9;k++){const x=-24+k*9+rnd()*3,z=-52-rnd()*22;shack(x,ground(x,z),z,rnd()*.5,undefined,undefined,undefined,true)}
for(const [x,z] of [[29.8,-11],[29.8,-2],[-27,8],[52,3.4],[26,29.6],[6,29.7]])barrel(x,0,z,0);crateBox(52.2,0,20,1,0);crateBox(52.4,0,21.3,.8,0);crateBox(29.7,0,16,1,0);
// a wharf being built, and ships at anchor
for(let x=62;x<92;x+=3.6)for(const z of [-3.4,.4])rod(M.hull2,V(x,-4,z),V(x,x<74?.5:1.1,z),.2,.18,7);put(M.pale,boxGeo(9,.12,4.4),65.8,.42,-1.5);cols.push({x0:61.3,x1:70.3,y0:0,y1:.38,z0:-3.7,z1:.7,ship:0,nocam:true});for(let k=0;k<5;k++)put(M.pale,boxGeo(4.6,.1,.4),62.5+rnd()*.3,.08+k*.11,-6.4+(k%2)*.12,0,(rnd()-.5)*.1,0);
ship(128,-46,.5,3);ship(150,22,-.3,2);ship(196,-8,1.1,3);ship(118,62,.2,2);
flush();
// three tables of tools. What stands on them goes when they sell out
const table=(x,z,kind,name,n)=>{put(M.wood,boxGeo(1,.1,2.6),x,.86,z);for(const a of [-.4,.4])for(const b of [-1.15,1.15])rod(M.mast,V(x+a,0,z+b),V(x+a,.86,z+b),.05,.05,5);cols.push({x0:x-.5,x1:x+.5,y0:0,y1:.9,z0:z-1.3,z1:z+1.3,ship:0,nocam:true});const g=new THREE.Group();scene.add(g);
  for(const [m,geo] of collect(()=>{for(let k=0;k<4;k++){const q=z-1+k*.66;if(kind==='shovel'){rod(M.mast,V(x-.42,.96,q),V(x+.3,.96,q),.03,.03,5);put(M.iron,boxGeo(.34,.04,.26),x+.42,.95,q)}else if(kind==='pan')put(M.iron,new THREE.CylinderGeometry(.24,.15,.1,16),x,.97+k%2*.05,q);else for(const s of [-.1,.1]){put(M.varnish,new THREE.CylinderGeometry(.075,.085,.42,9),x+.1,1.12,q+s);put(M.varnish,boxGeo(.3,.1,.14),x-.02,.96,q+s)}}}))g.add(new THREE.Mesh(geo,m));return{x,z,name,g,n}};
const tables=[table(28.4,9.8,'shovel','a shovel',30),table(28.4,-16.8,'boot','boots',40),table(54,-14.4,'pan','a gold pan',62)];flush();
// the last launch, half on the sand
const launch=launchBoat();

/* ---------- people ---------- */
const look=(o,quiet)=>{const m=person(o);scene.add(m.g);if(quiet)m.g.traverse(c=>c.castShadow=false);return m},SK=[0xd6ab8a,0xa8744e,0xb9835a,0x7b4f33];
const mare=horse(),ponies=[horse({coat:0xd9c7a2,mane:0xf0e6cf,saddle:false}),horse({coat:0x4a342a,saddle:false})];
const juana=look({coat:0x7a3b46,skirt:0x46324f,scarf:0xe9dcc0,pants:0x46324f,hat:null,skin:0xb9835a,hair:0x1c1512});
const brannan={m:look({coat:0x1f2329,pants:0x51545c,hat:null,skin:0xdcb08c,hair:0x2a1b12,tash:true,scarf:0xf4efe2}),s:0,p:V(56,0,-34),face:Math.PI,speed:0};
{const hat=new THREE.Group();for(const [r,h,y] of [[.13,.24,.12],[.21,.02,0]]){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,18),new THREE.MeshStandardMaterial({color:0x17191d}));o.position.y=y;hat.add(o)}hat.position.set(0,-.4,0);brannan.m.armR.k.add(hat);const bottle=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.2,12),new THREE.MeshStandardMaterial({color:0xffc72e,emissive:0xb87a10,emissiveIntensity:.8,metalness:.6,roughness:.25}));bottle.position.set(0,-.38,0);brannan.m.armL.k.add(bottle)}
const letters=[{at:V(-10.6,0,24),face:-Math.PI/2,who:'Schoolmaster',name:'the schoolmaster',m:look({coat:0x3d4652,pants:0x55504a,hat:null,skin:SK[0],hair:0x6e6a63}),line:'From the rancho? Come in quietly. I have forty children and they can all hear a horse.',after:'The door is open. The slates are still on the desks, with half a sum on each.',see:'the school'},
  {at:V(29.4,0,-32.5),face:Math.PI/2,who:'Printer',name:'the printer',m:look({coat:0x6b5a3f,pants:0x3b3a3d,hat:null,skin:SK[0],hair:0x3a2416,tash:true}),line:'Gold on the American River? Every week a man tells me so. I print news, friend, not hopes.',after:'The press is still inked. The last sheet says the paper is stopping, because nobody is left to print it or read it.',see:'the newspaper'},
  {at:V(61.5,0,-5.2),face:-Math.PI/2,who:'Carpenter',name:'the carpenter',m:look({coat:0xc9b48a,pants:0x4d5a6b,hat:0x6b5233,skin:SK[1]}),line:'Two wharves to build, and good wages for it. Nobody would walk away from this.',after:'The hammer is on the plank and the nail is half in.',see:'the wharf'}];
for(const l of letters){l.sign=helpSign();l.sign.position.copy(l.at).setY(2.5)}
const hammer=new THREE.Group();for(const [m,geo] of collect(()=>{rod(M.mast,V(62.4,.62,-6.6),V(62.9,.62,-6.3),.025,.025,5);put(M.iron,boxGeo(.1,.1,.26),62.9,.62,-6.3)}))hammer.add(new THREE.Mesh(geo,m));scene.add(hammer);
const coats=[0x51606e,0x7a4a35,0x8f7d5a,0x46553f,0x5c4660,0x394a5c,0xa5553f],homes=[[52.6,-26],[52.3,-21.5],[59.5,-16],[52.6,-7],[60,2],[52.4,10],[59,14],[45,25],[38,29],[27,20],[21,24],[12,20],[-8,8],[10,-8]];
const crowd=homes.map(([x,z],i)=>({m:look({coat:coats[i%7],pants:0x45403a+i*0x020201,hat:i%3?[0x3a2d20,0x6b5233,0x201d1a][i%3]:null,brim:i%2?.28:.18,skirt:i%5===3?0x5b6478:undefined,skin:SK[i%4],tash:i%4===0},true),x,z,home:[x,z],face:rnd()*6,sp:0,on:false,gone:false}));
const thieves=[0,1].map(i=>({m:look({coat:[0x54432f,0x3a4a3c][i],pants:0x2b2a2d,hat:[0x201d1a,0x5a4632][i],brim:.2,skin:SK[i],scarf:[0x2f4a6a,0xb8452f][i],tash:i===0}),b:fighter(body(0,0,24)),home:V([.2,3.8][i],0,24.4)}));for(const t of thieves)t.v=foeView(t.m);
const crew=[[-1.6,.62],[0,.62]].map(([x],i)=>({m:look({coat:coats[i+3],pants:0x45403a,hat:0x6b5233,skin:SK[i]}),x})),boatman=look({coat:0x2f4a66,pants:0x4a4038,hat:0xc93a26,brim:.17,skin:SK[2],tash:true});

/* ---------- rules ---------- */
const JOBS=['ride','letters','follow','tools','thieves','look','boat'],START=V(trail(208),0,208),HITCH=V(2,0,25.2),SHORE=V(66.5,0,24);
let job='ride',at=0,given=0,said=0,bought=[],tie=HITCH.clone(),tieFace=Math.PI,later=false,talked=0,pushing=false,off=0,stroke=0,leftT=0;
const step=()=>JOBS.indexOf(job)+1,go=j=>{job=j;at=clock},flat=(q,r)=>Math.hypot(P.p.x-q.x,P.p.z-q.z)<r,next=()=>letters.filter(l=>!l.done).sort((a,b)=>a.at.distanceTo(P.p)-b.at.distanceTo(P.p))[0],here=r=>letters.find(l=>!l.done&&flat(l.at,r)),left=t=>t.n-(clock-at),open=()=>tables.filter(t=>!t.got&&left(t)>0),stand=()=>open().find(t=>flat(t,2.3)),bottle=()=>job==='follow'&&brannan.s>=LEN&&flat(brannan.p,2.3);
const ROUTE=[V(56,0,-34),V(56,0,27),V(26.5,0,27),V(4,0,4)],SEG=[0];for(let i=1;i<ROUTE.length;i++)SEG.push(SEG[i-1]+ROUTE[i].distanceTo(ROUTE[i-1]));const LEN=SEG.at(-1);
const onRoute=s=>{let i=1;while(i<ROUTE.length-1&&SEG[i]<s)i++;return ROUTE[i-1].clone().lerp(ROUTE[i],clamp((s-SEG[i-1])/(SEG[i]-SEG[i-1]),0,1))};
function dismount(x,z,face){P.riding=false;P.v.set(0,0,0);tie=V(x,0,z);tieFace=face}
const CALLS=[['Sam Brannan','Gold! Gold from the American River!'],['A sailor','Is that real?'],['Sam Brannan','Gold! Gold! From the American River!'],['A woman','He has a whole bottle of it!'],['Sam Brannan','Look at it! Look at the color of it!'],['A shopkeeper','Shut the store. Shut the store!']];
function stepBrannan(dt){if(job!=='follow')return;const b=brannan,wait=!flat(b.p,15);b.speed=0;if(b.s<LEN&&!wait){b.speed=4;b.s=Math.min(LEN,b.s+dt*4)}const p=onRoute(b.s);if(b.speed)b.face=Math.atan2(-(p.x-b.p.x),-(p.z-b.p.z));else b.face=Math.atan2(-(P.p.x-b.p.x),-(P.p.z-b.p.z));b.p.copy(p);
  if(clock>talked&&!wait){tell(...CALLS[said++%CALLS.length]);talked=clock+5.2}}
// the crowd: at home, then behind Brannan, then at the tables, then gone to the beach
function stepCrowd(dt){crowd.forEach((c,i)=>{let tx=c.x,tz=c.z,sp=0;if(job==='follow'){if(!c.on&&Math.hypot(c.x-brannan.p.x,c.z-brannan.p.z)<11)c.on=true;
      if(c.on){if(brannan.s>=LEN){const a=i/crowd.length*Math.PI*1.7+1.9;tx=brannan.p.x+Math.sin(a)*(2.9+i%2);tz=brannan.p.z+Math.cos(a)*(2.9+i%2)}else{const p=onRoute(brannan.s-2.6-(i%7)*1.1);tx=p.x+Math.sin(i*2.3)*2.2;tz=p.z+Math.cos(i*3.1)*2.2}sp=5.6}}
    else if(job==='tools'){const t=tables[i%3===2&&clock-at>5?2:(i+Math.floor((clock-at)/9))%2];if(i%3===2&&clock-at<5){tx=26.5;tz=-24.5}else{tx=t.x+(t.x>40?1.6:-1.5)-(i%2)*.9*(t.x>40?-1:1);tz=t.z+(i%7-3)*.75}if(i%3===2&&c.x<51){tx=c.z<-23?53:26.5;tz=-24.5}sp=5.4}
    else if(job==='thieves'){const w=c.x>42?[66,24]:c.z>23&&c.x>20?[66,25]:c.x>24?[26.5,27]:[24,27];tx=w[0];tz=w[1]+(i%5-2)*.5;sp=5.8;if(c.x>64)c.gone=true}
    const dx=tx-c.x,dz=tz-c.z,l=Math.hypot(dx,dz);c.sp=sp&&l>.25?sp*Math.min(1,l/1.2+.2):0;if(c.sp){c.x+=dx/l*Math.min(l,c.sp*dt);c.z+=dz/l*Math.min(l,c.sp*dt);c.face=Math.atan2(-dx,-dz)}else if(c.on)c.face=job==='tools'?(c.x>40?Math.PI/2:-Math.PI/2):Math.atan2(-(brannan.p.x-c.x),-(brannan.p.z-c.z));
    const px=c.x-P.p.x,pz=c.z-P.p.z,q=Math.hypot(px,pz);if(q<.75&&q>.01){c.x+=px/q*(.75-q);c.z+=pz/q*(.75-q)}})}
function stepTools(){if(job!=='tools')return;for(const t of tables)if(!t.got&&!t.out&&left(t)<=0){t.out=true;sound('heavy')}if(!open().length){go('thieves');talked=0;tell('Hotel keeper','Vaquero! Two men are untying your horse!')}}
function stepThieves(dt){if(job!=='thieves')return;P.hp=Math.max(P.hp,1.6);for(const t of thieves){const b=t.b;if(reel(b,dt))continue;if(gap(b)<11){if(!t.seen){t.seen=true;if(!talked){talked=1;tell('Man at the rail','It is only a horse. There is gold up there!')}}brawl(b,dt)}else{b.speed=0;b.face=Math.atan2(-(HITCH.x-b.p.x),-(HITCH.z-b.p.z))}}
  if(thieves.every(t=>t.b.out)){if(!leftT)leftT=clock+2;else if(clock>leftT){later=true;go('look');cut()}}}
function stepBoat(dt){if(job!=='boat')return;P.lowering=pushing;if(!pushing){if(off>=1&&clock>leftT)pass();return}P.face=-Math.PI/2;off=Math.max(0,off-dt*.03);const want=stroke%2?'KeyD':'KeyA',other=stroke%2?'KeyA':'KeyD';if(keys[want]&&!keys[other]){stroke++;off+=.085;P.push=.24;sound('step')}
  if(off>=1){pushing=P.lowering=false;leftT=clock+4.6;sound('splash');tell('Boatman','Come with us! There will be nobody left here!')}}
export default {
  title:'Gold from the American River',passTitle:'Somebody Should Stay',spawn:START,face:0,yaw:0,talkFace:0,minEye:.35,titleFocus:V(0,0,4),
  intro:'San Francisco, May 1848. About 850 people live in a quiet town on a cove. Tomás Briones-Reyes, a vaquero, is riding in with three letters. By the time he leaves, there will be almost nobody to write to.',
  history:{when:'May 1848',
    then:['In March the school trustees counted about 850 people here. The town has about 200 buildings, a school, and two wharves still being built. In January a carpenter found gold at a mill about 120 miles away. Few people here believe it.',
      'Around May 12, the merchant Sam Brannan walks the streets with a bottle of gold dust, waving his hat and shouting. Within about a week the town is nearly deserted.'],
    today:'The plaza is Portsmouth Square, in today’s Chinatown. The beach ran near Montgomery Street, in today’s Financial District. Everything east of it is landfill.',
    real:'Sam Brannan, his bottle and his shout are on record. So are the school that emptied and The Californian, a newspaper that stopped on May 29 with no staff left. Juana Briones was a real rancher. What she and everyone else says here is invented. So are Tomás, his letters, the horse thieves and the last boat. The places of the buildings are partly guesswork.'},
  controls:[['W A S D','walk or ride'],['Mouse','look around'],['Shift','run or gallop'],['Space','jump'],['E','get down, hand over, pick up, look'],['Left click','punch'],['Right click','block'],['F','shove'],['A and D','push the boat, by turns'],['Esc','pause']],
  koText:'The man at the rail knocked Tomás down.',carryFight:'',
  talk:[['Juana Briones','Three letters. The schoolmaster, the printer, and the carpenter at the new wharf.'],['Tomás','And if they ask what is new at the rancho?'],['Juana Briones','Tell them the calves are fat. That is all the news there is.'],['Tomás','A man at the Mission says there is gold on the American River.'],['Juana Briones','There is always gold on some river. Mind the logs on the trail.']],
  titleCam(t){camera.position.set(-19+Math.sin(t*.08)*2,6.2,15);camera.lookAt(30,2,-9)},talkCam(){camera.position.set(START.x+2.6,2.5,START.z-4.6);camera.lookAt(START.x-.9,1.7,START.z)},
  foes:()=>job==='thieves'?thieves.map(t=>t.b):[],
  goal(){return`Step ${step()} of 7. ${this.task()}`},
  task(){if(job==='ride')return P.p.z>46?'Ride to town. Hold Shift to gallop and press Space to jump the logs.':'Ride to the rail in front of the City Hotel.';if(job==='letters')return`Deliver the letters on foot (${3-given} left).`;
    if(job==='follow')return brannan.s>=LEN?'Get close and look at the bottle.':flat(brannan.p,15)?'Stay with the man who is shouting.':'Catch up with the man who is shouting.';if(job==='tools')return'Everyone wants tools. Buy what you can before it sells out.';if(job==='thieves')return'Stop the two men who are taking your horse.';
    if(job==='look')return`Two weeks later. Ride back to the three people (${3-given} left).`;return off>=1?'Let them go.':pushing?'Press A, then D, to rock the boat off the sand.':P.riding?'One boat is still on the beach. Ride to it.':'Help the boatman push off.'},
  mark(){const u=(v,y)=>V(v.x,y,v.z);if(job==='ride')return P.p.z>50?V(trail(P.p.z-32),2.4,Math.max(46,P.p.z-32)):u(HITCH,2.2);if(job==='letters'||job==='look'){const l=next();return l?u(l.at,2.9):null}if(job==='follow')return u(brannan.p,2.4);if(job==='tools'){const t=open().sort((a,b)=>left(a)-left(b))[0];return t?V(t.x,2,t.z):null}if(job==='thieves')return u(HITCH,2.6);return pushing||off>=1?null:u(SHORE,2.4)},
  track(){if(job==='ride')return{red:1,blue:clamp((START.z-P.p.z)/(START.z-HITCH.z),0,1),text:'The road from Mission Dolores'};if(job==='letters')return{red:1,blue:given/3,text:'A quiet morning'};if(job==='follow')return{red:1,blue:brannan.s/LEN,text:brannan.s>=LEN?'The whole town is here':'He is walking to the plaza'};
    if(job==='tools'){const t=open().sort((a,b)=>left(a)-left(b))[0];return t?{red:1-left(t)/t.n,blue:null,hot:left(t)<9,text:`${t.name[0].toUpperCase()+t.name.slice(1)}: sold out in ${Math.ceil(left(t))} s`}:{red:1,blue:null,text:'Sold out'}}if(job==='thieves')return{red:1,blue:null,text:'Everyone is leaving for the boats'};if(job==='look')return{red:1,blue:given/3,text:'May 29, 1848'};return{red:1,blue:off,text:'The last boat for the river'}},
  pips:()=>({label:'Steps',on:JOBS.map((_,i)=>i<step()-1?'good':'wait')}),
  prompt(){if(job==='ride'&&flat(HITCH,3.4))return'E: get down';const l=!P.riding&&job==='letters'&&here(3.2);if(l)return'E: hand over the letter';if(bottle())return'E: look at the bottle';if(job==='tools'){const t=stand();if(t)return`E: buy ${t.name}`}if(job==='look'){const q=here(6.5);if(q)return`E: look at ${q.see}`}if(job==='boat'&&off<1){if(pushing)return stroke%2?'Press D':'Press A';if(flat(SHORE,P.riding?7.5:2.8))return P.riding?'E: get down':'E: push the boat'}
    if(P.riding&&logs.some(z=>P.p.z-z>.4&&P.p.z-z<7))return'Space: jump';return''},
  use(){if(job==='ride'&&flat(HITCH,3.4)){dismount(HITCH.x,HITCH.z,Math.PI);P.p.set(HITCH.x-2,0,HITCH.z-1.4);go('letters');sound('land');return}
    if(job==='letters'&&!P.riding){const l=here(3.2);if(!l)return;l.done=true;l.sign.visible=false;given++;sound('rope');tell(l.who,l.line);if(given===3){go('follow');talked=clock+4.6}return}
    if(bottle()){go('tools');sound('bell');tell('Tomás','It is heavy for its size. Sand is not heavy like that.');return}
    if(job==='tools'){const t=stand();if(t){t.got=true;bought.push(t.name);sound('land');if(t===tables[2])tell('Shopkeeper','My last one. Brannan’s men have bought every pan in town.')}return}
    if(job==='look'){const l=here(6.5);if(!l)return;l.done=true;given++;tell('Tomás',l.after);sound('step');if(given===3)go('boat');return}
    if(job==='boat'&&off<1&&flat(SHORE,P.riding?7.5:2.8)){if(P.riding){dismount(P.p.x,P.p.z,P.face);P.p.set(65.4,0,23.4);tie.set(62,0,21);tell('Boatman','You there! She is stuck, and we are two hands short!')}else if(pushing)pushing=P.lowering=false;else{pushing=true;P.p.set(SHORE.x-.7,0,SHORE.z);P.v.set(0,0,0)}}},
  respawn(){P.riding=true;P.hp=T.health;given=0;for(const l of letters)l.done=false;P.face=Math.PI*.2;cam.yaw=Math.PI*.2;cam.pitch=-.1;return V(8,0,20)},
  reset(){go('ride');at=0;given=said=talked=off=stroke=leftT=0;bought=[];later=pushing=false;P.riding=true;for(const l of letters)l.done=false;for(const t of tables)t.got=t.out=false;Object.assign(brannan,{s:0,face:Math.PI});brannan.p.copy(ROUTE[0]);for(const c of crowd){[c.x,c.z]=c.home;c.on=c.gone=false}
    thieves.forEach(t=>{fighter(t.b,{hp:4});t.b.v.set(0,0,0);t.b.p.copy(t.home);t.b.ground=true;t.seen=false})},
  step(dt){if(wet>0)return;stepBrannan(dt);stepCrowd(dt);stepTools();stepThieves(dt);if(state==='play')stepBoat(dt)},
  draw(dt,t,live){const run=state==='pause'?0:dt,sp=Math.hypot(P.v.x,P.v.z),dusk=later;sun.color.set(dusk?0xffd9a6:0xfff0d2);sun.intensity=dusk?2.7:3.2;for(const f of flags)f.visible=true;
    const show=state!=='title';if(P.riding&&show)mare.move(P.p.x,P.p.y,P.p.z,P.face,live?sp:0,run,!P.ground);else mare.move(show?tie.x:2,0,show?tie.z:25.2,show?tieFace:Math.PI,0,run);mare.g.visible=wet<=0;
    ponies.forEach((p,i)=>{p.g.visible=!later;p.move([-22,-20][i],0,[-4,3][i],[.6,2.4][i],0,run);p.neck.rotation.x=-1.15+Math.sin(t*.5+i*2)*.1});
    mateo.g.visible=false;juana.g.visible=state==='talk'||P.p.z>170&&job==='ride';juana.g.position.set(START.x-1.9,0,START.z-1.5);juana.g.rotation.y=-Math.PI*.72;animate(juana,'ground',0,run);
    const bm=brannan.m;bm.g.visible=job==='follow'||job==='tools';bm.g.position.copy(brannan.p);bm.g.rotation.y=brannan.face;animate(bm,'ground',brannan.speed,run);if(bm.g.visible){bm.armR.u.rotation.x=2.75+Math.sin(t*7)*.3;bm.armR.k.rotation.x=.2;bm.armL.u.rotation.x=2.2;bm.armL.k.rotation.x=.5}
    for(const l of letters){l.m.g.visible=!later&&job!=='tools'&&job!=='thieves';l.m.g.position.copy(l.at);l.m.g.rotation.y=flat(l.at,6)?Math.atan2(-(P.p.x-l.at.x),-(P.p.z-l.at.z)):l.face;animate(l.m,'ground',0,run);l.sign.visible=live&&job==='letters'&&!l.done}
    for(const c of crowd){c.m.g.visible=!c.gone&&!later;c.m.g.position.set(c.x,0,c.z);c.m.g.rotation.y=c.face;animate(c.m,'ground',live?c.sp:0,run)}
    for(const k of tables)k.g.visible=!later&&!k.out&&!k.got;hammer.visible=later;
    for(const k of thieves){drawFoe(k.v,k.b,run);k.m.g.visible=job==='thieves'}
    const out=off>=1?Math.max(0,clock-leftT+4.6)*1.5:0,rock=pushing?Math.sin(stroke*Math.PI/2)*.07:0;launch.visible=later;launch.position.set(70.2+off*1.1+out,out?-1.02:-.75+Math.min(.1,off*.1),24);launch.rotation.set(rock,0,out?Math.sin(t*1.6)*.03:.09*(1-off));
    for(const c of [...crew,{m:boatman,b:1}]){c.m.g.visible=later;const x=launch.position.x+(c.b?2:c.x);if(c.b&&!out){c.m.g.position.set(68,-.6*0,25.6);c.m.g.rotation.y=pushing?-Math.PI/2:Math.atan2(-(P.p.x-68),-(P.p.z-25.6));animate(c.m,pushing&&P.push>0?'shove':'ground',0,run)}else{c.m.g.position.set(x,launch.position.y+.5,24);c.m.g.rotation.y=Math.PI/2;animate(c.m,'sit',0,run)}}},
  stats:()=>`Tools bought: ${bought.length} of 3.`,
  passHtml:()=>`<p>Set down from memory. May 29, 1848.</p><p>I brought three letters to this town on a Friday. Sam Brannan came down the street that same morning with gold in a bottle. I held it. It was real, and it was about four spoons.</p><p>${bought.length?`I bought ${bought.length>1?bought.slice(0,-1).join(', ')+' and '+bought.at(-1):bought[0]}. I gave ${bought.length>1?'them':'it'} to the men in the last boat.`:'I tried to buy tools. There were none left by the time I reached the tables.'}</p><p>The school is empty. The newspaper has stopped. A man left a nail half driven. They asked me to come with them, and I said somebody should stay and see who comes back.</p>`,
  debug:{jobs:()=>`${job} given ${given} bought ${bought.length} off ${off.toFixed(2)}`,toJob(j){if(JOBS.indexOf(j)>4){later=true;P.riding=true;given=0;for(const l of letters)l.done=false}else P.riding=j==='ride';go(j)},letters,brannan,tables,thieves,crowd,trail,LEN}
};
