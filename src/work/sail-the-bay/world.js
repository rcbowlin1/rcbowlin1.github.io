/* The Bay itself: terrain, water, city, piers, trees, wind and tide.
   1 world unit = 1 boat metre. Land is drawn at K (0.4) of real size, so distances are 2.5x shorter than life.
   Axes: +x east, +y up, +z south. Headings are compass radians: forward = (sin h, -cos h). */
import * as THREE from 'three';
import {META,H,B,P,T,C,F,D} from './data.js';
export {THREE,META};
export const V=(x,y,z)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const K=META.K,DEG=Math.PI/180;
export const geo=(lon,lat)=>[(lon-META.lon)*META.mx*K,-(lat-META.lat)*META.my*K];
export const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
document.body.prepend(renderer.domElement);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
export const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1,.4,24000);

/* ---------- data ---------- */
async function unpack(s){const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
const {nx,nz,x0,x1,z0,z1,cx,cz}=META,sx=(nx-1)/(x1-x0),sz=(nz-1)/(z1-z0);
let hgt,flow,shelter;export const pierCells=new Set();
export function bilinear(a,w,h,u,v,off=0){u=clamp(u,0,w-1.001);v=clamp(v,0,h-1.001);const i=u|0,j=v|0,f=u-i,g=v-j,k=off+j*w+i;return lerp(lerp(a[k],a[k+1],f),lerp(a[k+w],a[k+w+1],f),g)}
/* real metres above the sea, negative = depth */
export const ground=(x,z)=>bilinear(hgt,nx,nz,(x-x0)*sx,(z-z0)*sz);
export const depth=(x,z)=>-ground(x,z);
export const onPier=(x,z)=>pierCells.has(Math.round(x/3)*100003+Math.round(z/3));
export const inBounds=(x,z,m=500)=>x>x0+m&&x<x1-m&&z>z0+m&&z<z1-m;

/* ---------- sky and time of day ---------- */
const col=(r,g,b)=>new THREE.Color(r,g,b);
export const U={time:{value:0},sun:{value:V(0,1,0)},top:{value:col()},hor:{value:col()},glow:{value:col()},sunCol:{value:col()},night:{value:0},sea:{value:1},windDir:{value:new THREE.Vector2(1,0)},windKn:{value:15},eye:{value:V(0,0,0)},city:{value:V(1,0,0)},boat:{value:V(0,0,0)}};
const SKY=`uniform vec3 sun,top,hor,glow,sunCol,city;uniform float night;
 vec3 skyColor(vec3 v){float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.7,y),.55));float s=max(dot(v,sun),0.);
  c+=vec3(1.,.60,.28)*night*night*city.z*exp(-y*7.)*pow(max(dot(normalize(v.xz+1e-5),city.xy),0.),10.);return c+glow*(pow(s,5.)*.22*(1.-y*.6)+pow(s,48.)*.35);}
 float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
 float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const TIMES={
 day:{az:264,el:41,top:[.10,.30,.66],hor:[.62,.76,.88],glow:[.9,.8,.6],sun:[1,.95,.84],power:3.3,sky:0xcfe4ff,gnd:0x8a8468,amb:1.75,night:0,exp:.92},
 sunset:{az:256,el:7.5,top:[.10,.17,.40],hor:[.74,.36,.19],glow:[.95,.36,.08],sun:[1,.60,.30],power:3.2,sky:0xb9b6d8,gnd:0x7a5a48,amb:1.05,night:.38,exp:1},
 night:{az:140,el:34,top:[.006,.012,.035],hor:[.055,.062,.095],glow:[.10,.12,.17],sun:[.55,.68,1],power:.42,sky:0x5a6c98,gnd:0x2a2830,amb:.42,night:1,exp:1.25}};
const sunLight=new THREE.DirectionalLight(0xffffff,3),hemi=new THREE.HemisphereLight(0xffffff,0x888888,1);
sunLight.castShadow=true;sunLight.shadow.mapSize.set(1024,1024);sunLight.shadow.bias=-.0008;sunLight.shadow.normalBias=.05;Object.assign(sunLight.shadow.camera,{left:-11,right:11,top:15,bottom:-9,near:1,far:90});
scene.add(sunLight,sunLight.target,hemi);scene.fog=new THREE.FogExp2(0xffffff,.000062);
export function setTime(k){const t=TIMES[k],e=t.el*DEG,a=t.az*DEG;U.sun.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
 U.top.value.setRGB(...t.top);U.hor.value.setRGB(...t.hor);U.glow.value.setRGB(...t.glow);U.sunCol.value.setRGB(...t.sun).multiplyScalar(k==='night'?.25:1);U.night.value=t.night;
 sunLight.color.setRGB(...t.sun);sunLight.intensity=t.power;hemi.color.set(t.sky);hemi.groundColor.set(t.gnd);hemi.intensity=t.amb;scene.fog.color.setRGB(...t.hor);renderer.toneMappingExposure=t.exp;for(const f of nightHooks)f(t.night)}
export const nightHooks=[];
const sky=new THREE.Mesh(new THREE.SphereGeometry(20000,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform float time;${SKY}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=skyColor(v);float s=max(dot(v,sun),0.);
   c+=sunCol*smoothstep(.99985,.99993,s)*9.;
   vec2 st=floor(v.xz/(y+.35)*210.);c+=night*night*step(.9968,h21(st))*h21(st+3.)*smoothstep(.12,.5,y)*.8;
   vec2 p=v.xz/(y+.16)*1.3+vec2(time*.004,time*.001);float f=fb(p*vec2(.7,1.5)+fb(p*2.)*.5),k=smoothstep(.56,.86,f)*smoothstep(.03,.22,y);
   vec3 lit=mix(hor*1.02,vec3(1.)*sunCol*1.02+hor*.18,clamp((f-fb(p*vec2(.7,1.5)+sun.xz*.15+fb(p*2.)*.5))*3.+.7,0.,1.));
   c=mix(c,lit,k*.62*(1.-night*.75));gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);

/* ---------- wind and tide ---------- */
export const wind={from:262*DEG,base:16};
export function setWind(kn){wind.base=kn;U.windKn.value=kn;const d=wind.from+Math.PI;U.windDir.value.set(Math.sin(d),-Math.cos(d))}
/* How much of the sea breeze reaches each spot. The hills upwind block it, the gap at the Golden Gate feeds it. */
function windMap(){shelter=new Float32Array(cx*cz);const ux=Math.sin(wind.from),uz=-Math.cos(wind.from),[gx,gz]=geo(-122.478,37.8199),[bx,bz]=geo(-122.33,37.86);const L=Math.hypot(bx-gx,bz-gz);
 for(let j=0;j<cz;j++)for(let i=0;i<cx;i++){const x=lerp(x0,x1,i/(cx-1)),z=lerp(z0,z1,j/(cz-1));let m=0;for(let d=40;d<2600;d*=1.13)m=Math.max(m,ground(x+ux*d,z+uz*d)*K/(d+70));
  const t=clamp(((x-gx)*(bx-gx)+(z-gz)*(bz-gz))/L/L,-.25,1),off=Math.hypot(x-lerp(gx,bx,t),z-lerp(gz,bz,t)),slot=Math.exp(-((off/(430+t*500))**2));
  shelter[j*cx+i]=lerp(1-.66*smooth(.025,.17,m),1.22,slot*.75)}
 const s=shelter.slice();for(let j=1;j<cz-1;j++)for(let i=1;i<cx-1;i++){let a=0;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++)a+=s[(j+q)*cx+i+p];shelter[j*cx+i]=a/9}}
export function gust(x,z,t){const a=U.windDir.value,p=x*a.x+z*a.y-t*13,q=z*a.x-x*a.y;return Math.sin(p*.011+Math.sin(q*.017)*1.7)*Math.sin(q*.013+Math.sin(p*.006)*2.1)}
/* true wind at a place: {kn, from} */
export function windAt(x,z,t){const s=bilinear(shelter,cx,cz,(x-x0)/(x1-x0)*(cx-1),(z-z0)/(z1-z0)*(cz-1)),g=gust(x,z,t);return{kn:wind.base*s*(1+.17*g),from:wind.from+.10*Math.sin(x*.0011+t*.02)+.05*g,s}}
export const tide={clock:.5,cycle:2700,peak:1.6}; // one full flood and ebb every 45 minutes of play
export function tideNow(){return Math.sin(tide.clock*Math.PI*2)} // + flood, - ebb
export function currentAt(x,z){const u=(x-x0)/(x1-x0)*cx-.5,v=(z-z0)/(z1-z0)*cz-.5,k=tide.peak/100*tideNow()*smooth(2.2,7,depth(x,z));return{x:bilinear(flow,cx,cz,u,v)*k,z:bilinear(flow,cx,cz,u,v,cx*cz)*k}}

/* ---------- waves: the same sum of sines on the CPU (boat) and GPU (water) ---------- */
const WAVES=[[0,52,.20],[.42,33,.15],[-.5,23,.11],[.9,15.5,.062],[-.95,11,.04]].map(([a,l,h])=>({a,k:6.2832/l,h,w:Math.sqrt(9.8*6.2832/l)*.8}));
export function wave(x,z,t){const d=U.windDir.value,damp=U.sea.value*smooth(.5,9,depth(x,z));let y=0;for(const w of WAVES){const c=Math.cos(w.a),s=Math.sin(w.a),ux=d.x*c-d.y*s,uz=d.x*s+d.y*c;y+=w.h*Math.sin((x*ux+z*uz)*w.k-w.w*t+w.a*9)}return y*damp}
const f1=n=>n.toFixed(5),WGLSL=WAVES.map(w=>`{float c=${f1(Math.cos(w.a))},s=${f1(Math.sin(w.a))};vec2 u=vec2(windDir.x*c-windDir.y*s,windDir.x*s+windDir.y*c);float p=dot(q,u)*${f1(w.k)}-${f1(w.w)}*time+${f1(w.a*9)};y+=${f1(w.h)}*sin(p);g+=u*${f1(w.h*w.k)}*cos(p);}`).join('');
function ripples(){const n=256,A=new Float32Array(n*n),w=[];let s=9;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<42;i++){const a=(r()-.5)*2.6,f=3+Math.floor(r()*r()*34);w.push([Math.round(Math.cos(a)*f),Math.round(Math.sin(a)*f),r()*6.28,1/f])}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0;for(const [a,b,p,m] of w)v+=Math.sin((a*x+b*y)/n*6.28319+p)*m;A[y*n+x]=v}
 const d=new Uint8Array(n*n*4),q=(x,y)=>A[((y+n)%n)*n+(x+n)%n];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;d[i]=clamp((q(x+1,y)-q(x-1,y))*190+128,0,255);d[i+1]=clamp((q(x,y+1)-q(x,y-1))*190+128,0,255);d[i+2]=clamp(q(x,y)*60+128,0,255);d[i+3]=255}
 const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
let water;
function makeWater(){const d=new Uint8Array(nx*nz);for(let i=0;i<d.length;i++)d[i]=clamp(-hgt[i]*6,0,255);const dt=new THREE.DataTexture(d,nx,nz,THREE.RedFormat);dt.magFilter=dt.minFilter=THREE.LinearFilter;dt.unpackAlignment=1;dt.needsUpdate=true;
 const A=168,R=[0];let r=2;while(r<19000){R.push(r);r+=Math.max(1.6,r*.055)}const pos=[0,0,0],idx=[];
 for(let j=1;j<R.length;j++)for(let i=0;i<A;i++){const a=(i+j%2*.5)/A*6.28319;pos.push(Math.cos(a)*R[j],0,Math.sin(a)*R[j])}
 for(let i=0;i<A;i++)idx.push(0,1+(i+1)%A,1+i);
 for(let j=1;j<R.length-1;j++)for(let i=0;i<A;i++){const o=j%2,a=1+(j-1)*A+i,b=1+(j-1)*A+(i+1)%A,c=1+j*A+i,e=1+j*A+(i+1)%A;o?idx.push(a,b,e,a,e,c):idx.push(a,b,c,b,e,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
 water=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:Object.assign({rip:{value:ripples()},dep:{value:dt},box:{value:new THREE.Vector4(x0,z0,1/(x1-x0),1/(z1-z0))},fogD:{value:scene.fog.density}},U),
  vertexShader:`uniform float time,sea;uniform vec2 windDir;uniform vec4 box;uniform sampler2D dep;varying vec3 w;varying float dm;
   void main(){vec4 p=modelMatrix*vec4(position,1.);vec2 q=p.xz,g=vec2(0.);float y=0.;dm=texture2D(dep,(q-box.xy)*box.zw).r*42.5;${WGLSL}
    p.y+=y*sea*smoothstep(.5,9.,dm)*(1.-smoothstep(120.,380.,length(position.xz)));w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec3 w;varying float dm;uniform float time,sea,windKn,fogD;uniform vec2 windDir;uniform vec3 eye,boat;uniform sampler2D rip,dep;uniform vec4 box;${SKY}
   void main(){vec3 toE=eye-w;float D=length(toE);vec3 v=toE/D;vec2 q=w.xz,g=vec2(0.);float y=0.;${WGLSL}
    float far=smoothstep(60.,2600.,D);g*=sea*(1.-smoothstep(150.,900.,D));
    vec2 a=windDir,r=vec2(dot(q,a),dot(q,vec2(-a.y,a.x)));
    float p=r.x-time*13.,gu=sin(p*.011+sin(r.y*.017)*1.7)*sin(r.y*.013+sin(p*.006)*2.1);
    vec3 t1=texture2D(rip,r/vec2(31.,47.)-vec2(time*.045,0.)).xyz,t2=texture2D(rip,r.xy/vec2(8.3,12.1)-vec2(time*.12,.01*time)).xyz,t3=texture2D(rip,r/vec2(170.,260.)-vec2(time*.02,0.)).xyz;
    float nr=1.-smoothstep(8.,70.,D);vec3 t4=texture2D(rip,r.yx/vec2(3.1,2.3)-vec2(.03,.16)*time).xyz;
    vec2 n2=((t4.yx-.5)*.34*nr+(t1.xy-.5)*.62+(t2.xy-.5)*.42*(1.-smoothstep(20.,260.,D))+(t3.xy-.5)*.35)*(.32+.034*windKn)*(1.+.32*gu);
    n2=mix(n2,n2*.42,far);g+=vec2(n2.x*a.x-n2.y*a.y,n2.x*a.y+n2.y*a.x);
    vec3 n=normalize(vec3(-g.x,1.,-g.y));float nv=max(dot(n,v),.02),fr=.02+.98*pow(1.-nv,5.);fr=min(fr,mix(.62,.46,far));
    vec3 R=reflect(-v,n);R.y=abs(R.y)+.16;R=normalize(R);
    vec2 uv=(q-box.xy)*box.zw;float d=texture2D(dep,uv).r*42.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)d=30.;
    float lum=mix(1.,.10,smoothstep(.4,1.,night))*mix(1.,.62,smoothstep(0.,.38,night));
    vec3 body=mix(vec3(.105,.225,.180),vec3(.016,.092,.105),smoothstep(1.,24.,d+vn(q*.004)*6.))*lum;
    body+=vec3(.02,.12,.10)*lum*max(0.,y*sea*.9+.08)*(1.-far);
    vec3 c=mix(body,skyColor(R),fr);
    float s=max(dot(R,sun),0.),wide=mix(420.,90.,far);c+=sunCol*(pow(s,wide)*mix(2.6,.75,far)+pow(s,14.)*.05);
    c*=1.-.13*smoothstep(.1,.9,gu);
    float cap=smoothstep(.66,.84,t1.z*.55+t2.z*.28+(y*.42+.14)+vn(q*.05+time*.1)*.12-.02)*smoothstep(11.,24.,windKn*(1.+.25*gu))*smoothstep(2.,8.,d)*(1.-smoothstep(500.,2400.,D)*.8)*smoothstep(.25,.62,vn(q*vec2(1.9,1.9)+time*.4)*.5+vn(q*5.1-time*.3)*.5+smoothstep(60.,300.,D)*.3);
    float shore=smoothstep(2.2,.2,d)*smoothstep(.42,.62,t2.z*.5+vn(q*.22-time*.25)*.5)*.7;
    c=mix(c,(hor*.45+sunCol*.6)*mix(1.,.35,night),clamp(cap*.6+shore,0.,1.));
    float f=1.-exp(-fogD*fogD*D*D);c=mix(c,hor,f);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));water.frustumCulled=false;scene.add(water)}

