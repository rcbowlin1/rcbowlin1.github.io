/* San Francisco in the summer of 1851, one month to four months after the great fire. Shared by The Bell, Brannan's List and The Wrong Men.
   The real street order, drawn closer together: Long Wharf runs east into the cove, Sansome and Battery streets run north and south, Clay and
   Sacramento run west, Portsmouth Square with the old adobe custom house lies west, Dupont Street behind it, and the jail stands at its north end.
   +X is east, -Z is north. Street level is y = 0, water is at -1.7. */
import {THREE,V,lerp,smooth,fbm,rnd,scene,mat,M,put,flush,boxGeo,cols,nets,solid,rod,flag,nameBoard,barrel,crateBox,gable,grid,tint,makeWater} from './engine.js';
import {frame,shack,masts,lit} from './town.js';
import {GOLD,GREEN,SAND,farShores} from './land.js';
import {ruts} from './ground.js';
import {ship} from './boats.js';
export const WATER=-1.7,WHARF={x0:44,x1:150,z0:-5,z1:5},HQ1=V(-4,0,47),HQ2=V(25.4,0,33),ADOBE=V(-103,0,-21),JAIL=V(-117,0,-91),PLAZA=V(-84,0,-20),POLE=V(-82,0,-14);
export const BRICK=mat(0x9c6554),MORTAR=mat(0x7d5447),HULK={x0:86,x1:116,z0:8.2,z1:16.6,y:3.4};
export const SHIPS=[[118,-44,.3,3],[150,-70,-.5,3],[84,-74,.1,2],[172,44,.9,3],[128,62,-.2,2],[74,74,.4,2],[196,-16,1.2,3]];
// true where a rowboat cannot go: shore, wharf, moored ships, the edge of the cove
export const afloat=(x,z,m=1)=>{if(x<46+m||x>214||Math.abs(z)>112||x<WHARF.x1+m&&Math.abs(z)<5+m||x>HULK.x0-3-m&&x<HULK.x1+4+m&&z>5&&z<HULK.z1+m)return true;return SHIPS.some(([a,b,r])=>{const dx=x-a,dz=z-b,l=dx*Math.cos(r)-dz*Math.sin(r),w=dx*Math.sin(r)+dz*Math.cos(r);return(l/(13+m))**2+(w/(3.4+m))**2<1})};
const LOTS=[ // x0,x1,z0,z1,height,side of the street,name
  [-15,-5,-14.5,-6,3.6,'e','SHIP CHANDLER'],[-15,-5,-4,6,4.4,'e','OYSTERS'],[-15,-5,17.5,27,4,'e','AUCTION ROOMS'],[-15,-5,28.5,38,3.6,'e','HARDWARE'],
  [5,14,-24,-15.5,3.8,'w','SAIL LOFT'],[5,14,-14,-7,3.4,'w','BARBER'],[5,13.4,17.5,25,3.8,'w','PRINTING'],[5,13.4,41.5,54,4.2,'w','STORAGE'],
  [15.5,27,-17,-7,4.2,'s','COMMISSION HOUSE'],[29,41,-17,-7,3.6,'s','FISH AND GAME'],[16,24,8,13,3,'n','COFFEE'],
  [35,43,8,17,3.6,'w','RIGGING'],[35,43,19,29,4.2,'w','TEA AND SILK'],[35,43,31,41,3.8,'w','LUMBER OFFICE'],[35,43,43,54,4.2,'w','FLOUR'],[14.5,25,43,54,4,'e','DRAYAGE'],
  [-27,-17,-37,-25.5,4.4,'s','MONTGOMERY HOUSE'],[-40,-29,-37,-25.5,3.8,'s','DAGUERREOTYPES'],[-54,-42,-37,-25.5,5,'s','ARCADE'],[-14,3,-37,-25.5,4,'s','ASSAY OFFICE'],
  [-28,-17,-14.5,-5,3.8,'n','DRUGS'],[-42,-30,-14.5,-5,4.4,'n','CLOTHING'],[-55,-44,-14.5,-5,3.8,'n','BOOKS'],
  [-28,-17,-3.5,6.5,3.6,'s','CARPENTER'],[-42,-30,-3.5,6.5,4,'s','LODGINGS'],[-55,-44,-3.5,6.5,3.6,'s','SADDLERY'],
  [-29,-17,17.5,28,4.2,'n','WINES'],[-44,-31,17.5,28,3.6,'n','BAKERY'],[-60,-46,17.5,28,4.4,'n','BILLIARD HALL'],[-76,-62,17.5,28,3.8,'n','PROVISIONS'],[-92,-78,17.5,28,4,'n','STABLE'],[-107,-94,17.5,28,3.6,'n','LAUNDRY'],
  [-72,-61,-58,-46,5.2,'s','LODGING HOUSE'],[-86,-74,-58,-46,4.4,'s','EMPIRE SALOON'],[-98,-88,-58,-46,3.8,'s','NEWS DEPOT'],
  [-134,-123,-24,-12,3.6,'e',''],[-134,-123,-38,-26,4,'e','RESTAURANT'],[-134,-123,-54,-40,3.6,'e',''],[-134,-123,-70,-56,4.2,'e','LODGINGS'],[-134,-123,-86,-72,3.6,'e',''],[-134,-123,-10,4,4,'e','MONUMENTAL'],[-134,-123,6,20,3.6,'e',''],
  [-111,-101,-74,-60,3.8,'w','BLACKSMITH'],[-111,-101,-89,-76,3.4,'w','']];
