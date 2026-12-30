/* Bridges and landmarks, in real metres, then scaled by K. Positions are real coordinates. */
import {Mesher,lin} from './city.js';
import {THREE,V,K,geo,scene,ground,nightHooks,clamp,lerp} from './world.js';
export const solids=[]; // circles a boat cannot cross: {x,z,r}
const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...o});
const M={orange:mat(0xc0402a),steel:mat(0x9aa3a8),white:mat(0xe8e8e4),conc:mat(0xb9b2a4),road:mat(0x4a4a4c),glass:mat(0xa9bccb,{roughness:.25,metalness:.35}),red:mat(0xb8402f),cream:mat(0xe9dfc8),dark:mat(0x3a3f45),terra:mat(0xb77a55),crane:mat(0xe6e9ea),quartz:mat(0xeeece4),port:mat(0xe4ddca),sand:mat(0xe0b58c),dome:mat(0xc97f52)};
let bins=new Map(),lines=new Map();
const at=(lon,lat)=>{const [x,z]=geo(lon,lat);return V(x/K,0,z/K)};
function put(m,g){if(g.index)g=g.toNonIndexed();if(!bins.has(m))bins.set(m,[]);bins.get(m).push(g)}
const Y=V(0,1,0),X=V(1,0,0);
/* a box beam from a to b, w across, h high (local up kept vertical) */
function beam(m,a,b,w,h){const d=b.clone().sub(a),l=d.length();const g=new THREE.BoxGeometry(w,h,l);const q=new THREE.Quaternion();const z=d.normalize(),x=Math.abs(z.y)>.99?X.clone():Y.clone().cross(z).normalize(),y=z.clone().cross(x);g.applyMatrix4(new THREE.Matrix4().makeBasis(x,y,z).setPosition(a.clone().add(b).multiplyScalar(.5)));put(m,g)}
function box(m,p,w,h,d,ry=0){const g=new THREE.BoxGeometry(w,h,d);g.rotateY(ry);g.translate(p.x,p.y+h/2,p.z);put(m,g)}
function cyl(m,p,r0,r1,h,n=20){const g=new THREE.CylinderGeometry(r1,r0,h,n);g.translate(p.x,p.y+h/2,p.z);put(m,g)}
function tube(m,pts,r){put(m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),Math.max(8,pts.length*2),r,6))}
function line(c,a,b){if(!lines.has(c))lines.set(c,[]);lines.get(c).push(a.x*K,a.y*K,a.z*K,b.x*K,b.y*K,b.z*K)}
const solid=(p,r)=>solids.push({x:p.x*K,z:p.z*K,r:r*K+2});
function flush(){for(const [m,l] of bins){const n=l.reduce((s,g)=>s+g.attributes.position.count,0),p=new Float32Array(n*3),q=new Float32Array(n*3);let o=0;for(const g of l){p.set(g.attributes.position.array,o);q.set(g.attributes.normal.array,o);o+=g.attributes.position.count*3}
  for(let i=0;i<p.length;i++)p[i]*=K;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));scene.add(new THREE.Mesh(g,m))}
 for(const [c,l] of lines){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(l,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.6})))}bins.clear();lines.clear()}
const lamps=[];
/* two cables that follow a list of points {p, sagTo?}: sagTo = lowest height of the span that starts there */
function cables(m,pts,off,r,deck,c,step=16){for(const s of [-1,1])for(let i=0;i<pts.length-1;i++){const a=pts[i].p,b=pts[i+1].p,d=b.clone().sub(a);d.y=0;const L=d.length();d.normalize();const side=V(-d.z,0,d.x).multiplyScalar(off*s),n=Math.max(6,Math.round(L/step)),ps=[],low=pts[i].low;
  for(let k=0;k<=n;k++){const t=k/n,p=a.clone().lerp(b,t).add(side);p.y=low!=null?low+(a.y-low)*(2*t-1)**2:lerp(a.y,b.y,t)-Math.sin(t*Math.PI)*L*.03;ps.push(p);const q=p.clone();q.y=deck(p);if(k&&k<n&&p.y-q.y>2)line(c,p,q)}tube(m,ps,r)}}
function street(pts,y,w=11,every=90){for(let i=0;i<pts.length-1;i++){const L=pts[i].distanceTo(pts[i+1]);for(let d=0;d<L;d+=every){const p=pts[i].clone().lerp(pts[i+1],d/L);p.y=(y??p.y)+8;lamps.push(p)}}}

