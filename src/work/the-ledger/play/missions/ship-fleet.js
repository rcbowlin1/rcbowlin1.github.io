/* Era 1, mission M2: The Ship Fleet, summer 1849 */
import {THREE, tint, $, V, clamp, lerp, T, renderer, scene, camera, rnd, mat, M, hash, noise2, fbm, smooth, put, merge, collect, flush, boxGeo, cols, ramps, nets, solid, rod, flag, flags, nameBoard, barrel, crateBox, gable, landMat, surface, grid, SUN, sky, skyMat, atmosphere, makeWater, sun, hemi, person, animate, tomas, mateo, hits, blocked, support, body, moveBody, P, findNet, turn, on, fighter, foes, gap, nearest, canAct, facing, hurtFoe, walkFoe, reel, brawl, spark, foeView, drawFoe, state, falls, clock, wet, frames, quality, tell, near, fail, pass, cam, keys, sound, hush, start, planks, bake} from '../core/engine.js';
atmosphere();
/* ---------- 2. World ---------- */
const halfWidth=lx=>lx<=8?4:4*Math.sqrt(Math.max(0,1-((lx-8)/6.25)**2.1));
/* Hull lines. at(l,y) gives a point on the skin: l runs stern (-11) to stem (14.25). The topsides are
   full at the deck, the waterline is fine at both ends, the stem rakes and the stern tucks up under a counter */
const RISE=[[1,1],[.82,1.018],[.62,1.012],[.42,.985],[.2,.94],[0,.87],[-.4,.62]]; // height as a share of the deck, breadth
function hullAt(l,y,deck,out=0){
  const k=y/deck;let b=RISE[RISE.length-1][1];for(let i=0;i<RISE.length-1;i++)if(k>=RISE[i+1][0]){b=lerp(RISE[i+1][1],RISE[i][1],clamp((k-RISE[i+1][0])/(RISE[i][0]-RISE[i+1][0]),0,1));break}
  const low=clamp(1-k,0,1.5),bow=smooth(5,14.25,l),st=smooth(-5,-11,l),under=clamp((.55-k)/.55,0,1.4);
  const w=halfWidth(l)*b*(1-bow*low*.42)*(1-st*under*.78);
  return[l-bow*low*2.1+st*under*2.2,y,w+out]}