/* ---------- land: chunks that get finer as you sail closer ---------- */
const N=128,chunks=[];let landMat;const idxFor={};
function gridIndex(n){if(idxFor[n])return idxFor[n];const m=n+3,a=[];for(let j=0;j<m-1;j++)for(let i=0;i<m-1;i++){const p=j*m+i;a.push(p,p+m,p+1,p+1,p+m,p+m+1)}return idxFor[n]=new THREE.BufferAttribute(new Uint16Array(a),1)}
function chunkGeo(c,s){const n=N/s,m=n+3,p=new Float32Array(m*m*3),nr=new Float32Array(m*m*3),uv=new Float32Array(m*m*2);const ao=new Float32Array(m*m);let k=0;const at=(i,j)=>hgt[clamp(j,0,nz-1)*nx+clamp(i,0,nx-1)]*K;
 for(let j=-1;j<=n+1;j++)for(let i=-1;i<=n+1;i++,k++){const a=clamp(c.i+clamp(i,0,n)*s,0,nx-1),b=clamp(c.j+clamp(j,0,n)*s,0,nz-1),edge=i<0||j<0||i>n||j>n;
  p[k*3]=x0+a/sx;p[k*3+1]=at(a,b)-(edge?4+s*3:0);p[k*3+2]=z0+b/sz;
  const e=s>8?4:s>2?2:1,gx=(at(a-e,b)-at(a+e,b))*sx/(2*e),gz=(at(a,b-e)-at(a,b+e))*sz/(2*e),l=Math.hypot(gx,1,gz);nr[k*3]=gx/l;nr[k*3+1]=1/l;nr[k*3+2]=gz/l;{const w=9;ao[k]=clamp(.93+(at(a,b)-(at(a-w,b)+at(a+w,b)+at(a,b-w)+at(a,b+w))/4)*.075,.5,1.16)}uv[k*2]=a/(nx-1);uv[k*2+1]=1-b/(nz-1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('ao',new THREE.BufferAttribute(ao,1));g.setIndex(gridIndex(n));g.computeBoundingSphere();return g}
function makeLand(tex){tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;landMat=new THREE.MeshStandardMaterial({map:tex,roughness:1});
 landMat.onBeforeCompile=s=>{s.uniforms.night=U.night;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp,wn;varying float vA;attribute float ao;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;wn=normal;vA=ao;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 wp,wn;varying float vA;uniform float night;float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
   float bump(vec2 p,float forest){return nn(p*.11)*2.2+nn(p*.31+7.)*mix(.55,1.5,forest)+nn(p*.9)*mix(.14,.62,forest);}float gFor,gRock;`)
  .replace('#include <map_fragment>',`#include <map_fragment>
   vec3 sc=min(diffuseColor.rgb,vec3(.46,.44,.40));float D=length(wp-cameraPosition),nd=1.-smoothstep(500.,3200.,D),d1=nn(wp.xz*.35)*.5+nn(wp.xz*1.3+wp.y)*.3+nn(wp.xz*.09)*.2,d2=nn(wp.xz*.045+3.)*.6+nn(wp.xz*.17)*.4;
   float lum=dot(sc,vec3(.3,.55,.15)),veg=smoothstep(.0,.045,sc.g-max(sc.b,sc.r*.86)),gray=1.-veg;
   gFor=veg*smoothstep(.115,.055,lum);float grass=veg*(1.-gFor);
   vec3 c=sc;c=mix(c,mix(vec3(.036,.062,.024),vec3(.105,.145,.050),d1)*(.75+.5*d2),gFor*.72);
   c=mix(c,sc*mix(vec3(.86,.92,.72),vec3(1.32,1.16,.82),d2)*(.72+.56*d1),grass*.8);c=mix(c,sc*(.80+.40*d1),gray*nd*.7);
   float steep=1.-wn.y;float low=smoothstep(10.,3.,wp.y);gRock=smoothstep(mix(.17,.045,low),mix(.36,.13,low),steep+(d1-.5)*mix(.16,.07,low))*(1.-gFor*.6);float strat=nn(vec2(wp.y*.9+d2*5.,wp.x*.05+wp.z*.05));
   vec3 rk=mix(vec3(.155,.125,.095),vec3(.37,.315,.245),strat*.6+d1*.4);c=mix(c,rk,gRock*.85*smoothstep(-.02,.05,steep-.06));
   float wet=smoothstep(2.6,.7,wp.y+d1*1.4);c=mix(c,mix(vec3(.13,.115,.095),vec3(.30,.27,.22),d1),wet*smoothstep(.03,.12,steep)*.9);
   diffuseColor.rgb=c*vA;`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(D<3600.){float e=.35+D*.0012,b0=bump(wp.xz,gFor),bx=bump(wp.xz+vec2(e,0.),gFor),bz=bump(wp.xz+vec2(0.,e),gFor);vec3 dn=vec3(b0-bx,0.,b0-bz)/e*mix(.16,.62,max(gFor,gRock))*veg*(1.-smoothstep(1500.,3600.,D));dn+=vec3(b0-bx,0.,b0-bz)/e*.5*gRock;normal=normalize(normal+(viewMatrix*vec4(dn,0.)).xyz);}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(night>.05){vec2 c=floor(wp.xz/6.);float l=step(.80,hh(c))*smoothstep(.35,.08,length(fract(wp.xz/6.)-.5));l=mix(l,.026,smoothstep(500.,2600.,length(wp-cameraPosition)));totalEmissiveRadiance+=vec3(1.,.66,.34)*l*gray*night*2.6*smoothstep(.12,.3,diffuseColor.g);}`)};
 for(let j=0;j<nz-1;j+=N)for(let i=0;i<nx-1;i+=N){let m=-99;for(let q=j;q<=Math.min(j+N,nz-1);q++)for(let p=i;p<=Math.min(i+N,nx-1);p++)m=Math.max(m,hgt[q*nx+p]);if(m<0)continue;
  const c={i,j,x:x0+(i+N/2)/sx,z:z0+(j+N/2)/sz,s:0,m:new THREE.Mesh(undefined,landMat)};c.m.matrixAutoUpdate=false;scene.add(c.m);chunks.push(c)}}
const want=(c,x,z)=>{const d=Math.max(Math.abs(c.x-x),Math.abs(c.z-z));return d<820?1:d<1500?2:d<2700?4:d<5200?8:16};
export function updateLand(x,z,budget=2){for(const c of chunks){const s=want(c,x,z);if(s===c.s)continue;if(budget--<=0)return;c.m.geometry?.dispose();c.m.geometry=chunkGeo(c,s);c.s=s}}

const CITY=geo(-122.400,37.791);
/* ---------- start-up and per-frame ---------- */
export async function load(step){const [h,b,p,t,c,f,d]=await Promise.all([H,B,P,T,C,F,D].map(unpack));step(.35);
 const k=nx*nz;hgt=new Float32Array(k);for(let j=0;j<nz;j++){let v=0;for(let i=0;i<nx;i++){const o=j*nx+i;v+=(h[o]|h[k+o]<<8)<<16>>16;hgt[o]=v/4}}
 flow=new Float32Array(new Int8Array(c.buffer));windMap();
 const tex=await new THREE.TextureLoader().loadAsync('land.jpg');step(.6);
 makeLand(tex);updateLand(0,900,1e9);makeWater();step(.75);const i16=a=>new Int16Array(a.buffer,0,a.length>>1);step(.9);return{b:i16(b),p:i16(p),t:i16(t),f:i16(f),d:i16(d)}}
export function frame(t,focus){U.time.value=t;U.eye.value.copy(camera.position);water.position.set(focus.x,0,focus.z);sky.position.copy(camera.position);{const [x,z]=CITY,dx=x-camera.position.x,dz=z-camera.position.z,l=Math.hypot(dx,dz);U.city.value.set(dx/l,dz/l,clamp(1100/(l+500),.12,1)*.55)}
 sunLight.target.position.copy(focus);sunLight.position.copy(focus).addScaledVector(U.sun.value,45)}