function goldenGate(){const S=at(-122.47785,37.81405),N=at(-122.47935,37.82555),d=N.clone().sub(S).normalize(),w=V(-d.z,0,d.x),p=(s,o=0,y=0)=>S.clone().addScaledVector(d,s).addScaledVector(w,o).setY(y),L=N.distanceTo(S),a=Math.atan2(d.x,d.z),H=227,D=72;
 for(const s of [0,L]){solid(p(s),32);box(M.conc,p(s,0,-20),50,33,28,a);
  for(const o of [-13.7,13.7]){let y=13;for(const [y1,b,t] of [[D+6,10,16],[118,8.6,14],[160,7.4,12],[197,6.4,10.4],[H,5.4,9]]){box(M.orange,p(s,o,y),b,y1-y,t,a);box(M.orange,p(s,o,y),b*.55,y1-y,t+1.2,a);y=y1}}
  for(const [y,h] of [[111,9],[153,8.5],[190,8],[219,8]]){box(M.orange,p(s,0,y),24,h,7.5,a);box(M.orange,p(s,0,y+h*.2),24,h*.6,9,a)}
  for(const [y0,y1] of [[14,40],[40,65]])for(const q of [-1,1])beam(M.orange,p(s,-11*q,y0),p(s,11*q,y1),3,3);box(M.orange,p(s,0,38),22,4,5,a)}
 const ends=[-620,L+560];beam(M.orange,p(ends[0],0,D-2),p(ends[1],0,D-2),26,5);beam(M.road,p(ends[0],0,D+1),p(ends[1],0,D+1),22,1.6);
 for(const o of [-13,13]){beam(M.orange,p(ends[0],o,D-7.5),p(ends[1],o,D-7.5),1.2,1.6);beam(M.orange,p(ends[0],o,D+2.6),p(ends[1],o,D+2.6),.5,1.4);for(let s=-600,i=0;s<L+540;s+=15.2,i++)beam(M.orange,p(s,o,i%2?D-1:D-7.5),p(s+15.2,o,i%2?D-7.5:D-1),.8,.8)}
 cables(M.orange,[{p:p(-343,0,D+4)},{p:p(0,0,H+1),low:D+7},{p:p(L,0,H+1)},{p:p(L+343,0,D+4)}],13.7,.75,()=>D+2,0xc0402a,15.2);
 for(const s of [-345,-430]){box(M.conc,p(s,0,-5),30,D+4,12,a)}
 {const pts=[];for(let i=0;i<=14;i++){const t=i/14;pts.push(p(-430+85*t,0,18+44*(1-(2*t-1)**2)))}for(const o of [-11,11])tube(M.orange,pts.map(q=>q.clone().addScaledVector(w,o)),1.6)}
 for(const s of [-500,-560,-610,L+343,L+400,L+460,L+520])box(M.orange,p(s,0,-4),24,D,3,a);
 street([p(-600,0,D),p(L+540,0,D)],D);lamps.push(p(0,0,H+6),p(L,0,H+6));lamps.at(-1).red=lamps.at(-2).red=1}