// a band of skin between two heights, both sides, with smooth normals. The full hull is one tall band
function hullGeo(deck,y0=deck,y1=-1.2,out=0,rows=9,close=true,N=34){
  const pos=[],uv=[],idx=[];
  for(const s of [1,-1]){const o=pos.length/3;for(let j=0;j<=rows;j++)for(let i=0;i<=N;i++){const l=lerp(-11,14.25,i/N),p=hullAt(l,lerp(y0,y1,j/rows),deck,out);pos.push(p[0],p[1],s*p[2]);uv.push(p[0]/3,p[1]/1.3)}
    for(let j=0;j<rows;j++)for(let i=0;i<N;i++){const a=o+j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;s>0?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)}}
  if(close){const o=pos.length/3;for(let j=0;j<=rows;j++)for(const s of [-1,1]){const p=hullAt(-11,lerp(y0,y1,j/rows),deck,out);pos.push(p[0],p[1],s*p[2]);uv.push(s*p[2]/3,p[1]/1.3)}
    for(let j=0;j<rows;j++){const a=o+j*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
// deck plan as one smooth sheet from l0 to the stem
function deckGeo(y,l0=-11,inset=0,N=26){const pos=[],uv=[],nor=[],P=i=>{const l=lerp(l0,14.1,i/N);return[l,Math.max(0,halfWidth(l)-inset)]};
  for(let i=0;i<N;i++){const [a,p]=P(i),[b,q]=P(i+1);for(const [x,z] of [[a,p],[b,q],[a,-p],[a,-p],[b,q],[b,-q]]){pos.push(x,y,z);nor.push(0,1,0);uv.push(x/3,z/1.3)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g}

// a set sail: a plane bellied out by the wind
function sailGeo(w,h,belly){const g=new THREE.PlaneGeometry(w,h,10,7),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getX(i)/w*2,v=p.getY(i)/h*2;p.setZ(i,belly*(1-u*u)*(1-v*v*.8));if(v<0)p.setX(i,p.getX(i)*(1-.06*v))}g.rotateY(Math.PI/2);g.computeVertexNormals();return g}

// a yard with its sail furled along the top and tied with gaskets
function furled(x,y,z0,z1,r){const c=(z0+z1)/2;rod(M.mast,V(x,y,c),V(x,y,z0),r,r*.55,8);rod(M.mast,V(x,y,c),V(x,y,z1),r,r*.55,8);
  const n=Math.max(3,Math.round((z1-z0)/1.1)),R=q=>r*(1.5-.75*Math.abs(q*2-1)**2);
  for(let i=0;i<n;i++){const a=(i+.1)/n,b=(i+.95)/n,A=lerp(z0+.35,z1-.35,a),B=lerp(z0+.35,z1-.35,b);rod(M.sail,V(x+.04,y-r*1.6,A),V(x+.04,y-r*1.6,B),R(a),R(b),9);rod(M.rope,V(x+.04,y-r*1.6,A-.03),V(x+.04,y-r*1.6,A+.03),R(a)*1.12,R(a)*1.12,9)}}
// lower mast, topmast and topgallant, with white-painted doublings
function mastStack(x,z,y0,h,r){const a=y0+h*.46,b=y0+h*.76;rod(M.mast,V(x,y0-.2,z),V(x,a+1,z),r,r*.86,12);rod(M.band,V(x,a-.5,z),V(x,a+1.05,z),r*.98,r*.94,12);
  rod(M.mast,V(x+r*1.4,a-.4,z),V(x+r*1.4,b+.7,z),r*.62,r*.5,10);rod(M.band,V(x+r*1.4,b-.3,z),V(x+r*1.4,b+.75,z),r*.6,r*.56,10);rod(M.mast,V(x+r*2.1,b-.3,z),V(x+r*2.1,y0+h,z),r*.36,r*.18,8);
  for(const f of [.45,.9])rod(M.iron,V(x,y0+h*.46*f,z),V(x,y0+h*.46*f+.12,z),r*1.08,r*1.08,12);put(M.brass,new THREE.SphereGeometry(r*.34,8,6),x+r*2.1,y0+h,z)}
// standing rigging down to deadeyes on a channel board outside the hull
function shrouds(x,z,top,deck,dir,n=4){for(const s of [-1,1]){put(M.hull,boxGeo(n*.55+.4,.1,.38),x-dir*(n*.5-.2)*.55,deck+.5,z+s*4.16);
  for(let k=0;k<n;k++){const X=x-dir*k*.55+dir*.2;rod(M.rope,V(X,deck+.95,z+s*4.2),V(x,top,z+s*.12),.03,.024,4);put(M.iron,new THREE.CylinderGeometry(.09,.09,.09,8),X,deck+.98,z+s*4.2,Math.PI/2);put(M.iron,boxGeo(.05,.9,.04),X,deck+.1,z+s*4.14)}}}

const ships=[{name:'the pier',deck:2,cz:14,spawn:V(0,2,8.5)}];
function buildShip(s){
  const {i,cx=0,cz,deck,dir=1,gaps=[],m=M.hull,trim=M.band}=s,X=l=>cx+dir*l,turned=dir>0?0:Math.PI;ships[i]=s;
  const skin=(mm,g)=>put(mm,g,cx,0,cz,0,turned,0);
  skin(m,hullGeo(deck,deck,.35,0,8));skin(M.copper,hullGeo(deck,.42,-1.2,.012,5));skin(M.band,hullGeo(deck,.5,.42,.02,1));
  skin(trim,hullGeo(deck,deck*.92,deck*.64,.02,2));skin(M.varnish,hullGeo(deck,deck+.02,deck*.95,.06,1)); // painted strake and wale
  for(const y of [.3,.52])skin(m,hullGeo(deck,deck*y+.05,deck*y-.02,.035,1));                               // plank lines
  if(trim===M.band)for(let l=-8.6;l<8;l+=2.35)for(const z of [-1,1]){const w=hullAt(l,deck*.78,deck)[2]+.05;put(M.iron,boxGeo(.82,deck*.19,.05),X(l),deck*.78,cz+z*w)} // painted ports
  // decks: a flat sheet to see, stepped boxes to stand on
  skin(M.deck,deckGeo(deck,-11,.1));
  const seg=[[-11,8],[8,9.8],[9.8,11.4],[11.4,12.8],[12.8,13.9]];
  for(const [a,b] of seg){
    const w=halfWidth((a+b)/2),x0=Math.min(X(a),X(b)),x1=Math.max(X(a),X(b)),curved=a>=8;
    cols.push({x0,x1,y0:-3,y1:deck,z0:cz-w,z1:cz+w,ship:i,beam:false,nocam:false});
    for(const side of [1,-1]){
      const cuts=gaps.filter(g=>g.side===side&&g.x1>x0&&g.x0<x1).sort((p,q)=>p.x0-q.x0);let x=x0;
      for(const g of [...cuts,{x0:x1,x1:x1}]){if(g.x0-x>.05){const z=cz+side*(w-.12);
        solid(m,x,g.x0,deck,deck+.82,z-.1,z+.1,{ship:i,nocam:true,hide:curved});solid(M.varnish,x,g.x0,deck+.82,deck+.9,z-.19,z+.19,{ship:i,nocam:true,hide:curved});
        if(!curved){for(let q=x+.4;q<g.x0;q+=1.5)put(M.band,boxGeo(.12,.8,.1),q,deck+.41,z-side*.13);
          solid(M.band,x,g.x0,deck+.5,deck+.56,z-side*.12-.03,z-side*.12+.03,{ghost:true})}}x=g.x1}}}
  // curved bulwarks at the bow
  for(const side of [1,-1])for(let k=0;k<16;k++){const a=lerp(8,14.2,k/16),b=lerp(8,14.2,(k+1)/16),A=halfWidth(a)-.12,B=halfWidth(b)-.12,L=Math.hypot(b-a,B-A)+.04,ry=-Math.atan2(side*(B-A),dir*(b-a));
    const x=X((a+b)/2),z=cz+side*(A+B)/2;put(m,boxGeo(L,.82,.2),x,deck+.41,z,0,ry,0);put(M.varnish,boxGeo(L,.08,.38),x,deck+.86,z,0,ry,0)}
  solid(m,Math.min(X(-11),X(-10.78)),Math.max(X(-11),X(-10.78)),deck,deck+.9,cz-4,cz+4,{ship:i,nocam:true});solid(M.varnish,Math.min(X(-11.08),X(-10.7)),Math.max(X(-11.08),X(-10.7)),deck+.88,deck+.97,cz-4.1,cz+4.1,{ghost:true});
  // stern: cabin windows, carved rail, name and home port
  for(let k=-2;k<=2;k++){put(M.band,boxGeo(.08,deck*.27,1),X(-11.03),deck*.74,cz+k*1.3);put(M.glass,boxGeo(.1,deck*.2,.36),X(-11.05),deck*.74,cz+k*1.3-.21);put(M.glass,boxGeo(.1,deck*.2,.36),X(-11.05),deck*.74,cz+k*1.3+.21)}
  put(M.brass,boxGeo(.1,.07,7.4),X(-11.05),deck*.92,cz);put(M.brass,boxGeo(.1,.07,7),X(-11.05),deck*.57,cz);
  nameBoard(s.title,s.port,X(-11.12),deck+.46,cz,dir>0?-Math.PI/2:Math.PI/2);
  // bow: bowsprit, jibboom, stays, gilded figurehead, anchors at the catheads
  const j=(l,y,z=0)=>V(X(l),deck+y,cz+z);rod(M.mast,j(12,.55),j(17.4,2.2),.23,.18,10);rod(M.mast,j(16.4,2.15),j(21.5,3.75),.13,.06,8);rod(M.iron,j(17.1,1.95),j(17.1,.4),.05,.04,6);rod(M.rope,j(21.2,3.65),j(17.1,.4),.022,.022,4);rod(M.rope,j(17.1,.4),j(13.2,-.9),.03,.03,4);
  for(const z of [-1,1])rod(M.rope,j(17,2),j(11.6,.8,z*2.6),.022,.022,4);
  put(M.brass,new THREE.SphereGeometry(.17,12,10),X(14.75),deck+.32,cz);put(M.brass,new THREE.CapsuleGeometry(.17,.55,5,10),X(14.45),deck-.15,cz,0,0,-dir*.45);
  for(const z of [-1,1]){rod(M.varnish,j(10.8,.7,z*2.4),j(11.5,.95,z*4),.11,.1,6);rod(M.iron,j(11.5,.8,z*3.95),j(11.5,-1.3,z*3.75),.055,.055,6);rod(M.varnish,j(11,.45,z*3.95),j(12,.45,z*3.95),.075,.075,6);put(M.iron,new THREE.TorusGeometry(.5,.065,6,14,Math.PI),X(11.5),deck-.85,cz+z*3.78,0,0,Math.PI)}
  if(s.flag)flags.push(flag(s.flag,X(-11.6),deck+3.6,cz));rod(M.mast,j(-10.9,.6),j(-11.7,3.9),.05,.035,6);
  // deck furniture
  put(M.varnish,boxGeo(2.5,.24,2.1),X(6.9),deck+.12,cz);for(let q=0;q<7;q++)put(M.iron,boxGeo(.07,.03,1.8),X(6+q*.3),deck+.25,cz);for(let q=0;q<5;q++)put(M.iron,boxGeo(1.95,.03,.07),X(6.9),deck+.25,cz-.8+q*.4);
  rod(M.varnish,j(10.4,.55,-1.4),j(10.4,.55,1.4),.24,.24,10);for(const z of [-1.5,1.5])put(M.hull2,boxGeo(.4,.95,.22),X(10.4),deck+.47,cz+z);    // windlass
  put(M.varnish,new THREE.TorusGeometry(.52,.045,8,20),X(-9.9),deck+.95,cz,0,Math.PI/2,0);for(let k=0;k<4;k++)put(M.varnish,boxGeo(.05,1.35,.05),X(-9.9),deck+.95,cz,k*Math.PI/4);put(M.varnish,boxGeo(.3,.95,.3),X(-10.2),deck+.47,cz); // wheel
  put(M.varnish,boxGeo(.45,.95,.45),X(-9),deck+.47,cz);put(M.brass,new THREE.SphereGeometry(.2,12,8,0,7,0,1.6),X(-9),deck+.95,cz);           // binnacle
  for(const [l,z] of [[-9.4,2.6],[4.6,-3],[-5.2,-3.1],[2.2,3.2]]){put(M.ratline,new THREE.TorusGeometry(.28,.07,8,18),X(l),deck+.07,cz+z,Math.PI/2);put(M.ratline,new THREE.TorusGeometry(.2,.065,8,16),X(l),deck+.17,cz+z,Math.PI/2)}
  // fore and mizzen masts
  for(const l of s.bare||[]){const x=X(l),h=14;mastStack(x,cz,deck,h,.23);cols.push({x0:x-.22,x1:x+.22,y0:deck,y1:deck+h,z0:cz-.22,z1:cz+.22,ship:i,nocam:true});
    furled(x+.42,deck+7,cz-4.6,cz+4.6,.17);furled(x+.42,deck+10.4,cz-3.3,cz+3.3,.13);for(const z of [-1,1]){rod(M.rope,V(x+.42,deck+7,cz+z*4.4),V(x+.2,deck+10,cz),.018,.018,3);rod(M.rope,V(x+.42,deck+10.4,cz+z*3.1),V(x+.3,deck+13.2,cz),.016,.016,3)}
    shrouds(x,cz,deck+6.2,deck,dir)}
  const f=X(Math.max(...(s.bare||[0])));if(dir*(f-cx)>5)for(const [a,b] of [[7,13],[10.6,17],[13.4,21]])rod(M.rope,V(f+.2,deck+a,cz),j(b,b>14?b>20?3.6:2.1:.8),.026,.026,4);
  if(s.mast)buildMast(s)}

// Main mast: lookout platform ("top"), a yard to walk, and a climbable net
function buildMast(s){
  const {i,cz,deck}=s,{x,plat:P,yard,net}=s.mast,h=P+6.5;
  rod(M.mast,V(x,deck-.2,cz),V(x,P+1.4,cz),.29,.25,14);rod(M.band,V(x,P-1.2,cz),V(x,P-.2,cz),.3,.29,14);for(const q of [.3,.55,.8])rod(M.iron,V(x,lerp(deck,P,q),cz),V(x,lerp(deck,P,q)+.13,cz),.305,.305,14);rod(M.mast,V(x-.36,P-.1,cz),V(x-.36,h,cz),.17,.08,10);rod(M.band,V(x-.36,P,cz),V(x-.36,P+1.4,cz),.18,.18,10);cols.push({x0:x-.25,x1:x+.25,y0:deck,y1:h,z0:cz-.25,z1:cz+.25,ship:i,nocam:true});
  solid(M.pale,x-1.4,x+1.4,P-.18,P,cz-1.4,cz+1.4,{ship:i,nocam:true});
  const yx=x+.85,[z0,z1]=yard;
  rod(M.mast,V(yx,P-.2,cz),V(yx,P-.2,cz+z0),.2,.17,12);rod(M.mast,V(yx,P-.2,cz),V(yx,P-.2,cz+z1),.2,.17,12);for(const z of [z0,z1])rod(M.band,V(yx,P-.2,cz+z*.93),V(yx,P-.2,cz+z),.19,.18,12);
  cols.push({x0:yx-.2,x1:yx+.2,y0:P-.4,y1:P,z0:cz+z0,z1:cz+z1,ship:i,beam:true,nocam:true});
  for(let z=z0+.8;z<z1-.8;z+=1.2)if(Math.abs(z)>1.2){const e=Math.min(z+1.12,z1-.3);rod(M.sail,V(yx,P-.58,cz+z),V(yx,P-.58,cz+e),.23,.26,10);rod(M.rope,V(yx,P-.58,cz+z-.04),V(yx,P-.58,cz+z+.04),.27,.27,10)}
  for(const z of [z0,z1])rod(M.rope,V(yx,P,cz+z*.96),V(x,P+4.6,cz),.02,.02,3);
  rod(M.mast,V(x,P+6.1,cz-3),V(x,P+6.1,cz+3),.1);put(M.canvas,sailGeo(5.2,3,.75),x+.12,P+4.5,cz);
  rod(M.rope,V(x,h-.6,cz),V((s.cx||0)+(s.dir||1)*13.6,deck+1,cz),.025,.025,3);
  for(const z of [-3.9,3.9])for(const o of [-2.4,-1.7])if(net!=='z'||z<0)rod(M.rope,V(x+o,deck+.9,cz+z),V(x-.2,P+3,cz),.022,.022,3);
  for(const q of [-1.3,-.65,0,.65,1.3])put(M.varnish,boxGeo(2.8,.12,.12),x,P-.26,cz+q);for(const z of [-1,1])for(const o of [-1,1])rod(M.iron,V(x+o*1.2,P-.2,cz+z*1.25),V(x,P-1.9,cz),.035,.035,5);
  // the net: a = centre of the foot, b = centre of the head, n = side the climber hangs on
  const n=net==='z'
    ?{a:V(x,deck+.9,cz+3.9),b:V(x,P,cz+1.45),side:V(1,0,0),foot:V(x,deck,cz+3.3),exit:V(x+.2,P,cz+.8)}
    :{a:V(x+4,deck,cz),b:V(x+1.45,P,cz),side:V(0,0,1),foot:V(x+4.35,deck,cz),exit:V(x+.95,P,cz)};
  const up=n.b.clone().sub(n.a).normalize();n.n=net==='z'?V(0,-up.z,up.y):V(up.y,-up.x,0);n.w0=net==='z'?3.6:2.6;n.w1=1.7;n.ship=i;nets.push(n);s.net=n;
  const at=(t,u)=>n.a.clone().lerp(n.b,t).addScaledVector(n.side,u*lerp(n.w0,n.w1,t)/2);
  for(let k=-2;k<=2;k++)rod(M.rope,at(0,k/2),at(1,k/2),.035,.035,4);
  const L=n.a.distanceTo(n.b);for(let d=.35;d<L;d+=.42)rod(M.ratline,at(d/L,-1),at(d/L,1),.026,.026,3);
  for(const u of [-1,1])for(const t of [.13,.2]){const p=at(t,u);put(M.cloth,boxGeo(.13,.5,.1),p.x,p.y,p.z,.2*u,0,.15)} // Mateo's white cloth
}
const house=(x0,x1,z0,z1,y,i)=>{solid(M.band,x0,x1,y,y+1.9,z0,z1,{ship:i});solid(M.varnish,x0-.18,x1+.18,y+1.9,y+2.02,z0-.18,z1+.18,{ship:i});const cx=(x0+x1)/2,cz=(z0+z1)/2;solid(M.varnish,x0-.03,x1+.03,y,y+.2,z0-.03,z1+.03,{ghost:true});
  for(const s of [-1,1]){const z=s>0?z1:z0;put(M.varnish,boxGeo(.85,1.6,.07),x0+.75,y+.85,z);put(M.brass,new THREE.SphereGeometry(.045,8,6),x0+1.05,y+.85,z+s*.06);for(let q=x0+1.75;q<x1-.3;q+=.8){put(M.varnish,boxGeo(.56,.56,.06),q,y+1.15,z);put(M.glass,boxGeo(.42,.42,.08),q,y+1.15,z)}}
  // the ship's boat, keel up on the roof
  const g=new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2).toNonIndexed();g.scale((x1-x0)*.44,.55,.62);put(M.greenHull,g,cx,y+2.02,cz);rod(M.varnish,V(x0+.2,y+2.56,cz),V(x1-.2,y+2.56,cz),.035,.035,5)};
// sloping plank between two heights along Z
function ramp(x,w,z0,y0,z1,y1,ship){ // z0 > z1
  ramps.push({x0:x-w/2,x1:x+w/2,z0:z1,z1:z0,ya:y1,yb:y0,ship});
  put(M.pale,boxGeo(w,.1,Math.hypot(z0-z1,y1-y0)),x,(y0+y1)/2-.05,(z0+z1)/2,Math.atan2(y1-y0,z0-z1),0,0)}

buildShip({i:1,name:'the Concordia',title:'CONCORDIA',port:'BOSTON',cz:-6,deck:2.6,dir:-1,flag:'us',bare:[-6,6],spawn:V(-2,2.6,-6),gaps:[{side:1,x0:-1.2,x1:1.2},{side:-1,x0:-7.8,x1:-6.2}]});
buildShip({i:2,name:'the Harriet Bell',title:'HARRIET BELL',port:'NEW BEDFORD',cz:-19,deck:3.2,m:M.brownHull,flag:'us',bare:[-3.5,10],spawn:V(-1,3.2,-18),gaps:[{side:1,x0:-7.8,x1:-6.2}],mast:{x:2,plat:10.6,yard:[-7,5]}});
buildShip({i:3,name:'the Aurore',title:'AURORE',port:'LE HAVRE',cz:-35.5,deck:3,dir:-1,m:M.greenHull,flag:'fr',bare:[-8,9],spawn:V(-2,3,-35),gaps:[{side:-1,x0:-7.4,x1:-4.6}],mast:{x:2,plat:10.2,yard:[-1.7,7]}});
buildShip({i:4,name:'the Brigham',title:'BRIGHAM',port:'NEW YORK',cz:-48,deck:2.2,trim:M.ochre2,flag:'us',bare:[8],spawn:V(2,2.2,-47),gaps:[{side:1,x0:-8,x1:-4}],mast:{x:-4,plat:9.6,yard:[-9.2,3.5]}});
buildShip({i:5,name:'the Santa Inés',title:'SANTA INÉS',port:'VALPARAÍSO',cz:-64,deck:3,flag:'cl',bare:[9.6],spawn:V(0,3,-62.5),gaps:[{side:-1,x0:-9.8,x1:-8.2}],mast:{x:-3.15,plat:11.4,yard:[-5,1.7],net:'z'}});
ramp(0,2,2.4,2,-2.3,2.6,1);ramp(-7,.95,-9.6,2.6,-15.4,3.2,1);
solid(M.pale,-6.55,-5.55,2.86,3,-40.7,-39.3,{ship:3,nocam:true}); // the broken plank
house(3,6.5,-7.4,-4.6,2.6,1);barrel(-3.4,2.6,-3,1);barrel(-4.2,2.6,-3.1,1);crateBox(4.5,2.6,-2.8,.9,1);crateBox(-9,2.6,-4,1,1);
house(-3,-.6,-20.2,-17.8,3.2,2);barrel(7.4,3.2,-16.2,2);crateBox(-9,3.2,-21.7,1.1,2);crateBox(-7.9,3.2,-21.8,.8,2);
house(-3.6,-.8,-37.2,-34.4,3,3);barrel(-8.6,3,-38.6,3);barrel(-9.4,3,-38.4,3);crateBox(7.8,3,-33,1,3);
house(3,6,-49.4,-46.6,2.2,4);crateBox(-9,2.2,-50.8,1.1,4);barrel(2,2.2,-51,4);
house(.2,3,-65.6,-62.6,3,5);crateBox(7.7,3,-66.9,1,5);barrel(-7,3,-61.2,5);barrel(-6.2,3,-61.1,5);
// hoist where Mateo's boat waits
rod(M.mast,V(-9.9,3,-67.4),V(-9.9,6,-67.4),.12);rod(M.mast,V(-9.9,5.9,-67.4),V(-9,5.9,-69.2),.09);rod(M.rope,V(-9,5.9,-69.2),V(-9,1.2,-69.2),.03,.03,3);

// pier and shore
solid(M.wood,-4,4,1.75,2,2,28,{});for(let z=3;z<27;z+=4)for(const x of [-3.7,3.7])rod(M.hull2,V(x,-2,z),V(x,2.7,z),.2,.18,6);
cols.push({x0:-9,x1:9,y0:0,y1:9,z0:22,z1:23,ship:0,nocam:true});
for(const [x,s] of [[-3,1.2],[-1.6,1.1],[-.4,1.3],[1,1],[2.2,1.2],[3.3,1]])solid(M.pale,x-s/2,x+s/2,2,2+s,22-s/2,22+s/2,{nocam:true});
barrel(-3.2,2,12,0);barrel(-3.3,2,13,0);crateBox(3.1,2,5,1,0);
/* The landscape. North is -Z, so the view past the last ship is Marin, Angel Island and
   Alcatraz as they stand from Yerba Buena Cove. Distances are shortened and heights raised.
   The Golden Gate is swung a little east so it can be seen past Telegraph Hill. */
const bump=(x,z,cx,cz,r,h)=>h*Math.exp(-((x-cx)**2+(z-cz)**2)/(r*r));
function land(x,z){const west=Math.min(-122-x+Math.sin(z*.05)*7,z+175+Math.sin(x*.03)*10),d=Math.max(west,z-28+Math.max(0,x-60)*.25);
  if(d<0)return Math.max(-5,d*.5);const n=fbm(x*.014,z*.014);
  const h=bump(x,z,-225,-62,62,58)+bump(x,z,-390,-40,95,72)+bump(x,z,-330,140,110,85)+bump(x,z,-60,330,150,62)+bump(x,z,210,260,90,30);
  return Math.min(1.9,d*.4)+smooth(4,70,d)*(n*9+h*(.72+n*.5))}
const GOLD=new THREE.Color(0xcdb75a),GREEN=new THREE.Color(0x5b8f45),ROCK=new THREE.Color(0xb8a88c),SAND=new THREE.Color(0xdccba0),FOREST=new THREE.Color(0x2a6a4a);
// colour by a green amount g (0 dry summer grass, 1 trees)
// the San Francisco shore, with Telegraph Hill to the north-west
grid(150,130,(u,v)=>{const x=lerp(-620,420,u),z=lerp(-200,560,v);return[x,land(x,z),z]},([x,y,z])=>{tint.copy(GOLD).lerp(GREEN,smooth(.52,.72,fbm(x*.03+9,z*.03))*.85);tint.lerp(SAND,smooth(20,3,y)*smooth(.35,.6,fbm(x*.045,z*.045+4))*.8);if(y<3)tint.lerp(SAND,.7)});
// a far range on an arc: a0..a1 are degrees east of north, prof gives the crest height
function range(a0,a1,r,depth,prof,green){const k=Math.PI/180;
  grid(200,16,(u,v)=>{const a=lerp(a0,a1,u),rr=r+v*depth,rise=Math.sin(Math.min(1,v*1.2)*Math.PI/2),spur=1-Math.abs(noise2(a*.42+v*1.6,v*3.4+a*.13)*2-1);
    const h=prof(a)*rise*(.8+.24*spur*(1-v*.6)+.12*fbm(a,v*5))*smooth(0,.03,u)*smooth(1,.97,u);return[Math.sin(a*k)*rr,h-2,-Math.cos(a*k)*rr]},
    (p,u,v)=>{const a=lerp(a0,a1,u),spur=1-Math.abs(noise2(a*.42+v*1.6,v*3.4+a*.13)*2-1);tint.copy(GOLD).lerp(FOREST,clamp(green(a,p[1])+(.55-spur)*.9+(fbm(a*3,v*9)-.5)*.7,0,1));if(p[1]<4)tint.lerp(ROCK,.6)})}
const peak=(a,c,w,h)=>h*Math.exp(-(((a-c)/w)**2));
// Marin: headlands at the Gate, the long shoulder and summit of Mount Tamalpais, then Tiburon
range(8,-60,840,760,a=>Math.max(peak(a,-54,5,66),peak(a,-46,6,80))+peak(a,-33,9,112)+peak(a,-22,6.4,168)+peak(a,-25,2.2,16)+peak(a,-9,8,50)+peak(a,3,6,36),(a,y)=>smooth(30,120,y)+.12);
// the San Francisco side of the Gate, and the East Bay hills with Mount Diablo behind them
range(-69,-88,700,260,a=>peak(a,-80,7,58)+16,()=>.35);
range(105,24,980,340,a=>52+18*Math.sin(a*.21)+14*Math.sin(a*.53+1)+peak(a,60,9,26),(a,y)=>.12+smooth(50,95,y)*.35);
range(98,62,1500,300,a=>peak(a,80,8,215)+peak(a,86,5,60)+30,()=>.3);
function island(a,r,rx,rz,h,green,rough=.5){const k=Math.PI/180,cx=Math.sin(a*k)*r,cz=-Math.cos(a*k)*r;
  grid(72,20,(u,v)=>{const t=-u*Math.PI*2,q=1-v,X=Math.cos(t)*q,Z=Math.sin(t)*q,w=.8+.4*fbm(Math.cos(t)*1.6+a,Math.sin(t)*1.6+3),
    // several summits and gullies, not one dome
    m=.5*Math.exp(-((X-.1)**2+Z*Z)*7)+.34*Math.exp(-((X+.45)**2+(Z-.1)**2)*12)+.3*Math.exp(-((X-.55)**2+Z*Z)*14)+.34*(1-q*q),e=1-Math.abs(noise2(X*4+a,Z*4)*2-1);
    return[cx+X*rx*w,h*Math.min(1,(1-q)*7)*m*(1-rough*.4+rough*.7*e)*1.25-1.2,cz+Z*rz*w]},
    (p,u,v)=>{tint.copy(green<0?new THREE.Color(0xe9e2d0):GOLD).lerp(green<0?ROCK:FOREST,clamp(Math.abs(green)+(fbm(u*14,v*6)-.5)*1.3,0,1));if(p[1]<2.5)tint.lerp(ROCK,.7)})}
island(14,640,130,60,84,.5);        // Angel Island
island(-4,470,42,17,15,-.45,.35);  // Alcatraz, bare rock and gulls in 1849
island(58,420,66,40,44,.6);         // Yerba Buena Island
// summer fog in the mouth of the Gate
{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');for(let i=0;i<60;i++){const x=40+rnd()*176,y=74+rnd()*22-Math.abs(x-128)*.06,q=14+rnd()*26,f=g.createRadialGradient(x,y,1,x,y,q);f.addColorStop(0,'rgba(255,255,255,.2)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,256,128)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;for(const [a,r,w,h,y] of [[-65,780,330,60,12],[-60,800,300,46,10],[-69,700,240,40,8],[-54,810,260,34,16]]){const o=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,opacity:.92,fog:false}));o.scale.set(w,h,1);o.position.set(Math.sin(a*Math.PI/180)*r,y,-Math.cos(a*Math.PI/180)*r);scene.add(o)}}
/* The town of summer 1849. Bayard Taylor, landing that August, saw "tents, canvas, plank, mud and adobe houses"
   on the sides of three steep hills. So: mostly canvas, raw plank shacks, a few adobes, thinning out uphill,
   and painted frame stores only along the water */
