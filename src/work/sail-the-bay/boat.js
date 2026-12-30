/* Your 34-foot sloop: the model, the sails and the sailing physics. Speeds in knots, sizes in metres. */
import {THREE,V,DEG,clamp,lerp,smooth,wave,windAt,currentAt,wind,scene,U,K} from './world.js';
const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.45,...o});
const M={hull:mat(0x12304a,{roughness:.22,side:THREE.DoubleSide}),bottom:mat(0xa83a28),deck:mat(0xece8de,{roughness:.8}),teak:mat(0xa87b4c,{roughness:.9}),white:mat(0xf6f5f0,{roughness:.35}),glass:mat(0x18232c,{roughness:.1}),alu:mat(0xc9ced2,{roughness:.35,metalness:.6}),wire:mat(0x8d949a,{metalness:.6}),blue:mat(0x1f4a78,{roughness:.9}),orange:mat(0xe2502c,{roughness:.8}),skin:mat(0xc08a63),dark:mat(0x22282e)};
export const MULT=.514*K*7; // knots to world units a second: distances are 2.5x shorter and the clock runs 7x faster
const LEN=10.4,half=t=>1.72*Math.pow(Math.sin(Math.PI*clamp(t*.62+.30,0,1)),.75)*(t>.55?Math.sqrt(Math.max(0,1-((t-.55)/.45)**2.3)):1),sheer=t=>1.02+.42*t*t-.10*t+.05;
const zAt=t=>LEN*(.5-t);
function hullGeo(y0,y1){const n=36,m=12,p=[],ix=[];for(let i=0;i<=n;i++){const t=i/n,b=half(t),s=sheer(t),d=.62*Math.sin(Math.PI*clamp(t*.9+.08,0,1))+.02;for(let j=0;j<=m;j++){const a=(j/m*2-1),c=Math.abs(a),yy=lerp(-d,s,Math.pow(c,1.9));const x=Math.sign(a)*b*Math.pow(Math.sin(c*Math.PI/2),.62);p.push(x,yy,zAt(t)+(t>.8?-(t-.8)*yy*1.5:0)+(t<.1?-(.1-t)*(yy-1)*-4:0))}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));{const c=p.length/3;p.push(0,.75,p[2]);for(let j=0;j<m;j++)ix.push(c,j,j+1);ix.push(c,m,0)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
function deckGeo(){const n=36,p=[],ix=[];for(let i=0;i<=n;i++){const t=i/n,b=half(t)*.985,y=sheer(t)-.03,z=zAt(t)+(t>.8?-(t-.8)*y*1.5:0)+(t<.1?(.1-t)*(y-1)*4:0);p.push(-b,y,z,0,y+.05,z,b,y,z)}for(let i=0;i<n;i++)for(const k of [0,1]){const a=i*3+k,b=a+3;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
const add=(g,m,geo,x=0,y=0,z=0,shadow=true)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;g.add(o);return o},Bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
function rod(g,m,a,b,r,r2=r){const d=b.clone().sub(a),o=add(g,m,new THREE.CylinderGeometry(r2,r,d.length(),8));o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
function sailMesh(rows,cols,num){const n=(rows+1)*(cols+1),g=new THREE.BufferGeometry(),uv=[],ix=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)uv.push(i/cols,j/rows);for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;ix.push(a,a+1,b,b,a+1,b+1)}g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);
 const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d');x.fillStyle='#f7f6f1';x.fillRect(0,0,512,1024);x.strokeStyle='rgba(120,130,140,.30)';x.lineWidth=2;for(let i=1;i<11;i++){x.beginPath();x.moveTo(0,i*96);x.quadraticCurveTo(256,i*96-34,512,i*96+10);x.stroke()}if(num){x.fillStyle='#c8402a';x.font='700 96px sans-serif';x.textAlign='center';x.fillText('SF',215,520);x.fillText('1849',235,625);x.strokeStyle='rgba(90,100,110,.55)';x.lineWidth=5;for(const y of [250,420,600,790]){x.beginPath();x.moveTo(512,y);x.lineTo(y<300?120:300,y+16);x.stroke()}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.9,emissive:0xffffff,emissiveIntensity:.07}));m.material.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>','diffuseColor*=texture2D(map,gl_FrontFacing?vMapUv:vec2(.86-vMapUv.x,vMapUv.y));')};m.castShadow=true;m.frustumCulled=false;m.userData={rows,cols};return m}
export const model=new THREE.Group(),tilt=new THREE.Group();model.add(tilt);
const wheel=new THREE.Group(),boomG=new THREE.Group(),vane=new THREE.Group(),crew=new THREE.Group();let main,jib;
const MAST=-1.15,MASTH=14.2,BOOM=4.15,TACK=2.35;
export function build(){scene.add(model);const g=tilt;add(g,M.hull,hullGeo());{const b=add(g,M.white,Bx(.02,.02,.02));b.visible=false}add(g,M.deck,deckGeo());
 // boot stripe and rail
 for(const s of [-1,1]){const pts=[],r=[];for(let i=0;i<=30;i++){const t=i/30,y=sheer(t),f=q=>zAt(t)+(t>.8?-(t-.8)*q*1.5:0)+(t<.1?(.1-t)*(q-1)*4:0);pts.push(V(s*half(t),y+.02,f(y)));r.push(V(s*(half(t)-.05),y+.62,f(y)))}add(g,M.teak,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.035,5));for(const h of [0,-.3])add(g,M.wire,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(r.slice(1,28).map(p=>V(p.x,p.y+h,p.z))),50,.009,4),0,0,0,false);for(let i=2;i<28;i+=4)rod(g,M.alu,V(r[i].x,r[i].y-.6,r[i].z),r[i],.014)}
 add(g,M.dark,Bx(.16,1.5,1.5),0,-1.1,.2);
 // cabin trunk with windows, cockpit
 {const s=new THREE.Shape();s.moveTo(-.95,0);s.lineTo(-.82,.42);s.quadraticCurveTo(0,.58,.82,.42);s.lineTo(.95,0);const e=new THREE.ExtrudeGeometry(s,{depth:3.6,bevelEnabled:true,bevelSize:.06,bevelThickness:.12,bevelSegments:3,curveSegments:10});const p=e.attributes.position;for(let i=0;i<p.count;i++){const k=1-.42*clamp((3.6-p.getZ(i))/3.6,0,1)**1.6;p.setX(i,p.getX(i)*k);p.setY(i,p.getY(i)*lerp(.62,1,clamp(p.getZ(i)/2,0,1)))}e.computeVertexNormals();add(g,M.white,e,0,1.05,-2.35);for(const q of [-1,1]){const w=add(g,M.glass,Bx(.03,.17,1.5),q*.93,1.27,.05);w.rotation.z=q*.30;w.rotation.y=q*.06}}
 add(g,M.teak,Bx(1.7,.03,2.5),0,1.075,2.75);add(g,M.dark,Bx(1.0,.02,2.2),0,1.095,2.75);for(const s of [-1,1]){add(g,M.white,Bx(.26,.30,2.6),s*.98,1.17,2.7);add(g,M.teak,Bx(.36,.03,2.5),s*.98,1.34,2.7);add(g,M.alu,new THREE.CylinderGeometry(.09,.11,.16,14),s*1.02,1.43,2.0)}
 {const d=add(g,M.blue,new THREE.CylinderGeometry(1.0,1.0,1.75,16,1,true,0,Math.PI),0,1.32,1.45);M.blue.side=THREE.DoubleSide;d.rotation.z=Math.PI/2;d.rotation.y=0;d.scale.set(.75,1,.9);d.rotation.x=-.2}
 add(g,M.white,Bx(.2,.75,.2),0,1.45,3.35);wheel.position.set(0,1.78,3.5);add(wheel,M.alu,new THREE.TorusGeometry(.42,.022,8,32));for(let i=0;i<3;i++){const o=add(wheel,M.alu,Bx(.82,.02,.02));o.rotation.z=i*1.047}g.add(wheel);
 // skipper
 {const c=crew;add(c,M.orange,new THREE.CapsuleGeometry(.19,.38,6,14),0,.95,0);add(c,M.skin,new THREE.SphereGeometry(.125,16,12),0,1.42,0);const h=add(c,M.white,new THREE.SphereGeometry(.135,16,8,0,6.3,0,1.5),0,1.45,0);add(c,M.white,Bx(.17,.02,.14),0,1.46,-.15);for(const s of [-1,1]){rod(c,M.dark,V(s*.09,.06,0),V(s*.1,.72,0),.075,.09);rod(c,M.orange,V(s*.2,1.16,0),V(s*.27,.98,-.24),.055);rod(c,M.orange,V(s*.27,.98,-.24),V(s*.17,1.0,-.46),.045)}c.position.set(0,1.1,4.05);g.add(c)}
 // rig
 rod(g,M.alu,V(0,1.35,MAST),V(0,MASTH,MAST),.085,.055);for(const y of [5.6,9.8])rod(g,M.alu,V(-.95,y,MAST+.1),V(.95,y,MAST+.1),.025);
 const top=V(0,MASTH-.1,MAST);rod(g,M.wire,top,V(0,1.35,5.05),.011);rod(g,M.wire,V(0,13.2,MAST),V(0,1.45,-5.45),.013);for(const s of [-1,1]){rod(g,M.wire,top,V(s*.95,9.8,MAST+.1),.009);rod(g,M.wire,V(s*.95,9.8,MAST+.1),V(s*.95,5.6,MAST+.1),.009);rod(g,M.wire,V(s*.95,5.6,MAST+.1),V(s*1.55,1.2,MAST+.15),.011)}
 boomG.position.set(0,TACK,MAST);rod(boomG,M.alu,V(0,0,.05),V(0,.04,BOOM+.15),.06,.05);g.add(boomG);
 vane.position.set(0,MASTH+.18,MAST);const v=add(vane,M.dark,new THREE.ConeGeometry(.05,.5,6),0,0,-.25);v.rotation.x=-Math.PI/2;add(vane,M.orange,Bx(.012,.13,.22),0,0,.2);g.add(vane);
 main=sailMesh(18,10,true);jib=sailMesh(18,8,false);g.add(main,jib);wakeInit();lightsInit()}