function bayBridge(){const A=at(-122.3908,37.7861),W=[[-122.3858,37.7908],[-122.3806,37.7956],[-122.3751,37.8008],[-122.3699,37.8056]].map(q=>at(...q)),E=at(-122.3655,37.8092),mid=W[1].clone().lerp(W[2],.5),d=E.clone().sub(A).normalize(),w=V(-d.z,0,d.x),a=Math.atan2(d.x,d.z),D=62;
 const y=(q,h)=>q.clone().setY(h);beam(M.steel,y(A,D-4),y(E,D-4),20,2);beam(M.steel,y(A,D+5),y(E,D+5),20,2);
 const L=E.distanceTo(A);for(const o of [-10,10])for(let s=0,i=0;s<L-15;s+=15,i++){const p=A.clone().addScaledVector(d,s).addScaledVector(w,o),q=p.clone().addScaledVector(d,15);beam(M.steel,y(p,i%2?D+5:D-4),y(q,i%2?D-4:D+5),.9,.9)}
 for(const t of W){solid(t,26);box(M.conc,y(t,-20),44,30,24,a);for(const o of [-11,11])box(M.steel,y(t.clone().addScaledVector(w,o),10),5,150,8,a);
  for(let h=12;h<150;h+=23){if(h>50&&h<72)continue;for(const q of [-1,1])beam(M.steel,y(t.clone().addScaledVector(w,-10*q),h),y(t.clone().addScaledVector(w,10*q),h+22),2,2)}box(M.steel,y(t,154),24,5,6,a);const l=y(t,166);l.red=1;lamps.push(l)}
 solid(mid,34);box(M.conc,y(mid,-20),30,D+34,60,a);
 const C=[{p:y(A.clone().addScaledVector(d,120),D+4)},{p:y(W[0],160),low:D+10},{p:y(W[1],160)},{p:y(mid,D+12)},{p:y(W[2],160),low:D+10},{p:y(W[3],160)},{p:y(E,D+6)}];cables(M.steel,C,10.5,.7,()=>D+6,0xaab2b6,18);
 box(M.conc,y(A.clone().addScaledVector(d,60),0),26,D-4,14,a);street([A,E],D+5,11,70);
 // the new eastern span: one white tower, then the skyway down to Oakland
 const P=[[-122.3655,37.8092,58],[-122.3634,37.8110,56],[-122.3610,37.8135,55],[-122.3543,37.8173,54],[-122.3501,37.8186,50],[-122.3336,37.8210,20],[-122.3277,37.8217,8],[-122.3180,37.8230,6]].map(q=>at(q[0],q[1]).setY(q[2]));
 for(let i=0;i<P.length-1;i++){const e=P[i+1].clone().sub(P[i]).setY(0).normalize(),s=V(-e.z,0,e.x);for(const o of [-20,20])beam(M.white,P[i].clone().addScaledVector(s,o),P[i+1].clone().addScaledVector(s,o),25,5);const n=Math.floor(P[i].distanceTo(P[i+1])/(i<4?110:80));if(i>=3)for(let k=0;k<n;k++)for(const o of [-20,20]){const q=P[i].clone().lerp(P[i+1],k/n).addScaledVector(s,o),h=q.y;q.y=-12;box(M.white,q,9,h+12,6,Math.atan2(e.x,e.z));solid(q,7)}}
 street(P,null,11,80);
 const T=P[2].clone().lerp(P[3],.30),e=P[3].clone().sub(P[2]).setY(0).normalize(),s=V(-e.z,0,e.x);solid(T,16);T.y=0;cyl(M.conc,y(T,-15),20,18,22);for(const [u,v] of [[-4,-4],[4,-4],[-4,4],[4,4]])box(M.white,y(T.clone().addScaledVector(e,u).addScaledVector(s,v),5),5,155,5,Math.atan2(e.x,e.z));for(let h=20;h<155;h+=9)box(M.white,y(T,h),10,2,10,Math.atan2(e.x,e.z));
 const top=y(T,159);for(const [end,n] of [[P[3].clone().addScaledVector(e,-10),16],[P[2],9]])for(const o of [-31,31]){const f=end.clone().addScaledVector(s,o),ps=[];for(let k=0;k<=n;k++){const t=k/n,q=top.clone().lerp(f,t);q.y=lerp(159,f.y+2,1-(1-t)**1.9);ps.push(q);if(k>1){const z=q.clone().addScaledVector(s,-o*.12);z.y=lerp(T.y+56,f.y,t);line(0xe8e8e4,q,z)}}tube(M.white,ps,.7)}
 const l=y(T,166);l.red=1;lamps.push(l)}

function richmond(){const P=[[-122.4053,37.9326,14],[-122.4220,37.9337,42],[-122.4300,37.9342,56],[-122.4400,37.9349,42],[-122.4501,37.9356,42],[-122.4544,37.9365,56],[-122.4640,37.9395,30],[-122.4691,37.9411,14],[-122.4800,37.9431,12]].map(q=>at(q[0],q[1]).setY(q[2]));
 for(let i=0;i<P.length-1;i++){const e=P[i+1].clone().sub(P[i]).setY(0).normalize(),a=Math.atan2(e.x,e.z);beam(M.steel,P[i],P[i+1],16,3);beam(M.steel,P[i].clone().setY(P[i].y+9),P[i+1].clone().setY(P[i+1].y+9),16,3);const L=P[i].distanceTo(P[i+1]),n=Math.floor(L/95);for(let k=0;k<n;k++){const q=P[i].clone().lerp(P[i+1],k/n),h=q.y;solid(q,6);q.y=-10;box(M.conc,q,14,h+10,5,a)}}street(P,null,11,140)}