// a full ship that a player can walk on: deck H.y between x0, x1, z0 and z1. net: a cargo net up her north side from the wharf
export function vessel(H,night=false,net=false){const c=(H.x0+H.x1)/2,m=(H.z0+H.z1)/2,g=new THREE.SphereGeometry(1,26,10,0,Math.PI*2,Math.PI/2,Math.PI/2).toNonIndexed();g.scale(18.5,5.4,4.7);put(M.brownHull,g,c,H.y+.1,m);cols.push({x0:H.x0,x1:H.x1,y0:-5,y1:H.y,z0:H.z0,z1:H.z1,ship:0});for(let k=0;k<13;k++)put(M.deck,boxGeo(30,.1,.6),c,H.y-.02,H.z0+.36+k*.64);
    for(const z of [H.z0+.1,H.z1-.1])for(const [a,b] of z<m?[[H.x0,H.x0+13],[H.x0+16.4,H.x1]]:[[H.x0,H.x1]]){solid(M.hull2,a,b,H.y,H.y+.95,z-.1,z+.1,{nocam:true});put(M.band,boxGeo(b-a,.09,.3),(a+b)/2,H.y+.98,z)}for(const x of [H.x0+.1,H.x1-.1])solid(M.hull2,x-.1,x+.1,H.y,H.y+.95,H.z0,H.z1,{nocam:true});
    solid(M.pale,H.x0+2,H.x0+9,H.y,H.y+2.5,H.z0+1.6,H.z1-1.6);put(M.wood,boxGeo(7.6,.16,6),H.x0+5.5,H.y+2.56,m);put(M.varnish,boxGeo(.1,2,1),H.x0+9.03,H.y+1,m);for(const z of [m-1.8,m+1.8])put(night?lit:M.glass,boxGeo(.1,.6,.6),H.x0+9.03,H.y+1.5,z);if(net)solid(M.varnish,H.x0+17.6,H.x0+20.4,H.y,H.y+.55,m-1.2,m+1.2,{nocam:true});
    for(const x of [H.x0+12.5,H.x0+24]){rod(M.mast,V(x,H.y,m),V(x,24,m),.3,.12,9);cols.push({x0:x-.3,x1:x+.3,y0:H.y,y1:20,z0:m-.3,z1:m+.3,ship:0,nocam:true});for(const y of [11,16,20])rod(M.sail,V(x,y,m-(25-y)*.42),V(x,y,m+(25-y)*.42),.18,.18,6);for(const s of [-1,1])for(const d of [-1.6,1.6])rod(M.rope,V(x+d,H.y+.9,m+s*4.1),V(x,18,m),.03,.03,3)}rod(M.mast,net?V(H.x0+25,3.6,m):V(H.x0+30,4.4,m),V(H.x0+38,6.4,m),.24,.1,8);
    if(net){const n={a:V(H.x0+14.7,0,4.75),b:V(H.x0+14.7,H.y,H.z0+.05),side:V(1,0,0),foot:V(H.x0+14.7,0,4.2),exit:V(H.x0+14.7,H.y,H.z0+1),w0:2.8,w1:2.6,ship:0,noCatch:true},u=n.b.clone().sub(n.a).normalize();n.n=V(0,u.z,-u.y);if(n.n.z>0)n.n.negate();nets.push(n);const at=(t,q)=>n.a.clone().lerp(n.b,t).add(V(q*lerp(n.w0,n.w1,t)/2,0,0));for(let k=-3;k<=3;k++)rod(M.rope,at(0,k/3),at(1.02,k/3),.03,.03,4);for(let t=.06;t<1;t+=.1)rod(M.ratline,at(t,-1),at(t,1),.028,.028,4)}}