let nav;function lightsInit(){nav=new THREE.Group();for(const [c,x,y,z] of [[0xff2a1a,-.25,1.75,-5.1],[0x20ff60,.25,1.75,-5.1],[0xffffff,0,1.75,5.1],[0xffffff,0,MASTH+.4,MAST]]){const m=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);nav.add(m)}tilt.add(nav)}

/* ---------- state ---------- */
export const B={x:0,z:0,h:0,v:0,rud:0,sheet:30,auto:true,reef:false,boom:0,heel:0,pitch:0,luff:0,awa:0,aws:0,twa:0,tws:0,twd:0,cur:{x:0,z:0},lee:0,helm:0,side:1,cog:0,sog:0,gybe:0};
export const wrap=a=>{a=(a+Math.PI)%(Math.PI*2);return a<0?a+Math.PI:a-Math.PI};
const cl=a=>a<4?0:a<22?1.5*Math.sin((a-4)/18*Math.PI/2):a<50?lerp(1.5,.85,(a-22)/28):lerp(.85,0,clamp((a-50)/45,0,1)),cd=a=>.10+.15*cl(a)**2+1.25*Math.sin(a*DEG)**2;
export const bestSheet=()=>clamp(Math.abs(B.awa)/DEG-21,5,85);
/* what the sail is doing, in one word, for the display and the lesson */
export function trimWord(){const e=B.sheet-bestSheet();if(Math.abs(B.twa)<38*DEG)return'Too close to the wind';return e>9?'Pull the sail in':e<-11?'Let the sail out':'Well trimmed'}
export function step(dt,inp,t){const w=windAt(B.x,B.z,t);B.tws=w.kn;B.twd=w.from;B.twa=wrap(w.from-B.h);
 // apparent wind: true wind plus the wind you make by moving. In boat axes, f = from ahead, s = from starboard
 const f=w.kn*Math.cos(B.twa)+B.v,s=w.kn*Math.sin(B.twa);B.aws=Math.hypot(f,s);B.awa=Math.atan2(s,f);
 if(inp.sheet)B.sheet=clamp(B.sheet+inp.sheet*34*dt,5,85);else if(B.auto)B.sheet+=clamp(bestSheet()-B.sheet,-40*dt,40*dt);
 const a=Math.abs(B.awa)/DEG,ws=Math.sign(B.awa)||1;if(ws!==B.side&&Math.abs(B.awa)>8*DEG){B.side=ws;if(a>110&&B.aws>7){B.gybe=1;inp.onGybe?.()}}
 const want=-ws*Math.min(B.sheet,a);B.boom+=clamp((want-B.boom)*5*dt,-170*dt,170*dt);const aoa=Math.max(0,a-Math.abs(B.boom));B.luff=lerp(B.luff,smooth(9,2,aoa)||smooth(26,17,a),1-Math.exp(-5*dt));
 const area=B.reef?.62:1,q=B.aws*B.aws*area,L=cl(aoa)*q,D=cd(aoa)*q,sa=Math.sin(a*DEG),ca=Math.cos(a*DEG);let drive=(L*sa-D*ca)*.34;const side=L*Math.abs(ca)+D*sa;
 const over=Math.max(0,Math.abs(B.heel)-27);drive*=1-Math.min(.55,over*.035);
 const drag=B.v*Math.abs(B.v)*(1+(Math.abs(B.v)/7.2)**6)+.35*B.v+Math.abs(B.rud)*Math.abs(B.v)*1.6;B.v=clamp(B.v+(drive-drag)*.018*dt,-.3,13);
 const x=side*.031*(1-smooth(110,175,a)*.75),heel=46*Math.tanh(x/46);B.heel=lerp(B.heel,-ws*heel,1-Math.exp(-1.5*dt)); // + = leaning to starboard
 B.rud=lerp(B.rud,inp.rud,1-Math.exp(-7*dt));B.helm=ws*over*.0075;const want2=B.rud*(.13+.040*clamp(Math.abs(B.v),0,8))+B.helm;B.turn=lerp(B.turn||0,want2,1-Math.exp(-4*dt));B.h=wrap(B.h+B.turn*dt);
 B.lee=-ws*Math.min(.9,side*.0009);const sh=Math.sin(B.h),ch=Math.cos(B.h);B.cur=currentAt(B.x,B.z);
 const vx=B.v*sh+B.lee*ch+B.cur.x,vz=-B.v*ch+B.lee*sh+B.cur.z;B.sog=Math.hypot(vx,vz);B.cog=Math.atan2(vx,-vz);B.gybe=Math.max(0,B.gybe-dt);return[vx*MULT*dt,vz*MULT*dt]}