/* a local frame: along the street grid (l), across it (w), height (y) */
const frame=(lon,lat,deg)=>{const o=at(lon,lat),a=deg*Math.PI/180,c=Math.cos(a),s=-Math.sin(a);return{o,xz:(l,w)=>[o.x+c*l-s*w,o.z+s*l+c*w],v:(l,w,y)=>V(o.x+c*l-s*w,y,o.z+s*l+c*w),ry:-Math.atan2(s,c)}};
const rect=(f,l0,l1,w0,w1)=>[f.xz(l0,w0),f.xz(l0,w1),f.xz(l1,w1),f.xz(l1,w0)];
function canvas(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function panel(tex,p,q,w,h,o={}){const m=new THREE.Mesh(new THREE.PlaneGeometry(w*K,h*K),new THREE.MeshStandardMaterial({map:tex,roughness:.8,transparent:!!o.clear,side:THREE.DoubleSide,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:0}));m.position.copy(p).multiplyScalar(K);m.quaternion.copy(q);scene.add(m);nightHooks.push(n=>m.material.emissiveIntensity=(o.day??0)+n*n*(o.night??.8));return m}

function transamerica(){const f=frame(-122.40279,37.79517,-81),m=new Mesher,white=lin(0xeeece4),H=260,S=26.5,g=4,half=y=>S*(1-(y-g)/H)+.25,sq=y=>rect(f,-half(y),half(y),-half(y),half(y));
 // the pyramid: 48 floors of windows, then the louvred aluminium spire
 const y0=g+15,y1=g+195,yT=g+H;m.ring(sq(y0),sq(y1),y0,y1,y0,400,.31,8,white);m.ring(sq(y1),sq(yT-1),y1,yT-1,y1,400,.4,7,lin(0xdfe0de));m.cap(sq(y0),y0-.1,400,.3,9,lin(0x8a8880));
 // recessed glass lobby behind the diagonal legs
 const lob=rect(f,-19,19,-19,19);m.ring(lob,lob,g-2,y0,g,17,.7,1,lin(0x8296a0));
 // the two wings that rise straight up while the walls lean away: lift shaft east, stair tower west
 for(const s of [-1,1]){const a=half(g+112),b=s*(a+.6),w0=4.6,t=g+192;const R=s>0?rect(f,4,b,-w0,w0):rect(f,b,-4,-w0,w0);m.ring(R,R,g+100,t-5,g+100,999,.2,9,white);const c=s>0?rect(f,4,b-5,-w0+.8,w0-.8):rect(f,b+5,-4,-w0+.8,w0-.8);m.ring(R,c,t-5,t+3,t,9,.2,9,white);m.cap(c,t+3,9,.2,9,white);
  for(const q of [-1,1])for(let k=0;k<1;k++){const z=q*(w0+.05);m.quad([...pt(f,s*(a-7),z,g+118)],[...pt(f,s*(a-5.6),z,g+118)],[...pt(f,s*(a-5.6),z,t-10)],[...pt(f,s*(a-7),z,t-10)],0,1.4,0,70,99,.2,9,lin(0x55595c))}}
 // the zigzag of isolated legs at the base
 for(let side=0;side<4;side++){const n=5,c=(l,y)=>{const h=half(y)-.8,q=[[l,-h],[h,l],[-l,h],[-h,-l]][side];return f.v(q[0],q[1],y)};for(let k=0;k<n;k++){const a=-S+k*2*S/n,b=a+2*S/n,u=(a+b)/2;for(const [p,q] of [[a,u],[b,u]])beam(M.quartz,c(p*.985,g-1),c(q*(1-15/H),y0+.4),2.1,2.1)}beam(M.quartz,c(-half(y0),y0),c(half(y0),y0),1.6,2.4)}
 box(M.conc,V(f.o.x,1,f.o.z),64,3.4,64,f.ry);m.mesh();const top=V(f.o.x,yT+2,f.o.z);lamps.push(Object.assign(top,{beam:1}));cyl(M.glass,V(f.o.x,yT-5,f.o.z),1.4,.3,8,8)}

function salesforce(){const o=at(-122.39693,37.78978),m=new Mesher,n=64,g=4,ring=y=>{const t=(y-g)/326,r=26.8*(t<.35?1:1-.50*Math.pow((t-.35)/.65,2.1)),A=[];for(let i=0;i<n;i++){const a=-i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),k=Math.pow(Math.abs(c)**5+Math.abs(s)**5,-1/5),x=c*k*r,z=s*k*r,q=.78;A.push([o.x+x*Math.cos(q)-z*Math.sin(q),o.z+x*Math.sin(q)+z*Math.cos(q)])}return A.reverse()};
 for(let y=g;y<g+326;y+=8){const b=Math.min(y+8,g+326);m.ring(ring(y),ring(b),y,b,g,326,.45,10,lin(0xc3ced6))}m.cap(ring(g+326),g+322,326,.4,0,lin(0x9aa2a8));m.mesh();for(let i=0;i<10;i++)lamps.push(V(o.x+Math.cos(i*.628)*13,g+318-(i%2)*14,o.z+Math.sin(i*.628)*13))}