for(let k=0;k<760;k++){const west=k%5<3,x=west?-126-rnd()*105:(rnd()-.5)*270,z=west?-95+rnd()*230:32+rnd()*95;if(Math.abs(x)<7&&z<60)continue;
  const y=land(x,z);if(y<1.5||y>40||rnd()>Math.exp(-(y-2)/17))continue;
  const t=(west?Math.PI/2:Math.PI)+(rnd()-.5)*.7,q=rnd(),shore=y<3.2,f=(m,g,dx,dy,dz)=>put(m,g,x+Math.cos(t)*dx+Math.sin(t)*dz,y+dy,z-Math.sin(t)*dx+Math.cos(t)*dz,0,t,0);
  if(q<.46){const w=2.4+rnd()*1.4,d=3+rnd()*2;f(M.tent,boxGeo(w*.92,.7,d),0,.1,0);f(k%4?M.tent:M.sail,gable(w,1.7,d+.1),0,.42,0);f(M.glass,boxGeo(.5,1.2,.05),0,.6,d/2+.06)}
  else if(q<.62){const w=3.6+rnd()*1.6,d=4.5+rnd()*2;f(M.shack,boxGeo(w,1.9,d),0,.7,0);f(M.tent,gable(w+.3,1.4,d+.3),0,1.65,0);f(M.glass,boxGeo(.9,1.5,.06),0,.8,d/2)}
  else if(q<.9||!shore){const w=3.2+rnd()*2,d=4+rnd()*2.4,h=2.1+rnd()*.7;f(k%3?M.shack:M.wood,boxGeo(w,h,d),0,h/2-.3,0);f(M.wood,gable(w+.35,1.2,d+.4),0,h-.32,0);f(M.glass,boxGeo(.8,1.6,.06),-w*.2,.7,d/2);f(M.glass,boxGeo(.6,.6,.06),w*.25,1.2,d/2)}
  else if(q<.95){const w=8+rnd()*4;f(M.adobe,boxGeo(w,2.7,5),0,1,0);f(M.tile,gable(5.9,1.4,w+.8).rotateY(Math.PI/2),0,2.34,0);for(const o of [-.3,0,.3])f(M.glass,boxGeo(.8,o?.9:1.9,.06),w*o,o?1.3:.8,2.5)}
  else{const w=5+rnd()*2,h=4;f(M.wood,boxGeo(w-.3,h,7),0,h/2-.3,0);f([M.band,M.pale,M.ochre][k%3],boxGeo(w,h+1.3,.2),0,h/2+.3,3.55);for(const o of [-1,1])f(M.glass,boxGeo(.8,1.1,.06),o*w*.27,3.1,3.68);f(M.glass,boxGeo(1.4,2.1,.06),0,.85,3.68)}}
