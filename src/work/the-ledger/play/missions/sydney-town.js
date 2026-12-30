/* Era 1, The Fires A2: Sydney-Town, an evening in late September 1850.
   What is on record: about 11,000 Australians reached California from April 1849 to May 1850. In San Francisco many lived at the foot of
   Telegraph Hill around Pacific and Broadway. The fourth great fire, on September 17, 1850, took 150 buildings. The city blamed the
   "Sydney Ducks". Arson was suspected and never proven. The semaphore on the hill went up in 1850. The Magpie and the Jolly Waterman are
   names of real taverns there, without dates. Invented: Red Tom, the Rope and Anchor, the ship, the password, the man in the good coat.
   Pacific Street runs along x with the cove to the east (+x). Broadway is north of it (-z), then the hill. */
import {THREE,V,clamp,lerp,smooth,fbm,rnd,scene,camera,mat,M,put,flush,boxGeo,cols,solid,rod,nameBoard,barrel,crateBox,gable,grid,tint,atmosphere,makeWater,person,animate,mateo,tomas,body,P,T,fighter,gap,reel,brawl,foeView,drawFoe,state,clock,tell,fail,pass,cam,keys,sound} from '../core/engine.js';
import {shack,helpSign,frame,lit,masts} from '../core/town.js';
import {GOLD,GREEN,SAND,farShores} from '../core/land.js';
import {ship,launchBoat} from '../core/boats.js';
import {ruts,tufts} from '../core/ground.js';
import {sees,inView,lookCone} from '../core/stealth.js';

/* ---------- light: just after sunset ---------- */
atmosphere({fog:0x6d7fa8,near:45,far:1500,horizon:[.62,.5,.55],top:[.06,.13,.36],glow:[.9,.5,.35],dark:[.2,.21,.33],lite:[.62,.46,.52],disc:0,stars:.7,sunDir:[-.5,.6,.45],sun:0xb9c8ff,sunPower:2,above:0x93a6dc,below:0x6b6258,ambient:1.7,env:.75,exposure:1.1});

/* ---------- land ---------- */
const ground=(x,z)=>{let h=0;if(z<-58)h=smooth(58,175,-z)*66*Math.exp(-(((x+2)/88)**2))*(.75+.45*fbm(x*.02,z*.02))*smooth(66,40,x);if(x<-60)h=Math.max(h,smooth(60,240,-x)*46*(.5+.6*fbm(x*.012,z*.012)));if(x>47)h=Math.min(h,Math.max(-4,-(x-47)*.3));return h};
const DIRT=new THREE.Color(0xa68c70);
grid(150,150,(u,v)=>{const x=lerp(-300,80,u),z=lerp(-270,170,v);return[x,ground(x,z)-.03,z]},([x,y,z])=>{const n=fbm(x*.05+3,z*.05);tint.copy(GOLD).lerp(GREEN,smooth(.5,.8,n)*.6);if(z>-60&&x>-60)tint.lerp(DIRT,.85-.3*n);if(x>44)tint.lerp(SAND,.8)});
farShores();const water=makeWater();water.position.y=-.8;
const block=(x0,x1,z0,z1,y1=14)=>cols.push({x0,x1,y0:0,y1,z0,z1,ship:0,nocam:true});
cols.push({x0:-60,x1:60,y0:-3,y1:0,z0:-60,z1:30,ship:0,nocam:true});
block(-46,-45,-48,10);block(47.6,48.6,-48,10);block(-46,48,-47.6,-46.6);block(-46,48,8.4,9.4);

ruts([[-44,-1,46,-1.4],[-44,3.4,44,3],[33.6,4,33.6,-44],[-44,-41,45,-40.4],[-24,2,-24,-43]]);
tufts(1100,d=>{const x=-45+d()*90,k=Math.floor(d()*4),z=[-6.6+d()*.9,7.6+d()*.8,-36.6+d()*1.4,-46+d()][k];return x>45?null:[x,-.02,z]});