/* ---------- drawing ---------- */
function shape(m,luff0,luff1,foot,head,belly,flut,t){const {rows,cols}=m.userData,p=m.geometry.attributes.position,a=V(),b=V();for(let j=0;j<=rows;j++){const v=j/rows;a.copy(luff0).lerp(luff1,v);foot(v,b);const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1e-3,nx=dz/l,nz=-dx/l;for(let i=0;i<=cols;i++){const u=i/cols,c=Math.sin(Math.PI*Math.pow(u,.72))*belly*l*(1-.25*v),f=flut*Math.sin(u*9-t*17+v*5)*.16*u*(.4+l*.2);p.setXYZ(j*(cols+1)+i,a.x+dx*u+nx*(c+f),a.y+(b.y-a.y)*u,a.z+dz*u+nz*(c+f))}}p.needsUpdate=true;m.geometry.computeVertexNormals()}
export function draw(dt,t){const y=(wave(B.x,B.z,t)*2+wave(B.x+Math.sin(B.h)*4,B.z-Math.cos(B.h)*4,t)+wave(B.x-Math.sin(B.h)*4,B.z+Math.cos(B.h)*4,t))/4;
 const bow=wave(B.x+Math.sin(B.h)*4.5,B.z-Math.cos(B.h)*4.5,t),st=wave(B.x-Math.sin(B.h)*4.5,B.z+Math.cos(B.h)*4.5,t),p1=wave(B.x+Math.cos(B.h)*1.6,B.z+Math.sin(B.h)*1.6,t),p2=wave(B.x-Math.cos(B.h)*1.6,B.z-Math.sin(B.h)*1.6,t);
 B.pitch=lerp(B.pitch,Math.atan2(bow-st,9)*.85+B.v*.0022,1-Math.exp(-5*dt));model.position.set(B.x,lerp(model.position.y,y-.15,1-Math.exp(-9*dt)),B.z);model.rotation.y=-B.h;tilt.rotation.set(B.pitch,0,-B.heel*DEG+Math.atan2(p1-p2,3.2)*.5);U.boat.value.copy(model.position);
 const bm=B.boom*DEG,sd=Math.sign(B.boom)||1;boomG.rotation.y=bm;wheel.rotation.z=-B.rud*2.2;vane.rotation.y=-B.awa;crew.rotation.y=-B.rud*.15;crew.position.x=-sd*.18*Math.min(1,Math.abs(B.heel)/15);crew.rotation.z=B.heel*DEG*.8;
 const top=B.reef?.72:1,full=lerp(.115,.02,B.luff);
 // boom swings to the leeward side; the leech twists off toward the top
 shape(main,V(0,TACK+.12,MAST+.08),V(0,lerp(TACK,MASTH-.25,top),MAST+.06),(v,o)=>{const l=lerp(BOOM,.28,Math.pow(v,1.12))*(1+.10*Math.sin(v*Math.PI)),a=bm+sd*v*.16*(1-B.luff);o.set(Math.sin(a)*l,lerp(TACK+.12,lerp(TACK,MASTH-.25,top),v)-.05,MAST+.08+Math.cos(a)*l)},0,full*sd,B.luff,t);
 const ja=clamp(Math.abs(B.boom),10,62)*DEG,jt=B.reef?.80:.97,J0=V(0,1.75,-5.38),J1=V(0,1.45,-5.45).lerp(V(0,13.2,MAST),jt);shape(jib,J0,J1,(v,o)=>{const l=lerp(4.35,.05,v)*(B.reef?.85:1),a=sd*(ja*.72+v*.14);o.set(Math.sin(a)*l,lerp(2.0,J1.y,v)-.02,lerp(J0.z,J1.z,v)+Math.cos(a)*l)},0,lerp(.13,.02,B.luff)*sd,B.luff,t+1);
 nav.visible=U.night.value>.2;const em=lerp(.13,.012,smooth(.3,1,U.night.value));main.material.emissiveIntensity=jib.material.emissiveIntensity=em;main.material.emissive.copy(U.sunCol.value);jib.material.emissive.copy(U.sunCol.value);wakeDraw(dt,t)}