function coit(){const f=frame(-122.40583,37.80237,14),o=f.o,m=new Mesher,g=ground(o.x*K,o.z*K),c=lin(0xeae2cf),n=96;const R=(r,fl)=>{const A=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,q=r*(1-fl*Math.pow(.5+.5*Math.cos(a*24),2));A.push([o.x+Math.cos(a)*q,o.z-Math.sin(a)*q])}return A};
 const b=rect(f,-15,15,-15,15);m.prism(b,g-4,g+8,.3,0,c);const b2=rect(f,-12,12,-12,12);m.prism(b2,g+8,g+11,.3,9,c);
 m.ring(R(9.2,.07),R(8.4,.07),g+11,g+51,g,64,.3,9,c);m.ring(R(8.9,0),R(8.9,0),g+51,g+53,g,64,.3,9,c);m.cap(R(8.9,0),g+53,64,.3,9,c);
 const core=R(6.4,0);m.ring(core,core,g+53,g+60,g,9,.3,9,lin(0x3a3630));for(let i=0;i<16;i++){const a=i/16*6.2832;box(M.cream,V(o.x+Math.cos(a)*7.9,g+53,o.z+Math.sin(a)*7.9),1.35,6.4,1.35,-a)}
 m.ring(R(8.7,0),R(8.7,0),g+59,g+61.5,g,64,.3,9,c);m.cap(R(8.7,0),g+61.5,64,.3,9,c);m.ring(R(7.2,.04),R(7.0,.04),g+61.5,g+65,g,64,.3,9,c);m.cap(R(7,0),g+65,64,.3,9,c);m.mesh();lamps.push(V(o.x,g+67,o.z),V(o.x+9,g+54,o.z),V(o.x-9,g+54,o.z),V(o.x,g+54,o.z+9),V(o.x,g+54,o.z-9))}

