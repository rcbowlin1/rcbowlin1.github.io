/* Buildings, piers, marinas and trees. Shapes come from map data (tools/pack2.py); windows are drawn by one shader in real metres. */
import {THREE,V,K,U,scene,ground,depth,pierCells,clamp,lerp,wave} from './world.js';
/* ---------- the facade shader. st: 0 stone, 1 glass, 2 bands, 3 tall ribs, 4 pier shed, 5 arches, 6 house, 7 louvres, 8 Transamerica, 9 plain, 10 Salesforce ---------- */
const FACADE=`varying vec4 vF;varying float vS;varying vec3 vP,vN;uniform float night;uniform vec3 top,hor,sunCol,sun;
 float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
 float bar(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
 vec3 gGlow;float gGlass;
 void facade(inout vec3 c){gGlow=vec3(0.);gGlass=0.;vec3 n=normalize(vN);vec2 q=vF.xy;float H=vF.z,id=vF.w,st=floor(vS+.5);
  if(abs(n.y)>.32){float r=vn(vP.xz*.8)*.5+vn(vP.xz*3.1)*.5;
   if(st==4.)c=mix(vec3(.42,.43,.42),vec3(.56,.55,.52),id)*(.88+.12*sin(q.x*5.))*(.85+.3*r);
   else if(st==5.||st==12.)c=vec3(.33,.35,.36)*(.85+.3*r);
   else if(st==6.&&n.y<.98)c=mix(vec3(.30,.27,.25),vec3(.45,.33,.27),step(.6,id))*(.75+.5*r);
   else if(st<8.)c=mix(vec3(.50,.49,.47),vec3(.66,.65,.62),id)*(.8+.4*r);return;}
  float fh=3.7,bw=2.5+id*1.2;vec4 b=vec4(.24,.76,.24,.80);
  if(st==1.){fh=3.9;bw=1.7+id*.8;b=vec4(.05,.95,.05,.95);}else if(st==2.){bw=2.2;b=vec4(.03,.97,.34,.86);}else if(st==3.){bw=2.6+id;b=vec4(.24,.80,.10,.90);}
  else if(st==4.){fh=max(H,5.);bw=8.5;b=vec4(.20,.80,-.2,.44);}else if(st==5.){fh=max(H,5.);bw=5.6;}else if(st==6.){fh=3.2;bw=2.7;b=vec4(.25,.75,.26,.80);}
  else if(st==7.){fh=1.1;bw=40.;b=vec4(-1.,2.,.25,.75);}else if(st==8.){fh=3.9;bw=2.3;b=vec4(.16,.84,.30,.80);}else if(st==10.){fh=4.4;bw=3.2;b=vec4(.07,.93,.14,.98);}
  vec2 g=q/vec2(bw,fh),i=floor(g),f=fract(g),w=max(fwidth(g),1e-4);float nr=1.-smoothstep(.35,1.15,max(w.x,w.y)),ry=1.-smoothstep(.35,1.15,w.y);
  float wx=mix(clamp(b.y-b.x,0.,1.),bar(f.x,b.x,b.y,w.x*.75),1.-smoothstep(.35,1.15,w.x)),wy=mix(clamp(b.w-b.z,0.,1.),bar(f.y,b.z,b.w,w.y*.75),ry),win=wx*wy;
  float stain=.90+.16*vn(vec2(q.x*.35,q.y*.06)+id*50.);vec3 wall=c*stain;
  if(st==9.||st==12.){c=wall;return;}
  if(st==7.){c=wall*mix(1.,.55,win);return;}
  if(st==5.){float u=(f.x-.5)*bw,s=1.75,y=q.y-.6,ar=y<4.6?step(abs(u),s):step(length(vec2(u,y-4.6)),s);ar*=step(0.,y);float up=step(9.4,q.y)*step(q.y,11.9)*step(abs(abs(u)-1.),.62);float e=y<4.6?step(abs(u),s+.45):step(length(vec2(u,y-4.6)),s+.45);
   wall=mix(wall,wall*1.12,e*(1.-ar));wall*=1.-.18*step(abs(q.y-8.4),.22)-.10*step(H-1.4,q.y);win=mix(.34,max(ar,up),nr);}
  if(st==4.){float door=win*step(q.y,5.2),cl=step(6.,q.y)*step(q.y,7.6)*step(.12,fract(q.x/2.1))*step(q.y,H-.7);wall=mix(wall,mix(vec3(.20,.33,.36),vec3(.36,.25,.19),step(.6,id))*(.9+.1*step(.5,fract(q.y*1.6))),door*mix(.5,1.,nr));wall*=1.-.12*step(abs(q.y-5.7),.18);win=cl*nr*.9+.12*(1.-nr);}
  if(st==6.){float gar=step(q.y,2.7)*step(.5,fract(q.x/5.4))*step(fract(q.x/5.4),.95);win*=step(2.9,q.y);wall=mix(wall,vec3(.42,.40,.38),gar*nr*.8);float tr=(bar(f.x,b.x-.07,b.y+.07,w.x)*bar(f.y,b.z-.05,b.w+.06,w.y))*step(2.9,q.y);wall=mix(wall,vec3(.93,.92,.88),tr*nr*.85);wall*=1.-.25*step(H-.9,q.y)*nr+.12*step(H-.45,q.y);}
  if(st==0.){float sl=bar(f.x,b.x-.06,b.y+.06,w.x)*bar(f.y,b.z-.09,b.z,w.y);wall=mix(wall,wall*1.16,sl*nr);wall*=1.-.10*step(abs(fract(g.y/6.)-.02),.02)*ry;}
  if(st<3.5&&H>16.){float lob=1.-smoothstep(4.6,5.,q.y);win=mix(win,step(.12,fract(q.x/5.))*.95,lob*nr);float mech=step(H-min(6.,H*.06),q.y);win*=1.-mech;wall*=1.-.16*mech;wall*=1.+.12*step(H-.9,q.y);}
  if(st==3.)wall*=mix(1.,.62,wx*(1.-wy));
  if(st==1.)wall=mix(wall,wall*.55,.5);
  if(st==10.){win*=1.-.65*step(H-42.,q.y);}
  // glass: dark inside, sky and the city mirrored on top
  vec3 v=normalize(cameraPosition-vP),R=reflect(-v,n);float nv=max(dot(n,v),0.),fr=.16+.84*pow(1.-nv,4.),pane=hh(i+floor(id*913.)),sk=smoothstep(-.03,.16,R.y+(vn(R.xz*9.+id*4.)-.5)*.22);
  vec3 sky=mix(hor,top,pow(clamp(R.y,0.,1.),.6));vec3 mir=mix(vec3(.17,.20,.22)*(hor.g*1.1+.04),sky,sk);
  float big=st==1.||st==10.?1.:.55;vec3 tint=st==1.||st==10.?mix(vec3(1.),c*1.5,.45):vec3(1.);
  gGlass=win;c=mix(wall,vec3(.035,.045,.055)+(st==1.||st==10.?c*.14:vec3(0.))+.10*step(.82,pane)*nr*(1.-big*.6),win);
  gGlow=mir*tint*win*fr*big*(.82+.3*(pane-.5)*nr)*1.05+sunCol*win*pow(max(dot(R,sun),0.),180.)*2.2;
  float on=mix(.20+.12*id,step(.66,hh(i*1.7+floor(id*577.))),nr);if(st==5.)on=max(on,.62);gGlow+=mix(vec3(1.,.72,.40),vec3(.88,.94,1.),step(.72,fract(id*7.3)))*on*win*night*night*(st==6.?.75:1.05);}`;