/* ---------- wake ---------- */
const WN=90,trail=[];let wk,wt=0;
function wakeInit(){const g=new THREE.BufferGeometry(),n=WN*4;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('al',new THREE.BufferAttribute(new Float32Array(n),1));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));const ix=[];for(let i=0;i<WN-1;i++)for(let k=0;k<3;k++){const a=i*4+k,b=a+4;ix.push(a,b,a+1,a+1,b,b+1)}g.setIndex(ix);
 wk=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:U,vertexShader:'attribute float al;varying float a;varying vec2 q;varying vec3 w;void main(){a=al;q=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:`varying float a;varying vec2 q;varying vec3 w;uniform float time,night;uniform vec3 hor,sunCol;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){float e=abs(q.x*2.-1.),k=n(w.xz*1.7)*.5+n(w.xz*4.3+time*.3)*.35+n(w.xz*.6)*.15;float o=mix(smoothstep(.42,.75,k)*.55,1.2*smoothstep(.3,.62,k),smoothstep(.55,.92,e))*(1.-smoothstep(.94,1.,e));gl_FragColor=vec4((hor*.5+sunCol*.6)*mix(1.,.45,night),clamp(o*a,0.,.9));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));wk.frustumCulled=false;wk.renderOrder=1;scene.add(wk)}