export function cove({night=false,flagKind='us',hulk=true,skip=-1}={}){
  const h=(x,z)=>{const w=Math.max(-136-x,0),n=Math.max(-119-z,0),s=Math.max(z-60,0),east=Math.max(0,x-43);let y=smooth(0,190,w)*70*(.4+.8*fbm(x*.012,z*.012))+smooth(0,160,n)*46*(.4+.8*fbm(x*.014+4,z*.014))+smooth(0,200,s)*20*fbm(x*.012,z*.012);if(x>-96)y+=smooth(-60,-150,z)*smooth(-96,-50,x)*smooth(70,30,x)*34*(.6+.5*fbm(x*.02,z*.02));return y-Math.min(5,east*1.3)};
  const DIRT=new THREE.Color(0xb39c7c),ASH=new THREE.Color(0x8d8780);
  grid(140,130,(u,v)=>{const x=lerp(-340,90,u),z=lerp(-320,260,v);return[x,h(x,z)-.04,z]},([x,y,z])=>{const n=fbm(x*.06,z*.06);if(x<-138||z<-120||z>62||y>.6)tint.copy(GREEN).lerp(GOLD,smooth(.3,.62,n)*.85);else{tint.copy(DIRT).lerp(ASH,smooth(.4,.7,n)*.5);if(n<.36)tint.multiplyScalar(.82)}if(x>42)tint.lerp(SAND,.8)});
  farShores();const water=makeWater();water.position.y=WATER;
  cols.push({x0:-300,x1:44,y0:-4,y1:0,z0:-300,z1:300,ship:0,nocam:true});
  const wall=(a,b,c,d)=>cols.push({x0:a,x1:b,y0:-8,y1:30,z0:c,z1:d,ship:0,nocam:true});wall(-300,-135,-300,300);wall(-300,44,-300,-118);wall(-300,44,58,300);wall(-99,44,-118,-60);wall(43.4,44,-60,-5);wall(43.4,44,5,58);
  // plank streets
  const plank=(x0,x1,z0,z1,alongX)=>{const n=Math.round((alongX?x1-x0:z1-z0)/.66);for(let k=0;k<n;k++){const a=(k+.5)*.66;put(rnd()<.05?M.varnish:M.pale,alongX?boxGeo(.58,.07,z1-z0+rnd()*.3):boxGeo(x1-x0+rnd()*.3,.07,.58),alongX?x0+a:(x0+x1)/2,.015,alongX?(z0+z1)/2:z0+a)}};
  plank(-3.8,3.8,-24,56);plank(26.6,33.4,8,56);plank(4,44,-4.6,4.6,true);plank(-60,-4,-23.6,-16.4,true);ruts([[-60,11,-16,11],[-108,12,-60,11],[-16,12,-4,12],[4,12.5,14,12.5],[-116,-88,-116,-40],[-117,-40,-116,10],[-60,-44,-60,4],[-100,2,-62,2]]);
  // Long Wharf on its piles
  solid(M.deck,WHARF.x0,WHARF.x1,-.22,0,WHARF.z0,WHARF.z1,{hide:true,nocam:true});for(let x=44;x<150;x+=.62)put(rnd()<.2?M.shack:M.pale,boxGeo(.56,.14,10+rnd()*.3),x+.3,-.06,0);for(let x=45;x<150;x+=5)for(const z of [-4.7,0,4.7])rod(M.hull2,V(x,-5,z),V(x,z?.55:-.1,z),.2,.18,7);for(const z of [-4.9,4.9])put(M.wood,boxGeo(106,.3,.24),97,-.28,z);
  for(const [x,z] of [[52,-3.8],[53.2,-3.9],[70,3.7],[71.2,3.9],[72.3,3.8],[84,-3.9],[128,3.8],[129,3.9],[140,-3.8],[62,-3.7]])crateBox(x,0,z,1);for(const [x,z] of [[56,3.9],[57,3.9],[92,-4],[93,-4],[134,-4],[66,-4]])barrel(x,0,z,0);
  const RED=mat(0xb5382c);for(const [x0,x1,z0,z1,hh,f,n] of LOTS){if(n==='MONUMENTAL'){frame(x0,x1,z0,z1,hh,f,RED,n);continue}if(night&&rnd()<.55)frame(x0,x1,z0,z1,hh,f,[M.pale,M.shack,M.wood,M.blue,M.ochre,M.pale][Math.floor(rnd()*6)],n,'',lit);else frame(x0,x1,z0,z1,hh,f,[M.pale,M.shack,M.wood,M.blue,M.ochre,M.pale][Math.floor(rnd()*6)],n)}
  // the two rooms of the Committee: Brannan's store at Bush and Sansome, then the upper floor on Battery Street
  frame(-16,-5,40,54,6.4,'e',M.shack,'S. BRANNAN');frame(14.5,25,26.5,41,7,'e',M.pale,'');for(const z of [31,36])rod(M.wood,V(24.6,6.2,z),V(27.6,6.2,z),.13,.13,4);
  // the old adobe custom house. Its porch faces south, over the square
  solid(M.adobe,-110,-96,0,3.4,-42,-24);put(M.tile,gable(15.4,2.4,19.4),-103,3.35,-33);for(const x of [-108.6,-105.8,-103,-100.2,-97.4]){rod(M.mast,V(x,0,-20.4),V(x,3,-20.4),.13,.12,8);cols.push({x0:x-.13,x1:x+.13,y0:0,y1:3,z0:-20.53,z1:-20.27,ship:0,nocam:true})}put(M.wood,boxGeo(14.4,.22,.24),-103,3.05,-20.4);put(M.tile,boxGeo(15,.14,4.4),-103,3.2,-22,.09,0,0);for(const x of [-107.2,-99])put(M.glass,boxGeo(1,1.1,.1),x,1.7,-23.96);put(M.varnish,boxGeo(1.3,2.3,.12),-103,1.15,-23.95);
  // liberty pole
  rod(M.mast,V(POLE.x,0,POLE.z),V(POLE.x,16,POLE.z),.17,.07,10);flag(flagKind,POLE.x+.1,15.5,POLE.z);cols.push({x0:POLE.x-.17,x1:POLE.x+.17,y0:0,y1:16,z0:POLE.z-.17,z1:POLE.z+.17,ship:0,nocam:true});
  // the Monumental engine house with its bell, on the west side of the square (Brenham Place): its front is one of the LOTS
  for(const [a,b] of [[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]])rod(M.band,V(-126+a,4,-3+b),V(-126+a,11,-3+b),.08,.08,5);put(M.roof,new THREE.ConeGeometry(1.5,1.2,4),-126,11.5,-3,0,Math.PI/4,0);put(M.brass,new THREE.CylinderGeometry(.18,.42,.62,14),-126,9.9,-3);frame(-72,-63,-44.5,-36,4,'w',M.shack,'EXPRESS');
  // the jail on the rise north of Dupont Street: brick, a walled yard, one gate
  solid(BRICK,-128,-106,0,4,-117,-104);put(M.iron,boxGeo(22.4,.25,13.4),-117,4.05,-110.5);for(let y=.5;y<3.9;y+=.5)put(MORTAR,boxGeo(22.04,.05,13.04),-117,y,-110.5);for(const x of [-125,-121,-113,-109]){put(M.glass,boxGeo(1.1,1.2,.1),x,2.2,-103.96);for(let k=-2;k<3;k++)put(M.iron,boxGeo(.05,1.2,.06),x+k*.22,2.2,-103.9)}put(M.iron,boxGeo(1.7,2.7,.12),-117,1.35,-103.95);nameBoard('JAIL','',-117,3.35,-103.85,0);
  for(const [x0,x1,z0,z1] of [[-128,-119.2,-91.5,-91],[-114.8,-106,-91.5,-91],[-128,-127.5,-104,-91],[-106.5,-106,-104,-91]])solid(BRICK,x0,x1,0,2.8,z0,z1,{nocam:true});for(const x of [-119.4,-114.6])solid(BRICK,x-.3,x+.3,0,3.4,-91.6,-90.9,{nocam:true});
  // everything that only fills the view
  for(let k=0;k<110;k++){const x=-150-rnd()*130,z=lerp(-200,150,rnd());shack(x,h(x,z),z,Math.PI/2+(rnd()-.5)*.7,undefined,undefined,undefined,!night)}for(let k=0;k<60;k++){const x=lerp(-95,36,rnd()),z=-68-rnd()*70;shack(x,h(x,z),z,(rnd()-.5)*.7,undefined,undefined,undefined,!night)}for(let k=0;k<40;k++){const x=lerp(-130,36,rnd()),z=66+rnd()*70;shack(x,h(x,z),z,Math.PI+(rnd()-.5)*.6,undefined,undefined,undefined,!night)}
  SHIPS.forEach((q,i)=>{if(i!==skip)ship(...q)});masts(46,150,260,-200,-60);masts(40,140,260,90,220);
  if(hulk)vessel(HULK,night,true);
  return{h}}