/* ---------- the streets ---------- */
const fence=(x0,x1,z0,z1,h=2.6)=>solid(M.shack,x0,x1,0,h,z0,z1);
// Pacific Street, south side
for(const [a,b,h,m,n,g] of [[-44,-35,3.2,M.shack,'',lit],[-33,-24,3.6,M.pale,'THE MAGPIE',lit],[-21,-12,3,M.wood,'',M.glass],[-9,0,3.8,M.blue,'LODGINGS',lit],[3,12,3.2,M.shack,'',lit],[15,25,3.6,M.ochre,'JOLLY WATERMAN',lit],[28,36,3.1,M.pale,'',M.glass],[38.5,46,3.2,M.shack,'SHIP STORES',lit]])frame(a,b,8.6,18,h,'n',m,n,'',g);
// Pacific Street, north side
for(const [a,b,h,m,n,g] of [[-45,-36.6,3.4,M.pale,'',lit],[-36,-27,3.1,M.shack,'BAKERY',lit],[-21,-12.4,3.3,M.wood,'',lit],[-11.6,3,3.6,M.band,'BOARD AND BED',lit],[20,29.4,3.3,M.blue,'',lit],[37.4,45.6,3.4,M.wood,'SAILMAKER',M.glass]])frame(a,b,-18,-7,h,'s',m,n,'',g);
fence(-12.4,-11.6,-10,-9.8);fence(-36.6,-36,-10,-9.8);fence(3,4,-10,-9.8);fence(18,20,-10,-9.8);
// Broadway
for(const [a,b,h,m,g] of [[-45,-27,3.2,M.shack,lit],[2,11,3.4,M.pale,M.glass],[12,21,3,M.shack,lit],[22,29.4,3.5,M.wood,lit],[37.4,45.6,3.1,M.pale,lit]])frame(a,b,-35,-24,h,'n',m,'','',g);
for(let x=-44;x<44;x+=9.4)frame(x,x+7.4+rnd(),-57,-47.2,2.9+rnd()*.8,'s',[M.shack,M.wood,M.pale][Math.floor(rnd()*3)],'','',rnd()<.7?lit:M.glass);
fence(11,12,-34.6,-34.4);fence(21,22,-34.6,-34.4);fence(1.4,2,-34.6,-34.4);block(2,30,-24,-18);block(-45,-27,-24,-18);block(37.4,46,-24,-18);
// the yard behind the boarding house, and the shed roof that looks into it
fence(-14,-8.2,-35,-34.8,2.8);fence(-3.8,1.6,-35,-34.8,2.8);fence(1.4,1.6,-35,-18,2.8);block(-21,1.6,-18.2,-18);const gate=new THREE.Mesh(boxGeo(4.4,2.5,.14),M.varnish),gateCol={x0:-8.2,x1:-3.8,y0:0,y1:2.8,z0:-35,z1:-34.8,ship:0};gate.position.set(-6,1.25,-34.9);scene.add(gate);cols.push(gateCol);
const ROOF=3.2;solid(M.shack,-20.9,-14,0,ROOF,-35,-22);solid(M.wood,-21.2,-13.7,ROOF,ROOF+.08,-35.3,-21.7,{});solid(M.shack,-14,-13.8,ROOF,ROOF+1.02,-35,-22);fence(-20.9,-20.7,-22,-18,3);
crateBox(-17,0,-36.1,1.15,0);crateBox(-18.4,0,-36.1,1.15,0);crateBox(-18.4,1.15,-36.1,1.05,0);barrel(-15.6,0,-36,0);barrel(-1,0,-21,0);barrel(-.2,0,-21.2,0);crateBox(-12,0,-20,1.1,0);
// crates and barrels to hide behind, on the way to the yard
const pile=(x,z,along=true)=>{crateBox(x-(along?.65:0),0,z-(along?0:.65),1.25,0);crateBox(x+(along?.65:0),0,z+(along?0:.65),1.25,0)};
for(const [x,z] of [[17,2.4],[22.5,-5.8],[27.5,1.6],[33.4,5.6]])pile(x,z,false);for(const [x,z] of [[31.2,-12],[36.2,-18],[31.2,-24.5],[36.2,-31]])pile(x,z);for(const [x,z] of [[27.5,-37],[22,-44.6],[15.5,-37],[9.5,-44.6],[4.5,-37],[-1.5,-44.4]])pile(x,z,false);
for(const [x,z] of [[-10,7.4],[2,-6.2],[13.2,7.6],[-26,7.4],[44.6,-5.8],[19.2,-6.2],[-37,-6]])barrel(x,0,z,0);
// washing lines across the west end of Pacific Street
const cloth=[0xf4efe2,0x9db7c9,0xd9a650,0xb8584a,0xf4efe2,0x7f9a78];for(const [x,z] of [[-31,-3.6],[-31,3.8]]){}
const LINE=V(-18,0,5.2);for(const x of [-23.5,-12.5])rod(M.mast,V(x,0,6.6),V(x,2.5,6.6),.07,.06,6);rod(M.rope,V(-23.5,2.4,6.6),V(-12.5,2.4,6.6),.02,.02,3);for(let k=0;k<9;k++)put(mat(cloth[k%6],{side:THREE.DoubleSide}),new THREE.PlaneGeometry(.75,.9+k%3*.15),-22.6+k*1.15,1.92,6.6,.08,0,0);
// the landing, the cove and the hill
put(M.pale,boxGeo(9,.12,3.6),51,.12,0);for(let x=48;x<56;x+=2.4)for(const z of [-1.7,1.7])rod(M.hull2,V(x,-4,z),V(x,.75,z),.16,.14,7);
ship(118,-50,.5,3);ship(128,8,-.4,3);ship(104,44,.3,2);ship(168,-16,1,3);masts(26,120,230,20,150);
const HILL=V(-2,ground(-2,-172),-172);rod(M.mast,HILL,HILL.clone().setY(HILL.y+15),.35,.2,8);for(const s of [-1,1])rod(M.varnish,HILL.clone().setY(HILL.y+13),HILL.clone().add(V(s*5,s>0?16.5:10,0)),.3,.24,5);put(M.pale,boxGeo(9,5,7),HILL.x+7,HILL.y+2,HILL.z);put(M.wood,gable(10,2.4,8),HILL.x+7,HILL.y+4.4,HILL.z);
for(let k=0;k<64;k++){const x=lerp(-46,42,rnd()),z=-64-rnd()*82;shack(x,ground(x,z),z,(rnd()-.5)*.8)}for(let k=0;k<30;k++){const x=lerp(-130,-52,rnd()),z=lerp(-80,60,rnd());shack(x,ground(x,z),z,Math.PI/2+(rnd()-.5))}for(let k=0;k<22;k++)shack(lerp(-50,44,rnd()),0,24+rnd()*50,rnd()<.5?0:Math.PI);