export function clearWake(){trail.length=0}
function wakeDraw(dt,t){wt+=Math.max(0,B.v)*MULT*dt;if(!trail.length||wt>1.5){wt=0;trail.unshift({x:B.x,z:B.z,h:B.h,v:Math.max(0,B.v),a:0});trail.length=Math.min(trail.length,WN-1)}for(const q of trail)q.a+=dt;
 const g=wk.geometry,p=g.attributes.position,al=g.attributes.al,uv=g.attributes.uv,l=[{x:B.x,z:B.z,h:B.h,v:Math.max(0,B.v),a:0},...trail];for(let i=0;i<WN;i++){const q=l[Math.min(i,l.length-1)],w=.7+q.a*(.35+q.v*.10)+(i?.0:0),bx=q.x+Math.sin(q.h)*(4.2-Math.min(4.2,q.a*3)),bz=q.z-Math.cos(q.h)*(4.2-Math.min(4.2,q.a*3)),f=clamp(q.v/6.5,0,1.2)*Math.exp(-q.a*.20)*(i<l.length-1&&i<WN-2?1:0)*Math.min(1,.35+q.a*1.5);for(let k=0;k<4;k++){const o=(k/3*2-1),j=i*4+k,X=bx+Math.cos(q.h)*o*w,Z=bz+Math.sin(q.h)*o*w;p.setXYZ(j,X,wave(X,Z,t)+.07,Z);al.setX(j,f);uv.setXY(j,k/3,i)}}p.needsUpdate=al.needsUpdate=uv.needsUpdate=true}