// low coastal scrub. The hills over the cove carried little timber
for(let k=0;k<900;k++){const x=lerp(-420,300,rnd()),z=lerp(-150,330,rnd()),y=land(x,z);if(y<4||fbm(x*.03+9,z*.03)<.46)continue;const q=.6+rnd()*1.5;put(k%9?M.scrub:M.oak,new THREE.IcosahedronGeometry(q,0).scale(1.3,.7,1.2),x,y+q*.25,z,0,rnd()*3,0)}

// the rest of the fleet, instanced
{const spar=[],cloth=[],dark=[],strake=[];
 const sp=(a,b,r,l=spar,r2=r*.6,n=4)=>{const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r2,r,d.length(),n).toNonIndexed();g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));const c=a.clone().add(b).multiplyScalar(.5);g.translate(c.x,c.y,c.z);l.push(g)};
 for(const [x,h] of [[-6.5,16],[.5,20],[7.5,18]]){sp(V(x,3,0),V(x,h*.55+1,0),.25,spar,.2,6);sp(V(x+.3,h*.5,0),V(x+.3,h,0),.15,spar,.06);
  for(const [f,w] of [[.46,4.7],[.68,3.6],[.86,2.3]]){for(const s of [-1,1]){sp(V(x+.35,h*f+1,0),V(x+.35,h*f+1,s*w),.14,spar,.07);sp(V(x+.35,h*f+.74,0),V(x+.35,h*f+.74,s*w*.9),.2,cloth,.1,5)}}
  for(const s of [-1,1])for(let k=0;k<4;k++)sp(V(x-k*.55,3.8,s*4.1),V(x,h*.52,0),.035,dark,.03,3);sp(V(x,h*.95,0),V(x+6,h*.5,0),.025,dark,.025,3)}
 sp(V(12,3.6,0),V(21,6.6,0),.2);for(const [a,b] of [[17,16],[11,13]])sp(V(7.8,a,0),V(b+4,5.8,0),.025,dark,.025,3);
 const hull=merge([hullGeo(3,3.85,-1.2,0,5,true,14)].map(g=>g.toNonIndexed())),deck=deckGeo(3.05,-11,0,9);spar.push(deck);
 for(const [l,w,h] of [[-7.5,3,1.5],[3.6,3.4,1.7]]){const g=boxGeo(w,h,2.8);g.translate(l,3+h/2,0);strake.push(g)}
 strake.push(hullGeo(3,2.75,1.95,.03,1,true,14).toNonIndexed(),hullGeo(3,3.95,3.82,.05,1,true,14).toNonIndexed());for(let l=-8.6;l<8;l+=2.35)for(const s of [-1,1]){const g=boxGeo(.8,.55,.05);g.translate(l,2.35,s*4.12);dark.push(g)}
 const N=58,white=mat(0xffffff,{map:planks,flatShading:false,side:THREE.DoubleSide}),set=[[hull,white],[merge(spar),M.mast],[merge(cloth),M.sail],[merge(dark),M.iron],[merge(strake),M.band]].map(([g,m])=>{const o=new THREE.InstancedMesh(g,m,N);o.frustumCulled=false;if(m===M.iron)o.layers.set(1);scene.add(o);return o}),m=new THREE.Matrix4();let k=0;
 const paint=[0x2a3036,0x33291f,0x5e3527,0x2a3036,0x2c4a3f,0x7d6245,0x2a3036];
 // thicker toward the town, thinner to the north and east so the hills stay in view
 while(k<N){const x=lerp(-108,190,rnd()**1.25),z=8-rnd()*(x<-30?170:120);if(x>-32&&x<46&&z>-100)continue;if(x>-60&&z<-70&&rnd()<.85)continue;
  m.compose(V(x,-.3*rnd(),z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,(rnd()<.5?0:Math.PI)+(rnd()-.5)*.8,(rnd()-.5)*.05)),V(1,1,1).multiplyScalar(.85+rnd()*.35));set.forEach(o=>o.setMatrixAt(k,m));set[0].setColorAt(k,tint.set(paint[k%7]));k++}}