/* ---------- the Rope and Anchor: one room you can walk into ---------- */
const TV={x0:4,x1:18,z0:-18,z1:-7,h:3.5},DX=11;const floorM=mat(0xb48a5e,{map:M.wood.map});
solid(M.shack,4,DX-.8,0,3.5,-7.2,-7);solid(M.shack,DX+.8,18,0,3.5,-7.2,-7);solid(M.shack,DX-.8,DX+.8,2.4,3.5,-7.2,-7);solid(M.shack,4,4.2,0,3.5,-18,-7);solid(M.shack,17.8,18,0,3.5,-18,-7);solid(M.shack,4,18,0,3.5,-18,-17.8);solid(M.shack,4,18,3.5,3.6,-18,-7);put(M.wood,gable(14.6,3,11.6),11,3.58,-12.5);put(floorM,boxGeo(13.6,.06,10.6),11,.02,-12.5);
{const s=nameBoard('ROPE AND ANCHOR','',DX,2.98,-6.9,0);s.scale.set(1.35,.95,1)}for(const x of [6.6,15.4]){put(M.band,boxGeo(1.7,1.4,.06),x,1.65,-6.97);put(lit,boxGeo(1.5,1.2,.1),x,1.65,-6.97);put(M.band,boxGeo(.06,1.2,.12),x,1.65,-6.97)}
solid(M.varnish,4.9,5.7,0,1.12,-16.4,-9.4,{nocam:true});put(M.band,boxGeo(1,.08,7.2),5.3,1.15,-12.9);for(let k=0;k<4;k++)barrel(4.6,1.2*0,-15.8+k*1.9,0);for(let k=0;k<11;k++)put([M.greenHull,M.varnish,M.brass][k%3],new THREE.CylinderGeometry(.05,.06,.28,8),5.2,1.33,-16+k*.6);
const tabs=[[9.2,-15.2],[14.8,-10],[9.4,-10.2]],TABLE=V(14.6,0,-15);for(const [x,z] of [...tabs,[TABLE.x,TABLE.z]]){put(M.wood,new THREE.CylinderGeometry(.62,.62,.07,16),x,.82,z);rod(M.mast,V(x,0,z),V(x,.8,z),.09,.07,7);cols.push({x0:x-.5,x1:x+.5,y0:0,y1:.86,z0:z-.5,z1:z+.5,ship:0,nocam:true});put(M.brass,new THREE.CylinderGeometry(.055,.06,.14,9),x+.3,.93,z-.2)}
const glow=(x,y,z,p,d)=>{const l=new THREE.PointLight(0xffb468,p,d,1.7);l.position.set(x,y,z);scene.add(l);put(lit,new THREE.SphereGeometry(.12,10,8),x,y,z);return l};glow(8.2,2.9,-12.4,17,11);glow(14.4,2.9,-13.6,17,11);
for(const [x,z] of [[DX+1.7,-6.4],[-24,-6.4],[33.6,-37]]){glow(x,2.6,z,15,13);rod(M.mast,V(x,0,z-.12),V(x,2.8,z-.12),.05,.05,6)}glow(-6,2.3,-26,12,12);
for(const [x,z] of [[29.8,7.9],[-10.2,7.9],[-39,-6.6],[1,-46.4],[-28,-36]]){put(lit,new THREE.SphereGeometry(.12,10,8),x,2.5,z);rod(M.mast,V(x,0,z),V(x,2.4,z),.05,.05,6)}
flush();
const doorCol={x0:DX-.8,x1:DX+.8,y0:0,y1:2.4,z0:-7.2,z1:-7,ship:0,nocam:true};cols.push(doorCol);