// lamps on posts that a level can light. at: [x,z] or [x,z,y]
export function lamps(at,power=17){return at.map(([x,z,y=2.7])=>{rod(M.mast,V(x,0,z),V(x,y,z),.05,.05,6);const o=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),lit);o.position.set(x,y+.1,z);scene.add(o);let l=null;if(power){l=new THREE.PointLight(0xffb468,power,17,1.6);l.position.set(x,y,z);scene.add(l)}return{o,l}})}
// one rowboat under the player's hands: A and D pull one oar each, S backs water. Even strokes run straight
export class Row{constructor(x,z,f){this.set(x,z,f)}set(x,z,f){Object.assign(this,{x,z,f,v:0,w:0,l:0,r:0,a:false,d:false,noise:0,bump:0})}
  step(dt,keys,block){const a=!!keys.KeyA,d=!!keys.KeyD;this.noise=Math.max(0,this.noise-dt*.8);let stroke='';if(a&&!this.a&&this.l<=0){this.l=.42;this.v+=1.15;this.w-=.42;stroke='l'}if(d&&!this.d&&this.r<=0){this.r=.42;this.v+=1.15;this.w+=.42;stroke+='r'}if(keys.KeyS)this.v-=2.4*dt;this.a=a;this.d=d;this.l=Math.max(0,this.l-dt);this.r=Math.max(0,this.r-dt);if(stroke)this.noise=Math.min(1,this.noise+.3);
    this.v=Math.max(-1.6,Math.min(8,this.v*Math.exp(-.42*dt)));this.w*=Math.exp(-1.9*dt);this.f+=this.w*dt;const nx=this.x-Math.sin(this.f)*this.v*dt,nz=this.z-Math.cos(this.f)*this.v*dt;this.bump=0;if(block(nx,nz)){this.bump=Math.abs(this.v);this.v*=-.35;const t=block(nx,this.z)?(block(this.x,nz)?0:2):1;if(t===1)this.x=nx;if(t===2)this.z=nz}else{this.x=nx;this.z=nz}return stroke}}
flush();