flush();

const water=makeWater();
function waves(t){water.material.uniforms.time.value=t*.35;
  gulls.forEach((g,i)=>{const a=t*(.12+i%3*.03)+i*2.1,q=14+i*4;g.position.set(Math.cos(a)*q+(i%4)*9-14,15+i%5*2.2+Math.sin(t*.5+i),-34+Math.sin(a)*q*1.5);g.rotation.y=-a;const f=Math.sin(t*(5+i%3)+i)*.45*(Math.sin(t*.4+i)>-.2?1:.15);g.children[0].rotation.z=f;g.children[1].rotation.z=-f})}
const gulls=[];{const w=s=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.16,0,0,.16,s*.55,.05,.02,0,0,.16,s*.55,.05,.16,s*.55,.05,.02,s*.55,.05,-.02,s*.55,.05,.16,s*1.05,0,.2],3));g.computeVertexNormals();return g},m=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});
 for(let i=0;i<13;i++){const g=new THREE.Group();g.add(new THREE.Mesh(w(1),m),new THREE.Mesh(w(-1),m),new THREE.Mesh(new THREE.SphereGeometry(.13,6,5).scale(1,1,2.4),m));scene.add(g);gulls.push(g)}}
const thieves=[person({coat:0x54443a,pants:0x33302e,hat:0x5a4028,skin:0xd2a37f,scarf:0xa52a1c,tash:true}),person({coat:0x6b6a4c,pants:0x3a3024,hat:0x2a2a2c,brim:.32,skin:0xd2a37f,scarf:0xa52a1c,hair:0x7a4a22})];
const lookout=person({coat:0x5d3440,pants:0x2f3238,hat:0x26201c,brim:.3,skin:0xd2a37f,scarf:0xa52a1c,tash:true});scene.add(lookout.g);
scene.add(...thieves.map(t=>t.g));
function skiff(){const g=new THREE.Group(),o=new THREE.Mesh(hullGeo(3),M.varnish);o.scale.set(.16,.22,.17);o.castShadow=true;g.add(o);
  const f=new THREE.Mesh(new THREE.BoxGeometry(3,.05,1.1),M.pale);f.position.y=.42;g.add(f);
  for(const s of [1,-1]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,2.6,5),M.pale);r.position.set(0,.6,s*1.4);r.rotation.x=s*1.25;g.add(r)}scene.add(g);return g}