function ferryBuilding(){const f=frame(-122.39344,37.79553,-54),m=new Mesher,c=lin(0xd9d2bf),g=3.4,E=g+14.5,R=(l,w0,w1)=>rect(f,-l,l,w0,w1);
 // which side is the bay? the one with deeper water
 const bay=ground(f.v(0,60,0).x*K,f.v(0,60,0).z*K)<ground(f.v(0,-60,0).x*K,f.v(0,-60,0).z*K)?1:-1,L=100,W=23,dk=[[-L-4,-30],[L+4,30]];
 m.prism(rect(f,dk[0][0],dk[1][0],dk[0][1],dk[1][1]),-1,g,.5,9,lin(0x9b968a));
 const body=R(L,-W,W);m.ring(body,body,g,E,g,14.5,.4,5,c);const co=R(L+.9,-W-.9,W+.9);m.ring(co,co,E-.6,E+.9,E,2,.4,9,lin(0xe6dfcc));
 // hipped roof with the long skylight along the ridge
 const r0=R(L+.6,-W-.6,W+.6),r1=R(L-14,-6,6);m.ring(r0,r1,E+.8,E+7,E,9,.5,12,lin(0x59605f));const sk=R(L-15,-5,5),s2=R(L-17,-.4,.4);m.ring(sk,sk,E+7,E+8.6,E,9,.5,2,c);m.ring(sk,s2,E+8.6,E+11,E,9,.5,1,lin(0x9fb2ba));
 // centre pavilions, both sides
 for(const s of [-1,1]){const p=s>0?rect(f,-24,24,W-2,W+3):rect(f,-24,24,-W-3,-W+2);m.ring(p,p,g,E+3.4,g,17.9,.4,5,c);m.cap(p,E+3.4,9,.4,0,c);const q=s>0?rect(f,-25,25,W-3,W+4):rect(f,-25,25,-W-4,-W+3);m.ring(q,q,E+2.6,E+4,E,3,.4,9,lin(0xe6dfcc))}
 // the clock tower, on the city side
 const tw=-bay*13,T=(h,y0,y1,st=9,col=c)=>{const r=rect(f,-h,h,tw-h,tw+h);m.ring(r,r,y0,y1,y0,y1-y0,.4,st,col);m.cap(r,y1,9,.4,9,col)},hi=lin(0xe9e3d2),P=(l,w,y)=>f.v(l,tw+w,y);
 T(5.6,g,g+41);T(6.3,g+38.4,g+39.6,9,hi);T(5.5,g+39.6,g+49.2);T(6.5,g+49.2,g+50.6,9,hi);
 for(const s of [-1,1])for(const k of [-1.9,1.9])for(let y=g+17;y<g+37;y+=5.2)for(const ax of [0,1]){const a=ax?P(s*5.63,k,y):P(k,s*5.63,y);box(M.dark,a,ax?.12:.9,2.6,ax?.9:.12,f.ry)}
 const col=(h,y,H,n,r)=>{for(let i=0;i<n;i++)for(const s of [-1,1]){const t=-h+2*h*i/(n-1);cyl(M.port,P(t,s*h,y),r,r*.85,H,8);if(i&&i<n-1)cyl(M.port,P(s*h,t,y),r,r*.85,H,8)}};
 T(3.3,g+50.6,g+57,9,lin(0x8b8474));col(4.9,g+50.6,6,4,.62);T(5.6,g+56.6,g+57.8,9,hi);T(2.7,g+57.8,g+62.6,9,lin(0x8b8474));col(3.9,g+57.8,4.8,4,.5);T(4.5,g+62.4,g+63.4,9,hi);
 cyl(M.dark,P(0,0,g+63.4),1.7,1.7,4,12);for(let i=0;i<8;i++){const a=i*.7854;cyl(M.port,P(Math.cos(a)*2.6,Math.sin(a)*2.6,g+63.4),.38,.32,4,6)}cyl(M.port,P(0,0,g+67.4),3.2,3.2,.8,20);{const d=new THREE.SphereGeometry(2.8,20,8,0,6.2832,0,1.57);const p=P(0,0,g+68.2);d.translate(p.x,p.y,p.z);put(M.port,d)}cyl(M.port,P(0,0,g+70.6),.8,.5,2.4,10);cyl(M.white,P(0,0,g+73),.16,.08,11,6);
 const clock=canvas(256,256,(x,w)=>{x.fillStyle='#e9e3d2';x.fillRect(0,0,w,w);x.translate(128,128);x.fillStyle='#faf7ea';x.beginPath();x.arc(0,0,118,0,7);x.fill();x.lineWidth=9;x.strokeStyle='#3b3a36';x.stroke();x.fillStyle='#22211e';for(let i=0;i<12;i++){x.save();x.rotate(i*Math.PI/6);x.fillRect(-5,-106,10,i%3?20:32);x.restore()}x.save();x.rotate(-1.05);x.fillRect(-7,-62,14,74);x.restore();x.save();x.rotate(.95);x.fillRect(-5,-94,10,108);x.restore()});
 for(let i=0;i<4;i++){const a=i*Math.PI/2,p=P(Math.sin(a)*5.62,Math.cos(a)*5.62,g+44.4);panel(clock,p,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,f.ry+a,0)),7.6,7.6,{night:.9})}
 // the sign that ships read as they come in
 const sign=canvas(1024,64,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#d23a24';x.font='700 58px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PORT OF SAN FRANCISCO',w/2,h/2+3,w-20)});for(const s of [1,-1])panel(sign,f.v(0,s*(W-1.5),E+7),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,f.ry+(s>0?0:Math.PI),0)),88,5.5,{clear:true,day:.25,night:1.6}).material.side=THREE.FrontSide;
 m.mesh();lamps.push(P(0,0,g+72));for(let i=-9;i<10;i+=2)lamps.push(f.v(i*10.5,bay*(W+2),g+6))}