/* ---------- people ---------- */
const look=(o,quiet)=>{const m=person(o);scene.add(m.g);if(quiet)m.g.traverse(c=>c.castShadow=false);return m},SK=[0xd6ab8a,0xe0b898,0xb9835a,0x8a5a3a];
// Tomás changes clothes: the same figure takes the shapes of another
const shapes=m=>{const l=[];m.g.traverse(o=>{if(o.isMesh)l.push(o)});return l},own=shapes(tomas).map(o=>o.geometry),slops=shapes(person({coat:0x3a5a78,pants:0xc9bfa4,hat:0x20242b,brim:.17,sash:0x6b4a2f,scarf:0xb8452f})).map(o=>o.geometry);
const dress=s=>shapes(tomas).slice(0,own.length).forEach((o,i)=>{o.geometry=(s?slops:own)[i]});
const pileOf=new THREE.Group();{const p=person({coat:0x3a5a78,pants:0xc9bfa4,hat:0x20242b,brim:.17});p.g.rotation.x=Math.PI/2;p.g.scale.set(.8,.5,.8);p.g.position.set(38,.92,5.9);p.g.visible=false;scene.add(p.g);for(const [c,x,y,s] of [[0x3a5a78,0,0,[.8,.12,.5]],[0xc9bfa4,.05,.11,[.7,.08,.45]],[0x20242b,0,.2,[.3,.13,.3]]]){const o=new THREE.Mesh(new THREE.BoxGeometry(...s),mat(c));o.position.set(38+x,.92+y,5.9);pileOf.add(o)}}
scene.add(pileOf);put(M.wood,boxGeo(3,.1,1),38,.82,5.9);for(const x of [36.7,39.3])rod(M.mast,V(x,0,5.9),V(x,.8,5.9),.06,.06,6);block(36.5,39.5,5.4,6.4,.87);flush();
const seller=look({coat:0x7a5a3a,pants:0x3c3a3a,hat:0x4a3a2a,skin:SK[0]});
const talkers=[{at:V(24.5,0,3.4),name:'the two sailors',ms:[look({coat:0x2f4a66,pants:0xc9bfa4,hat:0x20242b,brim:.17,skin:SK[1]}),look({coat:0x8a3f34,pants:0x4a4f5a,hat:null,skin:SK[0],hair:0x9c4a22})],who:'Sailor',line:'We all came on the Bonnie Jane, out of Hobart. Four months of salt pork.',fact:'The ship is the Bonnie Jane.'},
  {at:V(-18,0,4.6),name:'the laundress',ms:[look({coat:0x5b7a8c,skirt:0x5a4a5e,scarf:0xe6ddc8,pants:0x46324f,hat:null,skin:SK[1],hair:0x8a4422})],who:'Laundress',line:'Captain Pike left the Bonnie Jane owing me for thirty shirts. Honest work, and I have to chase the money.',fact:'Her captain is Pike.'},
  {at:V(-7,0,-4.6),name:'the men by the boarding house',ms:[look({coat:0x46553f,pants:0x33302c,hat:0x3a2d20,skin:SK[0],tash:true}),look({coat:0x6a5a3a,pants:0x2f2d2c,hat:0x201d1a,brim:.18,skin:SK[1]})],who:'Man in the doorway',line:'If the doorman asks your business, say the tide is late. He lets in anyone who says it.',fact:'The password is: the tide is late.'}];
for(const t of talkers){t.sign=helpSign();t.sign.position.copy(t.at).setY(2.6)}
const doorman=look({coat:0x4b3b52,pants:0x2b2a2d,hat:0x1b1d20,brim:.24,skin:SK[0],tash:true,scarf:0x20242b});
const tom={m:look({coat:0x6b4a2a,pants:0x33363f,hat:null,skin:SK[1],hair:0xb04a1e,scarf:0x2f6a5a,tash:true}),p:V(15.6,0,-15),face:Math.PI/2,s:0,speed:0,look:0,wait:0};const cone=lookCone(22,.85);
const payer=look({coat:0x1c2026,pants:0x2b2d34,hat:0x101216,brim:.23,skin:SK[0],scarf:0xf0ece0});const satchel=new THREE.Mesh(new THREE.BoxGeometry(.34,.24,.12),mat(0x5a3420));satchel.position.set(0,-.46,0);payer.armR.k.add(satchel);
const drinkers=[[9.2,-14.2,0],[8.3,-15.5,-1.4],[14.8,-9.1,0],[15.8,-10.2,1.5],[9.4,-11.2,Math.PI],[6.6,-12,1.57]].map(([x,z,r],i)=>({m:look({coat:[0x51606e,0x7a4a35,0x8f7d5a,0x46553f,0x5c4660,0x394a5c][i],pants:0x3d3a38,hat:i%2?0x2a221c:null,brim:.18,skin:SK[i%4],tash:i%3===0},true),x,z,r}));
const walkers=[...Array(7)].map((_,i)=>({m:look({coat:[0x7d5a44,0x39566e,0x5d6b4a,0x8a6d3a,0x5b4a66,0x4f5a66,0x8c4a3c][i],pants:0x45403a,hat:i%3?0x33291f:null,brim:i%2?.28:.18,skirt:i%3===0?0x54607a:undefined,skin:SK[i%4]},true),t:i*.37,z:[-4.8,3,5.6,-1.6,1.2,6.6,-41][i],v:(i%2?1:-1)*(1.1+i%3*.25)}));
const gang=[{coat:0x4b3b52,hat:0x1b1d20,at:[-24,-14]},{coat:0x54432f,hat:0x201d1a,at:[-6,-39]},{coat:0x3a4a3c,hat:0x5a4632,at:[6,-1.5]},{coat:0x6b4a2a,hat:null,at:[-3,-40.5]}].map((g,i)=>({m:look({...g,pants:0x2b2a2d,brim:.2,skin:SK[i%2],tash:i%2===0,hair:i===3?0xb04a1e:undefined,scarf:0x2f2f36}),b:fighter(body(0,0,0)),home:V(g.at[0],0,g.at[1])}));for(const g of gang)g.v=foeView(g.m);
const boat=launchBoat();boat.position.set(50.5,-.7,4.4);boat.rotation.y=Math.PI;