const boatT=skiff(),boatM=skiff();
const crate=new THREE.Group();{const a=new THREE.Mesh(boxGeo(.62,.46,.46),M.pale),b=new THREE.Mesh(new THREE.BoxGeometry(.65,.1,.49),M.red);a.castShadow=true;crate.add(a,b);scene.add(crate)}
const CRATE=V(5.6,3.23,-65.6),HOIST=V(-9,3,-67);

/* ---------- 5. Thieves: a set route by skiff, then up the side of the last ship ---------- */
const route=[V(31,.05,14),V(26,.05,-10),V(25,.05,-40),V(20,.05,-55),V(8,.05,-58.3)];
const legs=route.slice(1).map((p,i)=>p.distanceTo(route[i])),routeLen=legs.reduce((a,b)=>a+b);
const gang={t:0,rush:1,leave:0,bodies:[body(8,3,-61),body(8.8,3,-61)],aboard:false};
function boatAt(d){let i=0;while(i<legs.length-1&&d>legs[i]){d-=legs[i];i++}return{p:route[i].clone().lerp(route[i+1],Math.min(1,d/legs[i])),dir:route[i+1].clone().sub(route[i])}}
const guard=fighter(body(-1.6,2.2,-46.4),{seen:false});gang.bodies.forEach(b=>fighter(b));
const box={holder:null,p:CRATE.clone()}; // the crate: held by 'P' (Tomás), 'hoist', a thief, or nobody
function hold(h){box.holder=h;P.carry=h==='P'}
function drop(at){hold(null);box.p.set(at.x,3.23,at.z)}
const progress=()=>P.best=Math.max(P.best||0,clamp((8.5-P.p.z)/74,0,1));
// the lookout they left on the Brigham. He never leaves her deck
function stepGuard(dt){const b=guard;if(reel(b,dt))return;const here=P.ship===4&&P.mode==='move'&&P.p.y<ships[4].deck+1.4&&P.p.z>-52.3&&P.p.z<-43.7&&wet<=0;
  if(here){if(!b.seen){b.seen=true;tell('Lookout','You there! Off this ship!')}return brawl(b,dt)}
  b.wind=0;const x=-1.4+Math.sin(clock*.6)*1.6;if(Math.hypot(x-b.p.x,b.p.z+46.4)>.25)walkFoe(b,x,-46.4,1.7,dt);else{walkFoe(b,x,-46.4,0,dt);b.speed=0}}