function fineArts(){const o=at(-122.4484,37.80292),g=3.5,m=new Mesher,c=lin(0xd9a679),c2=lin(0xc98f63),oct=(r,t=0)=>{const A=[];for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8+t;A.push([o.x+Math.cos(a)*r,o.z-Math.sin(a)*r])}return A},pol=(a,r,y)=>V(o.x+Math.cos(a)*r,y,o.z-Math.sin(a)*r);
 m.prism(oct(26),0,g+1.2,.4,9,lin(0xb9ad98));for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;box(M.terra,pol(a,18.6,g),6.4,22,6.4,a);for(const s of [-1,1]){cyl(M.sand,pol(a+s*.15,22.2,g),1.15,.95,17,10);box(M.sand,pol(a+s*.15,22.2,g+17),2.9,1.3,2.9,a)}box(M.terra,pol(a,22,g+18.3),9.5,2.6,3.4,a+Math.PI/2);
  const b=a+Math.PI/8,ps=[];for(let k=0;k<=12;k++){const t=k/12*Math.PI,l=Math.cos(t)*4.8,y=g+15.5+Math.sin(t)*4.8,p=pol(b,17.6,y);ps.push(V(p.x-Math.sin(b)*l,y,p.z-Math.cos(b)*l))}tube(M.sand,ps,.9)}
 m.ring(oct(20.5),oct(20.5),g+20.5,g+28,g,9,.4,9,c2);m.ring(oct(21.6),oct(21.6),g+27.4,g+29,g,9,.4,9,c);m.cap(oct(21.6),g+29,9,.4,9,c);cyl(M.sand,V(o.x,g+29,o.z),17.4,17.4,4.2,40);{const d=new THREE.SphereGeometry(17.2,40,14,0,6.2832,0,1.5708);d.scale(1,.80,1);d.translate(o.x,g+33.2,o.z);put(M.dome,d)}m.mesh();
 for(const [a0,a1] of [[-.35,1.0],[2.15,3.5]])for(let k=0;k<=16;k++){const a=a0+(a1-a0)*k/16;for(const r of [47,54])cyl(M.sand,pol(a,r,g),.95,.8,12.5,8);if(k<16){const b=a0+(a1-a0)*(k+1)/16;for(const r of [47,54])beam(M.terra,pol(a,r,g+13.6),pol(b,r,g+13.6),2.6,2.4)}}
 for(let i=0;i<8;i++)lamps.push(pol(i*.785,23,g+4))}

const pt=(f,l,w,y)=>{const q=f.xz(l,w);return[q[0],y,q[1]]};
function towers(){let p=at(-122.4528,37.7552);p.y=ground(p.x*K,p.z*K); // Sutro Tower
 for(let i=0;i<3;i++){const a=i*2.0944+.5,at2=(r,h)=>V(p.x+Math.cos(a)*r,p.y+h,p.z+Math.sin(a)*r),q=[[23,0],[15,70],[9.5,140],[10,185],[14,232]].map(([r,h])=>at2(r,h));for(let k=0;k<4;k++)beam(k%2?M.white:M.red,q[k],q[k+1],4.5-k*.4,4.5-k*.4);beam(M.red,at2(14,232),at2(14,298),1.8,1.8);
  const b=a+2.0944,at3=(r,h)=>V(p.x+Math.cos(b)*r,p.y+h,p.z+Math.sin(b)*r);for(const [r,h] of [[19,35],[15,70],[12,105],[9.5,140],[10,185],[14,232]])beam(M.white,at2(r,h),at3(r,h),2.6,3.4);const l=at2(14,300);l.red=1;lamps.push(l)}
 transamerica();salesforce();coit();ferryBuilding();fineArts();
 p=at(-122.4222,37.8262);p.y=ground(p.x*K,p.z*K);cyl(M.white,p,2.6,2,24,8);cyl(M.dark,V(p.x,p.y+24,p.z),2.4,1.2,4,8);lamps.push(Object.assign(V(p.x,p.y+27,p.z),{beam:5})); // Alcatraz light
 p=at(-122.4249,37.8281);p.y=ground(p.x*K,p.z*K);for(let i=0;i<4;i++){const a=i*1.571;beam(M.dark,V(p.x+Math.cos(a)*6,p.y,p.z+Math.sin(a)*6),V(p.x+Math.cos(a)*4,p.y+20,p.z+Math.sin(a)*4),.7,.7)}cyl(M.white,V(p.x,p.y+20,p.z),5,5,8,16);cyl(M.white,V(p.x,p.y+28,p.z),5,.5,3,16);
 p=at(-122.5295,37.8156);p.y=Math.max(ground(p.x*K,p.z*K),20);cyl(M.white,p,3.5,3,9,8);cyl(M.dark,V(p.x,p.y+9,p.z),2.4,1,4,8);lamps.push(Object.assign(V(p.x,p.y+11,p.z),{beam:4}));
 // Oakland container cranes, along the harbour edges
 for(const [lon,lat,lo2,la2,n] of [[-122.3265,37.8098,-122.3135,37.8130,6],[-122.3345,37.8030,-122.3215,37.7990,6]])for(let i=0;i<n;i++){const c=at(lerp(lon,lo2,i/(n-1)),lerp(lat,la2,i/(n-1)));c.y=2;for(const [u,v] of [[-9,-13],[9,-13],[-9,13],[9,13]])box(M.crane,V(c.x+u,2,c.z+v),2,44,2);for(const u of [-9,9])box(M.crane,V(c.x+u,38,c.z),2,3,28);const s=lat>37.805?-1:1;beam(M.crane,V(c.x,46,c.z-20*s),V(c.x,46,c.z+14*s),5,3);beam(M.crane,V(c.x,46,c.z+14*s),V(c.x,96,c.z+44*s),4,3);beam(M.crane,V(c.x,44,c.z),V(c.x,70,c.z+4*s),2,2);beam(M.crane,V(c.x,70,c.z+4*s),V(c.x,80,c.z+34*s),.8,.8)}}