const facadeMat=(inst,side)=>{const m=new THREE.MeshStandardMaterial({vertexColors:!inst,roughness:.86,side:side??THREE.FrontSide});m.onBeforeCompile=s=>{for(const k of ['night','top','hor','sunCol','sun'])s.uniforms[k]=U[k];
 s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec4 vF;varying float vS;varying vec3 vP,vN;${inst?'':'attribute vec4 fa;attribute float st;'}`).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(inst?`
  vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vec3 lp=position*sc;float H=(sc.y-2.5)*2.5,id=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);
  vF=vec4((abs(normal.x)>.5?lp.z:lp.x)*2.5+200.,(lp.y+sc.y*.5-2.5)*2.5,H,id);vS=(H<15.&&min(sc.x,sc.z)<8.)?6.:(id>.62?2.:0.);vP=(instanceMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(instanceMatrix)*(normal/(sc*sc)));`
  :'vF=fa;vS=st;vP=position;vN=normal;'));
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FACADE).replace('#include <color_fragment>','#include <color_fragment>\nfacade(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.35,gGlass);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;')};
 m.customProgramCacheKey=()=>'facade'+inst;return m};
let wallMat;export const facadeMaterial=()=>wallMat??=facadeMat(false,THREE.DoubleSide);

/* ---------- a small mesh builder for facades: real metres in, world units out ---------- */
export class Mesher{constructor(){this.p=[];this.n=[];this.c=[];this.f=[];this.s=[]}
 tri(a,b,c,fa,fb,fc,H,id,st,col){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);for(const [q,g] of [[a,fa],[b,fb],[c,fc]]){this.p.push(q[0]*K,q[1]*K,q[2]*K);this.n.push(...n);this.c.push(...col);this.f.push(g[0],g[1],H,id);this.s.push(st)}}
 quad(a,b,c,d,u0,u1,v0,v1,H,id,st,col){this.tri(a,b,c,[u0,v0],[u1,v0],[u1,v1],H,id,st,col);this.tri(a,c,d,[u0,v0],[u1,v1],[u0,v1],H,id,st,col)}
 /* walls between ring A at height ya and ring B at height yb. Rings run so that outside is on the right-hand side */
 ring(A,B,ya,yb,y0,H,id,st,col){let u=0;const n=A.length;for(let i=0;i<n;i++){const j=(i+1)%n,l=Math.hypot(A[j][0]-A[i][0],A[j][1]-A[i][1]),c=(l-Math.hypot(B[j][0]-B[i][0],B[j][1]-B[i][1]))/2,a=[A[i][0],ya,A[i][1]],b=[A[j][0],ya,A[j][1]],d=[B[j][0],yb,B[j][1]],e=[B[i][0],yb,B[i][1]];this.tri(a,b,d,[u,ya-y0],[u+l,ya-y0],[u+l-c,yb-y0],H,id,st,col);this.tri(a,d,e,[u,ya-y0],[u+l-c,yb-y0],[u+c,yb-y0],H,id,st,col);u+=l}}
 cap(A,y,H,id,st,col){const v=A.map(p=>new THREE.Vector2(p[0],p[1]));for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(v,[])){const P=[a,b,c].map(i=>[A[i][0],y,A[i][1]]),up=(P[1][2]-P[0][2])*(P[2][0]-P[0][0])-(P[1][0]-P[0][0])*(P[2][2]-P[0][2])>0;const [x,q,r]=up?P:[P[0],P[2],P[1]];this.tri(x,q,r,[x[0],x[2]],[q[0],q[2]],[r[0],r[2]],H,id,st,col)}}
 prism(A,y0,y1,id,st,col){this.ring(A,A,y0,y1,y0,y1-y0,id,st,col);this.cap(A,y1,y1-y0,id,st,col)}
 mesh(m=facadeMaterial()){const g=new THREE.BufferGeometry();for(const [k,a,n] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['fa',this.f,4],['st',this.s,1]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));const o=new THREE.Mesh(g,m);scene.add(o);return o}}
export const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};

const cells=[];export const quality={city:1};
const cell=(o,x,z,far)=>{scene.add(o);cells.push({o,x,z,far})};
export function updateCity(x,z){for(const c of cells){const d=Math.hypot(c.x-x,c.z-z);c.o.visible=d<c.far*quality.city&&d>=(c.near??-1)*quality.city}}
const key=(x,z,s)=>Math.floor(x/s)+','+Math.floor(z/s);

/* towers and the waterfront: true footprints */
function footprints(a){const by=new Map();let i=0,k=0;while(i<a.length){const n=a[i],base=a[i+1]/10,H=a[i+2]/10,st=a[i+3],c=a[i+4]&32767,roof=a[i+5],ox=a[i+6],oz=a[i+7];i+=8;const q=[];for(let j=0;j<n;j++)q.push([ox+a[i++]/10,oz+a[i++]/10]);k++;
  let ar=0;for(let j=0;j<n;j++){const p=q[j],r=q[(j+1)%n];ar+=p[0]*r[1]-r[0]*p[1]}if(ar>0)q.reverse();
  const id=((k*7919)%997)/997,col=lin(((c>>10&31)*8.2<<16)|((c>>5&31)*8.2<<8)|(c&31)*8.2);let cx=0,cz=0,lo=1e9;for(const p of q){cx+=p[0]/n;cz+=p[1]/n;lo=Math.min(lo,ground(p[0]*K,p[1]*K))}
  const g=Math.max(ground(cx*K,cz*K),3.3),y0=Math.max(lo,3.2)-(base<1?1:0),top=g+H,ky=key(cx*K,cz*K,1800);if(!by.has(ky))by.set(ky,Object.assign(new Mesher,{x:0,z:0,k:0}));const m=by.get(ky);m.x+=cx*K;m.z+=cz*K;m.k++;
  if(roof&&n===4){const d1=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),d2=Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]);if(d1<d2)q.push(q.shift());const w=Math.min(d1,d2),rise=Math.min(3.4,w*.11),e=top-rise,mid=(p,r)=>[(p[0]+r[0])/2,(p[1]+r[1])/2],A=mid(q[3],q[0]),B=mid(q[1],q[2]),L=Math.max(d1,d2);m.ring(q,q,y0,e,y0,e-y0,id,st,col);
   const P=(p,y)=>[p[0],y,p[1]];m.quad(P(q[0],e),P(q[1],e),P(B,top),P(A,top),0,L,0,w/2,H,id,st,col);m.quad(P(q[2],e),P(q[3],e),P(A,top),P(B,top),0,L,0,w/2,H,id,st,col);m.tri(P(q[1],e),P(q[2],e),P(B,top),[0,H],[w,H],[w/2,H],H,id,9,col);m.tri(P(q[3],e),P(q[0],e),P(A,top),[0,H],[w,H],[w/2,H],H,id,9,col);
   if(w>24){const s=.16,I=q.map(p=>p),f=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],M=[f(f(A,q[0],s),f(B,q[1],s),.05),f(f(A,q[0],s),f(B,q[1],s),.95),f(f(B,q[2],s),f(A,q[3],s),.05),f(f(B,q[2],s),f(A,q[3],s),.95)];m.ring(M,M,top-1,top+1.7,top-1,2.7,id,2,col);m.cap(M,top+1.7,H,id,st,col)}continue}
  for(let j=0;j<3;j++)col[j]=Math.min(.92,col[j]*1.14);m.ring(q,q,base<1?y0:g+base,top,base<1?y0:g,H+(g-y0),id,st,col);m.cap(q,top-.9,H,id,0,col);
  if(H>28&&n<40){const s=.42+.2*id,M=q.map(p=>[cx+(p[0]-cx)*s,cz+(p[1]-cz)*s]);m.ring(M,M,top-1,top+4.5,top,4.5,id,7,[.5,.5,.5]);m.cap(M,top+4.5,H,id,0,col)}}
 for(const m of by.values())cell(m.mesh(),m.x/m.k,m.z/m.k,1e9)}
/* everything else: one box or one pitched house each */
const PALE=[0xf4f0e6,0xe9e2d2,0xf6f3ee,0xd9cdb8,0xe6d3bd,0xcfd8d6,0xd8c1a6,0xeadfc0,0xc9b9a8,0xf0e4d6,0xb9c7cd,0xdcb7a0,0xe8c9a8,0xaebfae,0xf2ead9,0xe3dccf];
function houseGeo(){const e=.26,p=[],t=(...v)=>p.push(...v.flat()),A=[-.5,-.5,.5],B=[.5,-.5,.5],C=[.5,-.5,-.5],D=[-.5,-.5,-.5],a=[-.5,e,.5],b=[.5,e,.5],c=[.5,e,-.5],d=[-.5,e,-.5],R=[0,.5,.5],S=[0,.5,-.5];t(A,B,b,A,b,a);t(B,C,c,B,c,b);t(C,D,d,C,d,c);t(D,A,a,D,a,d);t(a,b,R);t(c,d,S);t(b,c,S,b,S,R);t(d,a,R,d,R,S);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g}
function boxes(q){const n=q.length/6,mat=facadeMat(true),box=new THREE.BoxGeometry(1,1,1),house=houseGeo();{const ix=[...box.index.array];ix.splice(18,6);box.setIndex(ix)}
 const by=new Map();for(let i=0;i<n;i++){const small=q[4*n+i]<150&&Math.max(q[2*n+i],q[3*n+i])<240,g=small&&(i*7919%100)<46,k=key(q[i],q[n+i],1700)+(g?'g':q[4*n+i]>180?'t':'l');if(!by.has(k))by.set(k,[]);by.get(k).push(i)}
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=V(0,1,0),c=new THREE.Color();
 for(const [k,l] of by){const m=new THREE.InstancedMesh(k.endsWith('g')?house:box,mat,l.length);let ax=0,az=0;l.forEach((i,j)=>{const x=q[i]*K,z=q[n+i]*K,w=q[2*n+i]/10*K,d=q[3*n+i]/10*K,h=q[4*n+i]/10*K,g=Math.max(ground(x,z)*K,1.3);ax+=x;az+=z;
   m.setMatrixAt(j,M.compose(V(x,g+(h-2.5)/2,z),Q.setFromAxisAngle(Y,-q[5*n+i]/1000),V(Math.max(w,1.2),h+2.5,Math.max(d,1.2))));m.setColorAt(j,c.set(PALE[(i*7919%997)%PALE.length]).multiplyScalar(.84+.16*((i*31)%17)/17))});
  m.computeBoundingSphere();cell(m,ax/l.length,az/l.length,k.endsWith('t')?1e9:3400)}}

/* ---------- piers on pilings ---------- */
function piers(a){const m=new Mesher,piles=new Map(),mark=(x,z)=>pierCells.add(Math.round(x/3)*100003+Math.round(z/3));let i=0;
 while(i<a.length){const pier=a[i++],n=a[i++],p=[];for(let k=0;k<n;k++)p.push([a[i++],a[i++]]);let ar=0;for(let j=0;j<n;j++){const u=p[j],r=p[(j+1)%n];ar+=u[0]*r[1]-r[0]*u[1]}if(ar>0)p.reverse();
  const y=pier?3.4:2.4,col=pier?[.40,.385,.355]:[.20,.185,.17];m.cap(p,y,1,.5,9,col);if(pier){m.ring(p,p,y-1.3,y+.25,0,1,.5,9,[.46,.44,.41])}else m.ring(p,p,-6,y,0,1,.5,9,col);
  for(let k=0;k<n;k++){const u=p[k],v=p[(k+1)%n],dx=v[0]-u[0],dz=v[1]-u[1],l=Math.hypot(dx,dz)||1,nx=dz/l,nz=-dx/l,s=3.5;
   if(pier)m.quad([u[0]+nx*s,-5,u[1]+nz*s],[v[0]+nx*s,-5,v[1]+nz*s],[v[0]+nx*s,y-1,v[1]+nz*s],[u[0]+nx*s,y-1,u[1]+nz*s],0,l,0,1,1,.5,9,[.035,.035,.032]);
   for(let t=0;t<l;t+=4)mark((u[0]+dx*t/l)*K,(u[1]+dz*t/l)*K);
   if(pier)for(let t=2;t<l;t+=6.5){const x=(u[0]+dx*t/l)*K,z=(u[1]+dz*t/l)*K;if(depth(x,z)>.4){const q=key(x,z,500);if(!piles.has(q))piles.set(q,[]);piles.get(q).push(x,z)}}}
  const xs=p.map(q=>q[0]*K),zs=p.map(q=>q[1]*K);for(let z=Math.ceil(Math.min(...zs)/3);z*3<=Math.max(...zs);z++)for(let x=Math.ceil(Math.min(...xs)/3);x*3<=Math.max(...xs);x++){let inn=false;for(let k=0,q=n-1;k<n;q=k++)if((zs[k]>z*3)!==(zs[q]>z*3)&&x*3<(xs[q]-xs[k])*(z*3-zs[k])/(zs[q]-zs[k])+xs[k])inn=!inn;if(inn)pierCells.add(x*100003+z)}}
 m.mesh();const g=new THREE.CylinderGeometry(.2,.2,4.4,5,1,true),mt=new THREE.MeshStandardMaterial({color:0x5a4c3e,roughness:1}),M=new THREE.Matrix4();
 for(const l of piles.values()){const o=new THREE.InstancedMesh(g,mt,l.length/2);let ax=0,az=0;for(let j=0;j<l.length;j+=2){o.setMatrixAt(j/2,M.makeTranslation(l[j],-1.15,l[j+1]));ax+=l[j];az+=l[j+1]}o.computeBoundingSphere();cell(o,ax*2/l.length,az*2/l.length,1100)}}
/* floating docks with boats tied up */
function vmerge(list){const p=[],c=[],n=[];for(const [g0,h] of list){const g=g0.index?g0.toNonIndexed():g0,q=lin(h);p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)c.push(...q)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g}
function boatGeo(sail){const s=new THREE.Shape();s.moveTo(-.5,-.14);s.quadraticCurveTo(.1,-.2,.5,0);s.quadraticCurveTo(.1,.2,-.5,.14);const h=new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false,curveSegments:5});h.rotateX(-Math.PI/2);const B=(w,a,d,x,y,z=0)=>new THREE.BoxGeometry(w,a,d).translate(x,y,z);
 return vmerge(sail?[[h,0xf4f3ee],[B(.36,.05,.17,.02,.145),0xffffff],[B(.012,1.3,.012,.08,.76),0xd5d8da],[B(.42,.035,.03,-.13,.27),0x23507e],[B(.012,.012,.2,.08,.8),0xc9cdd0]]:[[h,0xffffff],[B(.42,.10,.22,.02,.17),0xf6f6f4],[B(.40,.045,.225,.03,.185),0x1c2830],[B(.2,.09,.17,-.02,.26),0xffffff],[B(.18,.02,.19,-.02,.33),0xe8e8e8]])}
function marinas(d){const n=d.length/5,dock=new THREE.BoxGeometry(1,.3,1),dm=new THREE.MeshStandardMaterial({color:0x9b9284,roughness:1}),bm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5}),gs=boatGeo(true),gm=boatGeo(false),by=new Map();
 for(let i=0;i<n;i++){const k=key(d[i],d[n+i],1300);if(!by.has(k))by.set(k,[]);by.get(k).push(i)}const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=V(0,1,0);
 for(const l of by.values()){const o=new THREE.InstancedMesh(dock,dm,l.length),S=[[],[]];let ax=0,az=0;l.forEach((i,j)=>{const x=d[i]*K,z=d[n+i]*K,L=d[2*n+i]/10*K,w=d[3*n+i]/10*K,a=d[4*n+i]/1000;ax+=x;az+=z;o.setMatrixAt(j,M.compose(V(x,.38,z),Q.setFromAxisAngle(Y,-a),V(L,1,Math.max(w,.6))));
   const long=L/K>30,m=long?Math.floor(L/K/7):1;for(let b=0;b<m;b++)for(const s of long?[-1,1]:[(i%2)*2-1]){const r=((i*7919+b*271+s*37)%997+997)%997/997;if(r>.78)continue;const bl=long?(8+r*6)*K*1.2:clamp(L*.95,3.2,7.5),t=long?((b+.5)/m-.5)*L:0,off=long?w/2+bl*.55:w/2+bl*.18+.25,ca=Math.cos(a),sa=Math.sin(a),h=long?a+Math.PI/2:a+(r>.4?Math.PI:0);S[r<.5?0:1].push([x+ca*t-sa*off*s,z+sa*t+ca*off*s,h,bl])}});
  ax/=l.length;az/=l.length;o.computeBoundingSphere();cell(o,ax,az,1500);[gs,gm].forEach((g,q)=>{if(!S[q].length)return;const b=new THREE.InstancedMesh(g,bm,S[q].length);S[q].forEach(([x,z,h,s],j)=>{b.setMatrixAt(j,M.compose(V(x,.05,z),Q.setFromAxisAngle(Y,-h),V(s,s,s)))});b.computeBoundingSphere();cell(b,ax,az,1900)})}}

/* ---------- trees ---------- */
function trees(a){const n=a.length/2,round=(d,seed)=>{const g=new THREE.IcosahedronGeometry(1,d),p=g.attributes.position,c=[],nn=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.20*Math.sin(x*5.1+seed)*Math.sin(z*4.7+seed*2)+.14*Math.sin(y*7+x*3+seed);p.setXYZ(i,x*r*.92,y*r*.85+.75,z*r*.92);const l=clamp(.42+.5*(y+.6),.28,1.08);c.push(l,l,l*.92);nn.push(x,y+.25,z)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));return g};
 const cone=k=>{const P=[],C=[],N=[];for(let j=0;j<k;j++){const y0=j*.62,y1=y0+1.15,r=.78-.2*j,s=k>2?8:5;for(let i=0;i<s;i++){const q=i/s*6.283,w=(i+1)/s*6.283;P.push(Math.cos(w)*r,y0,Math.sin(w)*r,Math.cos(q)*r,y0,Math.sin(q)*r,0,y1,0);for(const [t,l] of [[w,.35],[q,.35],[(q+w)/2,1]]){N.push(Math.cos(t),.5,Math.sin(t));C.push(l,l,l)}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g};
 const close=[round(3,1),round(3,4),cone(4)],near=[round(1,1),round(1,4),cone(3)],far=[round(0,1),round(0,4),cone(1)],mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),by=new Map();
 for(let i=0;i<n;i++){const x=a[i]*K,z=a[n+i]*K,p=Math.sin(x*.013)*Math.cos(z*.011+x*.004),kind=p>.35?2:(i%2),k=key(x,z,600)+','+kind;if(!by.has(k))by.set(k,[]);by.get(k).push(i)}
 const c=new THREE.Color(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=V(0,1,0);for(const [k,l] of by){const kind=+k.split(',')[2],mk=g=>new THREE.InstancedMesh(g,mat,l.length),A=mk(near[kind]),B=mk(far[kind]),C=mk(close[kind]);let ax=0,az=0;l.forEach((i,j)=>{const x=a[i]*K,z=a[n+i]*K,r=((i*7919)%997)/997,s=((kind===2?1.6:1.35)+r*r*2.1)*(Math.hypot(x-242,z+302)<170?.5:1);ax+=x;az+=z;M.compose(V(x,ground(x,z)*K-.25,z),Q.setFromAxisAngle(Y,r*40),V(s*(1+r*.25),s*(kind===2?1.25:1),s));c.setHSL(.235+((i*31)%89)/89*.085,.30+r*.12,.155+((i*17)%53)/53*.075);for(const o of [A,B,C]){o.setMatrixAt(j,M);o.setColorAt(j,c)}});
  ax/=l.length;az/=l.length;for(const o of [A,B,C])o.computeBoundingSphere();cell(C,ax,az,430);cell(A,ax,az,1050);cells.at(-1).near=430;cell(B,ax,az,5200);cells.at(-1).near=1050}}
export function build(d){piers(d.p);footprints(d.f);boxes(d.b);marinas(d.d);trees(d.t)}