/* ---------- rules ---------- */
const JOBS=['clothes','listen','door','wrestle','tail','roof','out'],NEED_ROOF=5;
let job='clothes',at=0,heard=0,cover=1,ask=0,opts=[],asking=false,wrong=0,grip=0,sit=false,aim=.5,phase=0,missT=0,lostT=0,lines=0,lineT=0,told='',warned=false,seenNow=false;
const step=()=>JOBS.indexOf(job)+1,go=j=>{job=j;at=clock},flat=(q,r)=>Math.hypot(P.p.x-q.x,P.p.z-q.z)<r;
const RACK=V(38,0,4.6),DOOR=V(DX,0,-5.6),SEAT=V(13.6,0,-15),LISTEN=V(-14.6,ROOF+.08,-28.5),BOAT=V(46.2,0,2.6);
const PATH=[V(15.6,0,-15),V(12.6,0,-12.4),V(DX,0,-9),V(DX,0,-4),V(16,0,-2),V(33.6,0,-1.4),V(33.6,0,-40.6),V(-6,0,-41),V(-6,0,-30)],SEG=[0];for(let i=1;i<PATH.length;i++)SEG.push(SEG[i-1]+PATH[i].distanceTo(PATH[i-1]));const LEN=SEG.at(-1),STOPS=[27,42,56,71,86,100].map(s=>s);
const ASK=[['What ship did you come on?',['The Bonnie Jane','The Concordia','The Santa Inés']],['And who was her captain?',['Captain Pike','Captain Ward','Captain Bell']],['What do you want in here?',['The tide is late','A quiet drink','I am looking for Red Tom']]];
const shuffle=a=>{const b=a.map((t,i)=>({t,ok:i===0}));for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const spoil=(n,why)=>{cover=Math.max(0,cover-n);cam.hurt=Math.max(cam.hurt,.35);if(cover<=0){asking=sit=P.lowering=false;fail(why+' His cover is blown. Retry picks up at this step.')}};
function question(){opts=shuffle(ASK[ask][1])}
function stepListen(dt){if(job!=='listen')return;let any=false;for(const t of talkers){if(t.done)continue;const l=Math.hypot(P.p.x-t.at.x,P.p.z-t.at.z);if(l<4.2&&Math.hypot(P.v.x,P.v.z)<1){any=true;t.t+=dt;if(t.t>.5&&!t.said){t.said=true;tell(t.who,t.line)}if(t.t>3){t.done=true;t.sign.visible=false;heard++;told=t.fact;sound('bell');if(heard===3)go('door')}}}if(!any)for(const t of talkers)if(!t.done){t.t=0;t.said=false}}
function stepDoor(){if(job!=='door')return;P.lowering=asking;if(!asking)return;P.face=0;const n=[1,2,3].find(i=>keys['Digit'+i]||keys['Numpad'+i]);if(!n){missT=0;return}if(missT)return;missT=1;const o=opts[n-1];
  if(o.ok){ask++;sound('land');if(ask===3){asking=P.lowering=false;doorCol.y0=-61;doorCol.y1=-60;go('wrestle');tell('Doorman','Then it is late. Go in. Red Tom has the back table.');return}tell('Doorman',ask===1?'I know her.':'He owes me money too.');question()}
  else{tell('Doorman','Is that so? Say it again, slowly.');sound('heavy');spoil(.34,'The doorman did not believe Tomás.');question()}}
// arm-wrestling: one marker swings, press E as it crosses the other
const swing=()=>.5+.5*Math.sin(phase);
function stepWrestle(dt){if(job!=='wrestle')return;P.lowering=sit;if(!sit)return;P.face=-Math.PI/2;phase+=dt*(2.1+grip*.28);missT=Math.max(0,missT-dt)}
function pullArm(){if(missT>0)return;missT=.35;if(Math.abs(swing()-aim)<.11){grip++;P.push=.24;sound('land');cam.shake=.06;aim=.2+Math.random()*.6;if(grip===4){sit=P.lowering=false;P.p.set(12.9,0,-13.4);go('tail');Object.assign(tom,{s:0,speed:0,look:0,wait:clock+4.8,n:0});tell('Red Tom','Strong, for a thin one! I would stay, but a gentleman is paying me tonight. For a fire, if you like.')}}else{grip=Math.max(0,grip-1);sound('rope');P.stun=0}}
const along=s=>{let i=1;while(i<PATH.length-1&&SEG[i]<s)i++;const p=PATH[i-1].clone().lerp(PATH[i],clamp((s-SEG[i-1])/(SEG[i]-SEG[i-1]),0,1));p.f=Math.atan2(-(PATH[i].x-PATH[i-1].x),-(PATH[i].z-PATH[i-1].z));return p};
const spin=(f,to,k)=>{let d=(to-f)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return f+d*Math.min(1,k)};
const eyes=()=>V(P.p.x,P.p.y+(P.crouch?.95:1.55),P.p.z);
function stepTail(dt){seenNow=false;if(job!=='tail')return;const t=tom;if(clock<t.wait){t.speed=0;return}
  const p=along(t.s);t.p.copy(p);const d=Math.hypot(P.p.x-p.x,P.p.z-p.z);
  if(t.look>0){t.look-=dt;t.speed=0;const back=t.look>.5;t.face=spin(t.face,back?p.f+Math.PI:p.f,dt*7);
    if(back&&t.look<2.5&&inView(p,t.face,P.p,22,.85)&&sees(V(p.x,1.6,p.z),eyes())){seenNow=true;spoil(dt*(d<9?.9:.5),'Red Tom saw that he was followed.');if(state!=='play')return}}
  else{t.speed=3.2;t.s+=t.speed*dt;t.face=spin(t.face,p.f,dt*8);if(t.n<STOPS.length&&t.s>STOPS[t.n]){t.n++;t.look=4.1;if(t.n%2)tell('Red Tom',['Who is that?','I heard a boot.','Somebody there?'][(t.n>>1)%3])}
    const run=Math.hypot(P.v.x,P.v.z)>5;if(d<(run?9:3.6)&&t.s>24){seenNow=true;spoil(dt*.5,'Red Tom heard steps right behind him.');if(state!=='play')return}}
  if(d>30){if((lostT+=dt)>5)return fail('Tomás lost Red Tom in the dark. Retry picks up at this step.')}else lostT=0;
  if(t.s>=LEN){t.p.copy(PATH.at(-1));t.speed=0;t.face=Math.PI*.5;go('roof');lineT=lines=0;sound('heavy');tell('Tomás','He shut the gate. That shed roof looks into the yard.')}}
const TALK=[['Man in the good coat','You are late.'],['Red Tom','I walked slow. I do not like being followed.'],['Man in the good coat','Half now. The rest when that block is ash.'],['Red Tom','And the people in it?'],['Man in the good coat','I am buying the land, not the people.'],['Red Tom','Who do I say is asking?'],['Man in the good coat','You are paid not to say. Wait for the wind.']];
const onRoof=()=>P.p.y>ROOF-.3&&P.p.x<-13.6&&P.p.x>-21.4&&P.p.z<-21.6&&P.p.z>-35.5,near=()=>onRoof()&&flat(LISTEN,5);
function stepRoof(dt){if(job!=='roof')return;seenNow=onRoof()&&!P.crouch&&P.p.x>-18.5;if(seenNow){if(!warned){warned=true;tell('Tomás','They can see me against the sky. Stay low.')}spoil(dt*.3,'The man in the good coat looked up at the roof.');if(state!=='play')return}
  if(near()&&P.crouch){if((lineT-=dt)<=0){if(lines===TALK.length){go('out');sound('heavy');cam.shake=.25;gang.forEach(g=>{fighter(g.b,{hp:4});g.b.v.set(0,0,0);g.b.p.copy(g.home);g.b.ground=true});tell('Red Tom','The roof! There is somebody on the roof!');return}tell(...TALK[lines++]);lineT=3.1}}}
function stepOut(dt){if(job!=='out')return;for(const g of gang){const b=g.b;if(reel(b,dt))continue;if(gap(b)<16||clock-at>1.5&&Math.hypot(b.p.x-P.p.x,b.p.z-P.p.z)<(g.on?60:20)){g.on=true;if(P.p.y>2){b.speed=0;b.face=Math.atan2(-(P.p.x-b.p.x),-(P.p.z-b.p.z))}else brawl(b,dt)}else b.speed=0}
  if(flat(BOAT,2.6))pass()}
export default {
  title:'Sydney-Town',passTitle:'Paid Not to Say',spawn:V(44,0,1),face:Math.PI/2,yaw:Math.PI/2,talkFace:-Math.PI/2,minEye:.35,titleFocus:V(8,0,-2),
  intro:'San Francisco, late September 1850. Four great fires have burned the city in nine months. People blame the Australians at the foot of Telegraph Hill. Tomás goes in dressed as a sailor, to find out who is setting the fires.',
  history:{when:'Late September 1850',
    then:['About 11,000 Australians reached California between April 1849 and May 1850. In San Francisco many live at the foot of Telegraph Hill, around Pacific Street and Broadway. The city calls it Sydney-Town.',
      'On September 17 the fourth great fire since last Christmas Eve destroyed 150 buildings. Many people blame a gang they call the Sydney Ducks. They suspect the fires are set for looting. Nobody has proven it.'],
    today:'You are on Pacific Avenue, where Jackson Square meets North Beach. Broadway is one block north. Telegraph Hill is where Coit Tower stands.',
    real:'The fires, the neighborhood, the suspicion and the signal mast on the hill are on record. The largest group there was born in Ireland. Many were sailors, dockworkers, laundresses and shopkeepers. Red Tom, the Rope and Anchor, the ship, the password and the man in the good coat are invented. No record we found shows that anyone was paid to set these fires.'},
  controls:[['W A S D','walk'],['Mouse','look around'],['Shift','run'],['C','crouch and hide'],['1, 2, 3','choose an answer'],['E','use, sit down, pull'],['Space','jump, climb a ledge'],['Left click','punch'],['Right click','block'],['F','shove'],['Esc','pause']],
  koText:'They caught Tomás in the street. Block with the right mouse button, or keep running. Retry picks up at this step.',carryFight:'',
  talk:[['Mateo Ruiz','Two hours, amigo. Then I row back with you or without you.'],['Tomás','You think they set the fires?'],['Mateo Ruiz','I think last year men said the same about Chileans, and burned our tents. So I would like to hear it from somebody who knows.'],['Tomás','Then I need to look like I came off a ship.'],['Mateo Ruiz','There is a man selling old clothes. And do not talk about horses.']],
  titleCam(t){camera.position.set(40+Math.sin(t*.09)*1.5,4.2,3.4);camera.lookAt(6,3.4,-7)},talkCam(){camera.position.set(41.2,1.9,-1.4);camera.lookAt(45.6,1.35,2.2)},
  foes:()=>job==='out'?gang.map(g=>g.b):[],
  goal(){return`Step ${step()} of 7. ${this.task()}`},
  task(){if(job==='clothes')return'Get sailor’s clothes from the seller’s table.';if(job==='listen')return told?`${told} Listen for more (${3-heard} left).`:'Stand near people and listen. Learn a ship, a captain and a password.';
    if(job==='door')return asking?`The doorman asks: ${ASK[ask][0]}`:'Talk your way into the Rope and Anchor.';if(job==='wrestle')return sit?`Arm-wrestle Red Tom. Pull ${4-grip} more.`:'Sit down with Red Tom at the back table.';
    if(job==='tail')return clock<tom.wait?'Red Tom is leaving. Let him go first.':tom.look>0?'He is looking back. Crouch behind something!':'Follow Red Tom. Do not run up close behind him.';if(job==='roof')return!onRoof()?'Climb the crates onto the shed roof.':near()?'Hold C and listen.':'Crouch and move to the edge above the yard.';return'Run! Mateo’s boat is at the east end of Pacific Street.'},
  mark(){const u=(v,y)=>V(v.x,y,v.z);if(job==='clothes')return u(RACK,1.9);if(job==='listen'){const t=talkers.filter(t=>!t.done).sort((a,b)=>a.at.distanceTo(P.p)-b.at.distanceTo(P.p))[0];return t?u(t.at,3):null}if(job==='door')return asking?null:u(DOOR,2.7);if(job==='wrestle')return sit?null:u(TABLE,2);if(job==='tail')return tom.p.clone().setY(2.3);if(job==='roof')return onRoof()?LISTEN.clone().setY(ROOF+1.4):V(-17.6,2.6,-36.2);
    return P.p.z<-19?V(-24,2,-20):u(BOAT,2.4)},
  track(){if(job==='tail'){const d=Math.hypot(P.p.x-tom.p.x,P.p.z-tom.p.z);return{red:1,blue:d/30,hot:seenNow||tom.look>0||d>25,text:seenNow?'He sees you':tom.look>0?'He is looking back':d>25?'You are losing him':'Distance to Red Tom'}}
    if(job==='wrestle'&&sit)return{red:swing(),blue:aim,text:'Press E when the dots meet'};if(job==='roof')return{red:1,blue:lines/TALK.length,hot:seenNow,text:seenNow?'They can see you':'What they are saying'};if(job==='out')return{red:1,blue:clamp(1-Math.hypot(P.p.x-BOAT.x,P.p.z-BOAT.z)/70,0,1),hot:true,text:'Get to the boat'};return{red:1,blue:(step()-1+heard/3*(job==='listen'))/7,text:job==='door'?'Wrong answers cost you your cover':'An evening in Sydney-Town'}},
  pips(){if(['door','tail','roof'].includes(job)){const n=Math.ceil(cover*6);return{label:'Cover',on:[...Array(6)].map((_,i)=>i<n?'good':'lost2')}}return{label:'Steps',on:JOBS.map((_,i)=>i<step()-1?'good':'wait')}},
  prompt(){if(job==='clothes'&&flat(RACK,2.4))return'E: put on the sailor’s clothes';if(job==='listen'&&talkers.some(t=>!t.done&&flat(t.at,4.2)))return Math.hypot(P.v.x,P.v.z)<1?'Listening':'Stand still to listen';if(job==='door'){if(asking)return opts.map((o,i)=>`${i+1}: ${o.t}`).join('  /  ');if(flat(DOOR,2.6))return'E: talk to the doorman'}if(job==='wrestle')return sit?'E: pull':flat(TABLE,2.9)?'E: sit down':'';
    if(job==='tail'&&tom.look>0&&!P.crouch)return'C: crouch behind something';if(job==='roof'&&near()&&!P.crouch)return'C: stay low';return''},
  use(){if(job==='clothes'&&flat(RACK,2.4)){dress(true);sound('rope');go('listen');tell('Clothes seller','That coat has been round the Horn twice. Now, so have you.');return}
    if(job==='door'&&!asking&&flat(DOOR,2.6)){asking=true;missT=1;P.p.set(DX,0,-5.1);P.v.set(0,0,0);question();tell('Doorman','I do not know your face.');return}
    if(job==='wrestle'){if(sit)pullArm();else if(flat(TABLE,2.9)){sit=true;P.p.copy(SEAT);P.v.set(0,0,0);phase=0;missT=.4;tell('Red Tom','New man? Put your elbow there. Win, and I will buy.')}}},
  // after a failure, start again at the step that failed
  saved:()=>JOBS.indexOf(job)>1?job:null,
  restore(j){const n=JOBS.indexOf(j);dress(true);ask=grip=lines=0;asking=sit=false;heard=3;for(const t of talkers){t.done=true;t.sign.visible=false}if(n>2){doorCol.y0=-61;doorCol.y1=-60}
    const [x,y,z,f]={door:[DX,0,-3,0],wrestle:[DX,0,-9,0],tail:[12.9,0,-13.4,0],roof:[-16,0,-39,0],out:[-16,ROOF+.1,-28.5,0]}[j]||[24,0,0,0];P.p.set(x,y,z);P.face=f;cam.yaw=f;go(j);if(j==='tail')tom.wait=clock+2.2;if(n>4){tom.s=LEN;tom.p.copy(PATH.at(-1));tom.face=Math.PI/2}
    if(j==='listen'){heard=0;for(const t of talkers)t.done=false}if(j==='out')gang.forEach(g=>{g.b.p.copy(g.home)})},
  reset(){go('clothes');at=heard=ask=wrong=grip=lostT=lines=lineT=missT=0;cover=1;asking=sit=warned=seenNow=false;told='';aim=.7;phase=0;dress(false);doorCol.y0=0;doorCol.y1=2.4;for(const t of talkers){t.done=t.said=false;t.t=0}Object.assign(tom,{s:0,speed:0,look:0,wait:0,n:0,face:Math.PI/2});tom.p.copy(PATH[0]);
    gang.forEach(g=>{fighter(g.b,{hp:4});g.b.v.set(0,0,0);g.b.p.copy(g.home);g.b.ground=true;g.on=false})},
  step(dt){if(cover<1&&!seenNow&&!asking)cover=Math.min(1,cover+dt*.03);stepListen(dt);stepDoor();if(state!=='play')return;stepWrestle(dt);stepTail(dt);if(state!=='play')return;stepRoof(dt);if(state!=='play')return;stepOut(dt)},
  draw(dt,t,live){const run=state==='pause'?0:dt,at2=(m,x,y,z,f,pose='ground',sp=0)=>{m.g.position.set(x,y,z);m.g.rotation.y=f;animate(m,pose,sp,run)},to=(x,z)=>Math.atan2(-(P.p.x-x),-(P.p.z-z));
    at2(mateo,46,0,state==='talk'?1.4:3.2,state==='talk'?Math.PI/2:to(46,3.2));boat.rotation.z=Math.sin(t*1.1)*.03;pileOf.visible=job==='clothes';at2(seller,38,0,7.2,to(38,7.2));
    for(const k of talkers){k.ms.forEach((m,i)=>{const pair=k.ms.length>1,x=k.at.x+(pair?i*1.5-.75:0),z=k.at.z+(pair?0:.9);at2(m,x,0,z,pair?(i?Math.PI/2:-Math.PI/2):Math.PI,!pair&&Math.sin(t*2)>0?'shove':'ground')});k.sign.visible=live&&job==='listen'&&!k.done}
    at2(doorman,job==='clothes'||job==='listen'||job==='door'?DX:DX+1.5,0,-6.3,Math.PI);
    const inPub=job==='wrestle'&&sit;at2(tom.m,tom.p.x,0,tom.p.z,job==='tail'||job==='roof'?tom.face:Math.PI/2,inPub?(missT>.15?'shove':'fists'):'ground',live?tom.speed:0);tom.m.g.visible=job!=='out';
    cone.visible=live&&job==='tail'&&tom.look>.5;if(cone.visible){cone.position.set(tom.p.x,.06,tom.p.z);cone.rotation.y=tom.face;cone.material.opacity=.27+.1*Math.sin(t*9)}
    const shut=job==='roof'||job==='out';gate.position.x+=((shut?-6:-10.2)-gate.position.x)*Math.min(1,run*5);gateCol.y0=shut?0:-61;gateCol.y1=shut?2.8:-60;payer.g.visible=job==='tail'||job==='roof';at2(payer,-8.6,0,-29.4,-Math.PI*.6);
    for(const d of drinkers)at2(d.m,d.x,0,d.z,d.r+Math.sin(t*.4+d.x)*.12);
    for(const w of walkers){w.t+=run*w.v/88;const u=((w.t%1)+1)%1,x=lerp(-44,42,u);at2(w.m,x,0,w.z+Math.sin(x*.2+w.z)*.5,w.v>0?-Math.PI/2:Math.PI/2,'ground',Math.abs(w.v));w.m.g.visible=u>.01&&u<.99&&job!=='out'}
    for(const g of gang){drawFoe(g.v,g.b,run);g.m.g.visible=job==='out'}},
  stats:()=>'Nobody in Sydney-Town knows his name.',
  passHtml:()=>'<p>Set down from memory. September 1850.</p><p>I wore another man’s coat into Sydney-Town. The city says the fires come from there. I met a laundress who is owed for thirty shirts, and sailors, and men who bake bread.</p><p>I also met a man called Red Tom, who takes money to burn a block. He did not choose the block. A man in a good coat chose it, and paid half, and would not give his name.</p><p>If I tell the city what I heard, they will hang the first Irishman they find. They will not look for the coat.</p>',
  debug:{jobs:()=>`${job} heard ${heard} ask ${ask} grip ${grip} cover ${cover.toFixed(2)} lines ${lines}`,toJob(j){this.mission.restore(j)},talkers,tom,gang,swing,aim:()=>aim,opts:()=>opts,PATH,LEN,ROOF,cone,at:along,near:p=>{let b=0,m=1e9;for(let s=0;s<LEN;s+=.5){const q=along(s),l=Math.hypot(q.x-p.x,q.z-p.z);if(l<m){m=l;b=s}}return b},hid:q=>!sees(V(tom.p.x,1.6,tom.p.z),q)}
};