const EXIT=V(8.2,3,-61.2);
function stepThieves(dt){
  stepGuard(dt);if(state!=='play')return;
  // the skiff paces Tomás: it closes when he is ahead and eases off when he is behind.
  // Once he has the crate the thieves row flat out.
  const lead=progress()-gang.t/T.boatTime;gang.t+=dt*(P.carry||box.holder==='hoist'?gang.rush:lead>0?1+Math.min(1.3,lead*6):Math.max(.75,1+lead*2));if(gang.t<T.boatTime+T.boardTime)return;
  if(!gang.aboard){gang.aboard=true;gang.bodies.forEach((b,i)=>{b.p.set(7.6+i*.9,3,-61);b.v.set(0,0,0);b.ground=true});tell('Mateo','They are aboard! Use your fists!')}
  for(const b of gang.bodies){if(reel(b,dt))continue;
    const onDeck=P.ship===5&&P.p.y<4.6&&P.mode==='move'&&wet<=0,far=gap(b);
    if(box.holder===b){b.wind=0;if(walkFoe(b,EXIT.x,EXIT.z,2.7,dt)<.7){b.speed=0;gang.leave+=dt;if(gang.leave>T.escapeTime)return fail('The thieves lowered the crate into their skiff and rowed away with it.')}continue}
    if(!box.holder&&!(onDeck&&far<2.6)){if(walkFoe(b,box.p.x,box.p.z,T.thiefWalk,dt)<.9){hold(b);gang.leave=0;tell('Thief','Got it! Get it over the side!')}continue}
    if(onDeck)brawl(b,dt,b.p.x>3.4&&P.p.x<1?[3.2,-66.3]:null); // go round the deckhouse, not into it
    else{walkFoe(b,box.p.x,box.p.z,0,dt);b.speed=0}}}
const bars=[lookout,...thieves].map(foeView);
function drawThieves(dt,t){
  drawFoe(bars[0],guard,dt);if(!gang.aboard)for(const i of [1,2])bars[i].bg.visible=bars[i].fg.visible=false;thieves.forEach(m=>m.g.visible=true);
  const d=Math.min(1,gang.t/T.boatTime),k=boatAt(d*routeLen);boatT.position.copy(k.p);boatT.position.y=.05+Math.sin(t*1.3)*.05;boatT.rotation.y=Math.atan2(-k.dir.z,k.dir.x);
  thieves.forEach((m,i)=>{
    if(gang.aboard){drawFoe(bars[i+1],gang.bodies[i],dt,box.holder===gang.bodies[i])}
    else if(d>=1){const c=clamp((gang.t-T.boatTime)/T.boardTime,0,1);m.g.position.set(7.6+i*.9,lerp(.5,3.9,Math.min(1,c*1.25)),lerp(-59.6,-61,clamp(c*4-3,0,1)));m.g.rotation.y=0;animate(m,'climb',3,dt)}
    else{m.g.position.set(i?.75:-.45,.32,0).applyAxisAngle(V(0,1,0),boatT.rotation.y).add(boatT.position);m.g.rotation.y=boatT.rotation.y-Math.PI/2+(i?0:Math.PI);animate(m,'sit',i?0:1.4,dt)}})}

const talk=[['Mateo Ruiz','You are the one who told the harbormaster you do not mind heights.'],
 ['Tomás','I told him I was accustomed to horses. He heard what he needed.'],
 ['Mateo Ruiz','Mateo Ruiz, of Valparaíso. My captain went to dig gold in June and took the crew with him. He forgot the cargo.'],
 ['Tomás','How much of it?'],
 ['Mateo Ruiz','One crate that matters. Quinine, on the Santa Inés, the fifth ship out. She flies the flag of Chile, as I would. That skiff leaving now is two men who also know, and they have left a third on the Brigham.'],
 ['Tomás','The planks do not reach that far.'],
 ['Mateo Ruiz','No, but the rigging does. Climb where I tied the white cloth. I will bring my boat to the far side and you lower the crate to me.'],
 ['Tomás','Then I had better begin.']];
const goals=[()=>'Cross the gangplank to the first ship.',()=>'Take the narrow plank to the second ship.',
 ()=>P.high?'Walk the yardarm, then jump to the next ship’s yard.':'No plank here. Climb the rigging by the white cloth.',
 ()=>P.high?'Climb down to the deck, or trust the drop.':'The plank is broken. Run and jump the gap.',
 ()=>P.high||P.mode==='climb'?P.high?'Run off the end of the yard and catch the far rigging.':'Climb. He cannot follow you up.':guard.out?'Climb the rigging by the white cloth.':'Fight the lookout, or get past him to the rigging.',
 ()=>P.carry||box.holder==='hoist'?gang.aboard&&foes().some(b=>b!==guard)?'Fight them off, then lower the crate at the stern hoist.':'Lower the crate to Mateo at the stern hoist.':box.holder?'He has the crate! Knock it out of his hands.':P.high||P.mode==='climb'?'Get down to the deck and find the crate.':'Take the crate with the red band.'];
const marks=[()=>V(0,3.4,-3),()=>V(-7,4,-13),()=>P.high?V(2.85,11.4,-27.5):V(5.6,5,-19),()=>P.high?V(5.6,5,-35.5):V(-6,3.8,-41),()=>P.high?V(-3.15,9.4,-61):V(-.4,4,-48),()=>P.carry||box.holder==='hoist'?HOIST.clone().setY(4.2):(box.holder?.p||box.p).clone().setY(5.2)];