nightHooks.push(n=>{for(const [m,c,k] of [[M.glass,0x9fc4ff,.10],[M.cream,0xffdca0,.30],[M.white,0xffffff,.10],[M.terra,0xff9a50,.45],[M.sand,0xffa860,.45],[M.port,0xffe0a8,.35],[M.quartz,0xffffff,.22],[M.dome,0xff8a48,.3],[M.orange,0xff5020,.12]]){m.emissive.set(c);m.emissiveIntensity=k*n*n}});
let glow;
export function build(){goldenGate();bayBridge();richmond();towers();flush();
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.2,'rgba(255,255,255,.7)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
 const p=[],q=[];for(const l of lamps){p.push(l.x*K,l.y*K,l.z*K);q.push(...(l.red?[1.6,.12,.08]:l.beam?[1.6,1.5,1.2]:[1.1,.72,.36]))}const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setAttribute('color',new THREE.Float32BufferAttribute(q,3));
 glow=new THREE.Points(b,new THREE.PointsMaterial({size:7,map:new THREE.CanvasTexture(c),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(glow);nightHooks.push(n=>{glow.visible=n>.2;glow.material.opacity=clamp(n*1.1,0,1)})}

/* the log: places to find, r = how close (world units) */
export const PLACES=[
 {id:'ggb',n:'Golden Gate Bridge',ll:[-122.4786,37.8198],r:150,t:'Opened in 1937. The main span is 4,200 feet, and you just sailed under it.'},
 {id:'fort',n:'Fort Point',ll:[-122.4768,37.8112],r:190,t:'A brick fort finished in 1861. The bridge arches over it so the builders would not have to tear it down.'},
 {id:'crissy',n:'Palace of Fine Arts',ll:[-122.4484,37.8085],r:210,t:'Built for the 1915 Panama-Pacific fair, the world fair that showed the city had recovered from 1906.'},
 {id:'alcatraz',n:'Alcatraz',ll:[-122.4230,37.8267],r:230,t:'A federal prison from 1934 to 1963. Its lighthouse still works.'},
 {id:'angel',n:'Angel Island',ll:[-122.4310,37.8610],r:520,t:'An immigration station ran here from 1910 to 1940. The lee side is the calm side, so your wind drops.'},
 {id:'raccoon',n:'Raccoon Strait',ll:[-122.4470,37.8715],r:170,t:'The deep channel between Angel Island and Tiburon, named for HMS Racoon, a British warship repaired on an Angel Island beach in 1814.'},
 {id:'sausalito',n:'Sausalito',ll:[-122.4760,37.8575],r:240,t:'The Marinship yard here built 93 ships during World War II. Today the shore is houseboats and marinas.'},
 {id:'pier39',n:'Pier 39',ll:[-122.4100,37.8115],r:130,t:'Sea lions took over K Dock here in January 1990, and they still come back.'},
 {id:'ferry',n:'Ferry Building',ll:[-122.3915,37.7965],r:150,t:'Opened in 1898. In The Ledger, this shore is still open water: the city later filled the cove in, buried ships included.'},
 {id:'baybridge',n:'Bay Bridge',ll:[-122.3780,37.7981],r:170,t:'Opened in November 1936, six months before the Golden Gate Bridge. The white eastern span opened in 2013.'},
 {id:'ballpark',n:'McCovey Cove',ll:[-122.3860,37.7775],r:150,t:'The water behind the Giants ballpark. Home runs land here, and kayakers wait for them.'},
 {id:'treasure',n:'Treasure Island',ll:[-122.3715,37.8290],r:330,t:'A man-made island, built for the world fair of 1939.'},
 {id:'berkeley',n:'Berkeley shore',ll:[-122.3420,37.8640],r:330,t:'The far end of the Slot. The sea breeze that comes in at the Golden Gate blows straight at this shore.'},
 {id:'bonita',n:'Point Bonita',ll:[-122.5290,37.8135],r:230,t:'The edge of the open Pacific. A light has stood on this point since 1855, and at this spot since 1877.'}
].map(p=>{const [x,z]=geo(...p.ll);return{...p,x,z}});