const mine=()=>P.carry||box.holder==='hoist';let warned=0;
function lowerCrate(dt){P.lowering=(P.carry||box.holder==='hoist')&&!!keys.KeyE&&near(HOIST,1.9)&&P.stun<=0&&P.atk<=0;if(P.lowering)hold('hoist');if(P.lowering&&(P.lower+=dt/T.lowerTime)>=1)pass()}
export default {
  title:'The Ship Fleet',passTitle:'The Santa Inés',spawn:ships[0].spawn,talkFace:.6,talk,waterY:-.7,titleFocus:V(0,3,-8),
  intro:'San Francisco, summer 1849. The crews have left for the gold fields and their ships sit empty in the cove. Cross them and bring back one crate before two thieves reach it.',
  history:{when:'Summer 1849',
    then:['Ships full of gold seekers are pouring into Yerba Buena Cove. The passengers leave for the gold fields, and the crews go with them. The ships stay where they anchored, with nobody aboard.',
      'Some will become warehouses, saloons and lodgings. Many will rot, burn or sink into the mud. By 1851 more than 800 ships will have filled this cove.'],
    today:'This water is now land. The city filled in the cove and built its Financial District on top. The old shore ran near Montgomery Street, and the cove reached to about where the Ferry Building stands. An estimated 40 to 60 ships are still buried under downtown.',
    real:'The abandoned fleet is on record. Tomás, Mateo, the thieves and the crate are invented.'},
  controls:[['W A S D','walk and climb'],['Mouse','look around'],['Shift','run'],['Space','jump, or climb at rigging'],['Left click','punch, three in a row for a heavy hit'],['Right click','hold to block'],['F','shove, even over the rail'],['E','take the crate, hold to lower it'],['C','crouch, and stay on the edge'],['Esc','pause']],
  koText:'Tomás was knocked out. Block with the right mouse button, or hit them while they draw back.',carryFight:'Left click: put the crate down and fight',
  titleCam(t){camera.position.set(17+Math.sin(t*.07)*3,10,16);camera.lookAt(-9,8.5,-30)},talkCam(){camera.position.set(3.1,3.8,10.7);camera.lookAt(-.75,2.95,6.6)},
  foes:()=>[guard,...(gang.aboard?gang.bodies:[])],goal:()=>goals[P.ship](),mark:()=>marks[P.ship](),
  onGround(){ships[P.ship].reached=true;P.high=P.p.y>ships[P.ship].deck+4},
  pips:()=>({label:'Falls left',on:[0,1,2].map(i=>i<falls?'lost':'')}),
  track(){const f=Math.min(1,gang.t/T.boatTime),me=progress(),down=gang.bodies.every(b=>b.out);return{red:f,blue:me,hot:(f>=1||P.carry||f>me+.06)&&!down,
    text:gang.aboard?box.holder&&box.holder.p?'They have the crate!':down?'Both thieves are down':'Thieves on the Santa Inés':P.carry||box.holder?'They are coming aboard':f>=1?'Thieves climbing aboard':f>me+.06?'The thieves are ahead':'The thieves are gaining'}},
  prompt(){if(!box.holder&&near(box.p,1.7))return'E: take the crate';if(mine()&&near(HOIST,1.9))return P.lower>0?`Hold E: lowering ${Math.round(P.lower*100)}%`:'Hold E: lower the crate to Mateo'},
  use(){if(!box.holder&&near(box.p,1.7)){hold('P');sound('land');if(!gang.aboard){gang.rush=Math.max(2,(T.boatTime-gang.t)/2);tell('Tomás','I have it. And they have seen me.')}}},
  dropCarry(){drop(P.p)},onFoeHurt(b){if(box.holder===b)drop(b.p)},onFoeGone(b){if(box.holder===b)drop(CRATE);tell('Mateo','Ha! That one wanted a bath.')},
  overRail(b,dz){const s=ships[b===guard?4:5];return 4-Math.abs(b.p.z-s.cz)<1.7&&Math.sign(b.p.z-s.cz)===Math.sign(dz)&&Math.abs(dz)>.35},
  respawn(n){if(n>=T.maxFalls)return fail('Tomás fell into the cove three times. Mateo pulled him out and the thieves had the morning to themselves.');
    const s=ships.filter(s=>s.reached).sort((a,b)=>Math.abs(a.cz-P.p.z)-Math.abs(b.cz-P.p.z))[0];P.ship=ships.indexOf(s);return s.spawn}, // the nearest deck he has already stood on
  reset(){ships.forEach((s,i)=>s.reached=i===0);warned=0;gang.t=0;gang.aboard=false;gang.leave=0;[guard,...gang.bodies].forEach(b=>{fighter(b);b.v.set(0,0,0)});guard.p.set(-1.6,2.2,-46.4);guard.seen=false;hold(null);box.p.copy(CRATE)},
  step(dt){lowerCrate(dt);if(state==='play')stepThieves(dt);const f=gang.t/T.boatTime;
    if(warned<1&&f>.45){warned=1;tell('Mateo','Their skiff is halfway, amigo. Do not admire the view.')}if(warned<2&&f>.8){warned=2;tell('Mateo','They are nearly at the Santa Inés!')}},
  draw(dt,t,live){waves(t);
    // Mateo talks on the pier, then waits in his boat on the far side
    const rowing=ships[3].reached;boatM.position.set(rowing?-9:-6,.05+Math.sin(t*1.1)*.05,rowing?-69.6:9);
    if(rowing){mateo.g.position.copy(boatM.position).add(V(0,.35,0));mateo.g.rotation.y=Math.PI;animate(mateo,'sit',0,dt)}
    else{mateo.g.position.set(-1.1,2,6.9);mateo.g.rotation.y=Math.atan2(-(P.p.x+1.1),-(P.p.z-6.9));animate(mateo,'ground',0,dt)}
    drawThieves(live||state==='talk'||state==='title'?dt:0,t);
    if(box.holder==='hoist'){crate.position.set(-9,lerp(4.2,.9,P.lower),-69.2);crate.rotation.y=0}else if(box.holder){const h=P.carry?P:box.holder;crate.position.copy(h.p).add(V(0,2.12,0));crate.rotation.y=h.face}else{crate.position.copy(box.p);crate.rotation.y=.3}},
  stats:()=>`Falls: ${falls} of ${T.maxFalls}.`,
  passHtml:()=>`<p>Set down from memory. Summer of 1849.</p><p>I was engaged to unload ships. There was no one aboard them to unload for. I crossed five by plank, by rope and once by an error of judgment, and recovered one crate of quinine.</p><p>${falls?`I entered the water ${falls===1?'once':'twice'}. It is cold in every season.`:'I did not enter the water. Mateo has asked me not to repeat this so often.'}</p><p>Three men wanted the same crate. I did not ask their names, and we did not part on good terms. Mateo Ruiz, sailor, of Valparaíso, brought his boat when he said he would. I note it because it was the only promise kept in the harbor that day.</p>`,
  debug:{guard,box,gang,ships}
};
