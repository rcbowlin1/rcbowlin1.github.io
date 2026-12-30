/* THE LEDGER: shared engine. Missions import what they need from here and hand back one object:
   { title, intro, controls, spawn, face, yaw, talk, titleCam(t), talkCam(), goal(), mark(), track(), pips(), prompt(),
     foes(), step(dt), draw(dt,t,live), use(), reset(), koText, passHtml(), stats() }   plus optional hooks:
   onGround, waterY, respawn (also runs after cut()), dropCarry, beforeStrike, onSwing, onFoeHurt, onFoeGone, saved, restore, overRail, minEye, debug
   Axes: Y is up, north is -Z. */
import * as THREE from 'three';
import {Water} from 'three/addons/objects/Water.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ContactPass} from './contact.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
const $=id=>document.getElementById(id), V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- 0. Tuning: the numbers that decide how it feels ---------- */
const T={walk:4.2,run:7,trot:6,gallop:11.5,rideAccel:15,crouch:2,carry:5.4,accel:48,airAccel:16,gravity:20,jump:7.6,
  coyote:.13,buffer:.13,step:.42,climb:3.3,climbFast:4.8,mantleReach:1.5,
  boatTime:95,boardTime:3,thiefWalk:3.2,thiefChase:4.9,guardChase:4.3,shoveReach:2.1,shoveStun:1.5,punchReach:1.6,health:6,thiefHealth:6,windup:.46,escapeTime:5,lowerTime:4.5,maxFalls:3};

/* ---------- 1. Helpers ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
document.body.prepend(renderer.domElement);
const canvas=renderer.domElement;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x889aa8);scene.fog=new THREE.Fog(0x889aa8,100,3000);
const camera=new THREE.PerspectiveCamera(62,1,.15,5000);
let seed=1849;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// Plank texture, drawn in code
function plankTexture(){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  for(let i=0;i<4;i++){const l=205+rnd()*45;g.fillStyle=`rgb(${l},${l*.97},${l*.92})`;g.fillRect(0,i*64,256,64);
    for(let k=0;k<26;k++){g.fillStyle=`rgba(60,40,20,${rnd()*.11})`;g.fillRect(rnd()*256-60,i*64+rnd()*62,60+rnd()*170,1.5)}
    g.fillStyle='rgba(35,22,10,.75)';g.fillRect(0,i*64,256,3);g.fillRect((i*97)%256,i*64,3,64)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const planks=plankTexture();
// relief and roof textures. They use their own random numbers, so adding one never moves the scenery
let grain=7;const dice=()=>(grain=(grain*16807)%2147483647)/2147483647;
function drawn(size,color,paint){const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(color)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const plankRelief=drawn(256,false,g=>{for(let i=0;i<4;i++){const l=150+dice()*70;g.fillStyle=`rgb(${l},${l},${l})`;g.fillRect(0,i*64,256,64);for(let k=0;k<60;k++){const v=dice()<.5?40:235;g.fillStyle=`rgba(${v},${v},${v},${.05+dice()*.12})`;g.fillRect(dice()*256-60,i*64+dice()*62,50+dice()*190,1+dice()*1.5)}
  for(const x of [(i*97)%256+7,(i*97)%256-6]){g.fillStyle='rgba(20,20,20,.8)';for(const y of [14,48])g.fillRect(x,i*64+y,3,3)}g.fillStyle='#000';g.fillRect(0,i*64,256,4);g.fillRect((i*97)%256,i*64,3,64)}});
// overlapping rows: split-wood shingles, or clay tiles
const rows=(color,clay)=>drawn(512,color,(g,n)=>{const R=8,h=n/R;for(let r=0;r<R;r++){let x=r%2?-26:0;while(x<n){const w=clay?32:30+dice()*36,l=color?170+dice()*75:120+dice()*60;g.fillStyle=`rgb(${l},${color?l*.96:l},${color?l*.9:l})`;g.fillRect(x,r*h,w-2,h);
    if(clay){const q=g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,'rgba(0,0,0,.55)');q.addColorStop(.5,'rgba(255,255,255,.25)');q.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=q;g.fillRect(x,r*h,w,h)}else for(let k=0;k<5;k++){g.fillStyle=`rgba(40,25,12,${dice()*.2})`;g.fillRect(x+dice()*w,r*h,1.5,h)}
    g.fillStyle='rgba(20,12,6,.8)';g.fillRect(x+w-2,r*h,2,h);x+=w}
  const q=g.createLinearGradient(0,r*h,0,r*h+h);if(color){q.addColorStop(0,'rgba(20,12,6,.1)');q.addColorStop(.78,'rgba(20,12,6,0)');q.addColorStop(1,'rgba(20,12,6,.75)')}else{q.addColorStop(0,'rgba(0,0,0,.75)');q.addColorStop(.9,'rgba(0,0,0,0)');q.addColorStop(.93,'#000');q.addColorStop(1,'#000')}g.fillStyle=q;g.fillRect(0,r*h,n,h)}});
const plaster=drawn(256,false,(g,n)=>{g.fillStyle='#888';g.fillRect(0,0,n,n);for(let i=0;i<900;i++){const v=dice()<.5?0:255,r=2+dice()*9;g.fillStyle=`rgba(${v},${v},${v},.06)`;g.beginPath();g.arc(dice()*n,dice()*n,r,0,7);g.fill()}});
const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.95,flatShading:true,...(o.map===planks?{bumpMap:plankRelief,bumpScale:2.2}:{}),...o});
const M={deck:mat(0xe3cfa8,{map:planks}),wood:mat(0xa9805a,{map:planks}),pale:mat(0xe9cf9a,{map:planks}),
  hull:mat(0x2a3036,{map:planks,flatShading:false}),hull2:mat(0x7c5a40,{map:planks}),brownHull:mat(0x5e3527,{map:planks,flatShading:false}),greenHull:mat(0x2c4a3f,{map:planks,flatShading:false}),ochre2:mat(0xd6a552,{flatShading:false}),
  band:mat(0xf4efe2,{flatShading:false}),copper:mat(0x6b9c84,{flatShading:false,roughness:.6,metalness:.25}),mast:mat(0xc79a62,{flatShading:false}),rope:mat(0x57483a),ratline:mat(0xf0dfb0),sail:mat(0xf6efdc,{flatShading:false}),
  canvas:mat(0xf6efdc,{flatShading:false,side:THREE.DoubleSide}),cloth:mat(0xffffff),red:mat(0xc93a26),iron:mat(0x2b3034),glass:mat(0x20303c,{roughness:.2,metalness:.4}),
  tent:mat(0xf3ead5),roof:mat(0x8a4b38),blue:mat(0x7fa3b5),ochre:mat(0xd9a650),oak:mat(0x4f6f3a),shack:mat(0xb09a7a,{map:planks}),adobe:mat(0xeadbbd,{bumpMap:plaster,bumpScale:3}),tile:mat(0xe08a62,{map:rows(true,true),bumpMap:rows(false,true),bumpScale:4}),shingle:mat(0xb08b68,{map:rows(true,false),bumpMap:rows(false,false),bumpScale:3.5}),scrub:mat(0x74834a),varnish:mat(0x8a4f2a,{map:planks}),brass:mat(0xe0a83c,{roughness:.35,metalness:.7})};
// smooth value noise, used by the terrain
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
function noise2(x,y){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
const fbm=(x,y)=>noise2(x,y)*.55+noise2(x*2.1,y*2.1)*.28+noise2(x*4.3,y*4.3)*.17;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

// Static geometry is collected per material and merged, to keep draw calls low
let bins=new Map();const DETAIL=new Set([M.rope,M.ratline,M.iron,M.brass,M.glass,M.scrub,M.oak,M.deck,M.cloth]);camera.layers.enable(1);
function put(m,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  // a wooden roof: boards on the two gable ends, shingles on the slopes
  if(geo.userData.gable&&m!==M.tent&&m!==M.sail&&m!==M.canvas){const {w,d}=geo.userData,b=new THREE.PlaneGeometry(w,d);b.rotateX(Math.PI/2);put(m===M.wood?M.varnish:m,b,x,y,z,rx,ry,rz)}
  if(geo.userData.gable&&m===M.wood)return[[0,6,M.wood],[6,18,M.shingle]].forEach(([a,b,q])=>{const g=new THREE.BufferGeometry();for(const k of ['position','normal','uv']){const s=geo.attributes[k];g.setAttribute(k,new THREE.BufferAttribute(s.array.slice(a*s.itemSize,b*s.itemSize),s.itemSize))}put(q,g,x,y,z,rx,ry,rz)});
  const g=geo.index?geo.toNonIndexed():geo;
  g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(1,1,1)));
  if(!bins.has(m))bins.set(m,[]);bins.get(m).push(g)}
function merge(list){
  const out=new THREE.BufferGeometry();
  for(const [k,n] of [['position',3],['normal',3],['uv',2]]){
    const a=new Float32Array(list.reduce((s,g)=>s+g.attributes.position.count*n,0));let o=0;
    for(const g of list){a.set(g.attributes[k].array,o);o+=g.attributes.position.count*n}
    out.setAttribute(k,new THREE.BufferAttribute(a,n))}
  return out}
// run a builder and get its geometry back as [material, merged geometry] pairs instead of adding it to the scene
function collect(build){const keep=bins;bins=new Map();build();const out=[...bins].map(([m,l])=>[m,merge(l)]);bins=keep;return out}
function flush(){for(const [m,l] of bins){const o=new THREE.Mesh(merge(l),m);o.castShadow=o.receiveShadow=true;if(DETAIL.has(m))o.layers.set(1);scene.add(o)}bins.clear()}

// Box whose plank texture keeps one scale at any size
function boxGeo(w,h,d){
  const g=new THREE.BoxGeometry(w,h,d).toNonIndexed(),p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));
    if(ny>.5)w>=d?u.setXY(i,x/3,z/1.3):u.setXY(i,z/3,x/1.3);else if(nx>.5)u.setXY(i,z/3,y/1.3);else u.setXY(i,x/3,y/1.3)}
  return g}
const cols=[],ramps=[],nets=[];
// solid box = something to see and stand on. o: {ship, beam, nocam, hide, ghost}
function solid(m,x0,x1,y0,y1,z0,z1,o={}){
  if(!o.hide)put(m,boxGeo(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  if(!o.ghost)cols.push({x0,x1,y0,y1,z0,z1,ship:o.ship??0,beam:!!o.beam,nocam:!!o.nocam})}
function rod(m,a,b,r,r2=r,sides=5){
  const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r2,r,d.length(),sides).toNonIndexed();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));
  const c=a.clone().add(b).multiplyScalar(.5);put(m,g,c.x,c.y,c.z)}

/* ---------- 2. Props and terrain ---------- */
let mission=null;
// Flags are drawn in code and rippled in the loop. The US flag carried 29 stars until July 4, 1848, then 30
const flags=[];
function flag(kind,x,y,z){
  const c=document.createElement('canvas');c.width=192;c.height=112;const g=c.getContext('2d'),R=(f,a,b,w,h)=>{g.fillStyle=f;g.fillRect(a,b,w,h)};
  if(kind.startsWith('us')){for(let i=0;i<13;i++)R(i%2?'#fff':'#b5282e',0,i*8.62,192,8.7);R('#25396e',0,0,82,60);g.fillStyle='#fff';if(kind==='us29'){[8,7,7,7].forEach((n,j)=>{for(let i=0;i<n;i++){g.beginPath();g.arc(41+(i-(n-1)/2)*9.6,9+j*14,2.7,0,7);g.fill()}})}else if(kind==='us31'){[7,6,6,6,6].forEach((n,j)=>{for(let i=0;i<n;i++){g.beginPath();g.arc(41+(i-(n-1)/2)*11.4,8+j*11,2.7,0,7);g.fill()}})}else for(let i=0;i<30;i++){g.beginPath();g.arc(9+(i%6)*13,8+Math.floor(i/6)*11,2.7,0,7);g.fill()}}
  else if(kind==='fr'){R('#2a4a9a',0,0,64,112);R('#fff',64,0,64,112);R('#c8312f',128,0,64,112)}
  else{R('#fff',0,0,192,56);R('#c8312f',0,56,192,56);R('#2a4a9a',0,0,64,56);g.fillStyle='#fff';g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?8:19;g.lineTo(32+Math.cos(a)*q,28+Math.sin(a)*q)}g.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const geo=new THREE.PlaneGeometry(2.1,1.2,12,1);geo.translate(1.05,0,0);const o=new THREE.Mesh(geo,mat(0xffffff,{map:t,side:THREE.DoubleSide,flatShading:false}));
  o.position.set(x,y-.3,z);o.rotation.y=.9;o.castShadow=true;scene.add(o);return o}
// name and home port on the stern
function nameBoard(text,port,x,y,z,ry){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#23282d';g.fillRect(0,0,512,128);g.fillStyle='#ecc873';g.textAlign='center';g.font='bold 56px Georgia,serif';g.fillText(text,256,62,490);g.font='34px Georgia,serif';g.fillText(port,256,108,490);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const o=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.85),mat(0xffffff,{map:t}));o.position.set(x,y,z);o.rotation.y=ry;scene.add(o);return o}
const barrel=(x,y,z,i)=>{put(M.wood,new THREE.LatheGeometry([[0,0],[.29,0],[.36,.24],[.385,.48],[.36,.72],[.29,.95],[.27,.93],[0,.91]].map(p=>new THREE.Vector2(...p)),14),x,y,z);for(const [h,q] of [[.1,.335],[.3,.38],[.65,.38],[.85,.335]])put(M.iron,new THREE.CylinderGeometry(q,q,.055,14,1,true),x,y+h,z);cols.push({x0:x-.33,x1:x+.33,y0:y,y1:y+.95,z0:z-.33,z1:z+.33,ship:i,nocam:true})};
const crateBox=(x,y,z,s,i)=>{solid(M.pale,x-s/2,x+s/2,y,y+s,z-s/2,z+s/2,{ship:i,nocam:true});const h=s/2,t=s*.09;for(const a of [-1,1])for(const b of [-1,1]){put(M.shack,boxGeo(t,s,t),x+a*h,y+h,z+b*h);put(M.shack,boxGeo(s+t,t,t),x,y+h+a*h*.97,z+b*h);put(M.shack,boxGeo(t,t,s+t),x+b*h,y+h+a*h*.97,z)}};
function gable(w,h,d){const a=w/2,b=d/2,t=[[-a,0,b],[a,0,b],[0,h,b],[a,0,-b],[-a,0,-b],[0,h,-b],[a,0,b],[a,0,-b],[0,h,-b],[a,0,b],[0,h,-b],[0,h,b],[-a,0,-b],[-a,0,b],[0,h,b],[-a,0,-b],[0,h,b],[0,h,-b]],g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(t.flat(),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t.flatMap((p,i)=>i<6?[p[0]/3,p[1]/1.3]:[p[2]/2.6,p[1]/h*Math.hypot(a,h)/2.6]),2));g.computeVertexNormals();Object.assign(g.userData,{gable:true,w,d});return g}
const tint=new THREE.Color(); // colour of the vertex being shaded in grid()
const landMat=new THREE.MeshStandardMaterial({color:0xe2e2e2,vertexColors:true,roughness:1});
// ground detail, worked out per pixel near the camera: patches, grit and pebbles on dirt, blades of light and dark on grass
landMat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGround;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGround=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vGround;
float gH(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+1.),f.x),f.y);}
float gF(vec2 p){return gN(p)*.6+gN(p*2.3+5.)*.4;}
float gPeb(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float r=gH(i+7.);vec2 o=(vec2(gH(i+1.),gH(i+3.))-.5)*.5;return r>.7?1.-smoothstep(.06+r*.1,.12+r*.12,length((f-o)*vec2(1.,.8+r*.5))):0.;}
float gClose,gGreen;`).replace('#include <color_fragment>',`#include <color_fragment>
{float d=length(vGround-cameraPosition);gClose=smoothstep(60.,5.,d);float mid=smoothstep(300.,30.,d);vec2 p=vGround.xz;gGreen=smoothstep(-.02,.1,diffuseColor.g-diffuseColor.r);
 float k=1.+mid*(gF(p*.33)-.5)*.42+gClose*(gF(p*2.4)-.5)*.34;
 // each detail fades out before it gets smaller than two screen pixels, or it turns into flickering grain
 vec2 fw=fwidth(p);float w=max(fw.x,fw.y);
 float grit=(gN(p*17.)-.5)*.24*smoothstep(.5,.15,w*17.)+(gN(p*41.)-.5)*.1*smoothstep(.5,.15,w*41.),blades=(gN(p*5.)-.5)*.2*smoothstep(.5,.15,w*5.)+(gN(vec2(p.x*20.+gN(p*3.)*4.,p.y*8.))-.5)*.26*smoothstep(.5,.15,w*20.);
 k+=gClose*mix(grit,blades,gGreen);float peb=max(gPeb(p*2.7)*smoothstep(.3,.1,w*2.7),gPeb(p*6.1+4.)*smoothstep(.3,.1,w*6.1))*(1.-gGreen)*gClose;
 diffuseColor.rgb*=k;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.32+vec3(.012),peb*.8);}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(gClose>.01){vec2 p=vGround.xz*3.1;float e=.18,h=gF(p);vec2 g=vec2(gF(p+vec2(e,0.))-h,gF(p+vec2(0.,e))-h)/e;normal=normalize(normal-gClose*smoothstep(.6,.2,max(fwidth(p.x),fwidth(p.y)))*(.3-.12*gGreen)*(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);}`)};
function surface(pos,idx,col){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const o=new THREE.Mesh(g,landMat);scene.add(o);return o}
const grid=(nx,ny,at,shade)=>{const pos=[],col=[],idx=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const p=at(i/nx,j/ny);pos.push(...p);shade(p,i/nx,j/ny);col.push(tint.r,tint.g,tint.b)}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;idx.push(a,c,b,b,c,d)}return surface(pos,idx,col)};
// sky: gradient, sun and drifting cloud in one shader. It also lights the scene and shows in the water
const SUN=V(.55,.5,-.67).normalize(),FOGC=new THREE.Color(0xbfd9e6);
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:0},sun:{value:SUN},hor:{value:FOGC},top:{value:new THREE.Color(.12,.36,.72)},glow:{value:new THREE.Color(1,.82,.5)},dark:{value:new THREE.Color(.62,.71,.8)},lite:{value:new THREE.Color(1.05,1.02,.97)},disc:{value:6},stars:{value:0}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform float t;uniform vec3 sun,hor,top,glow,dark,lite;uniform float disc,stars;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);
   vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.62));
   float s=max(dot(v,sun),0.);c+=glow*(pow(s,6.)*.16+pow(s,60.)*.3)+vec3(1.,.93,.75)*smoothstep(.9992,.9996,s)*disc;
   vec2 st=floor(v.xz/(y+.3)*170.);c+=stars*step(.9965,h(st))*h(st+3.)*smoothstep(.15,.5,y);
   vec2 p=v.xz/(y+.12)*1.15+vec2(t*.006,t*.002);float f=fb(p),k=smoothstep(.5,.74,f)*smoothstep(.02,.16,y);
   float lit=clamp((f-fb(p+sun.xz*.16))*2.6+.72,0.,1.);c=mix(c,mix(dark,lite,lit),k*.92);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(4000,40,20),skyMat);sky.frustumCulled=false;scene.add(sky);
const hemi=new THREE.HemisphereLight(0xcfe6f5,0x8a7a5c,.75);scene.add(hemi);
// time of day: sky colours, fog, sun and ambient light in one call. A mission can call it again to move from day to night
const seaTint=new THREE.Color(0x1a7f96),seaSun=new THREE.Color(0xfff0cf);
function atmosphere(a={}){const u=skyMat.uniforms;for(const k of ['top','glow','dark','lite'])if(a[k])u[k].value.setRGB(...a[k]);for(const k of ['disc','stars'])if(k in a)u[k].value=a[k];
  const f=new THREE.Color(a.fog??0xbfd9e6);u.hor.value.copy(a.horizon?new THREE.Color(...a.horizon):f);scene.background=f;scene.fog=new THREE.Fog(f,a.near??140,a.far??4300);
  if(a.sunDir)SUN.set(...a.sunDir).normalize();sun.color.set(a.sun??0xfff0d2);sun.intensity=a.sunPower??3.1;hemi.color.set(a.above??0xcfe6f5);hemi.groundColor.set(a.below??0x8a7a5c);hemi.intensity=a.ambient??.75;
  if(!a.baked){const s2=new THREE.Scene();s2.add(new THREE.Mesh(new THREE.SphereGeometry(40,24,12),skyMat));a.baked=new THREE.PMREMGenerator(renderer).fromScene(s2).texture}scene.environment=a.baked;scene.environmentIntensity=a.env??.62;renderer.toneMappingExposure=a.exposure??1;seaTint.set(a.sea??0x1a7f96);seaSun.set(a.seaSun??0xfff0cf)}
// water: planar reflections over a ripple map built from tiling sine waves
function rippleMap(){const n=256,H=new Float32Array(n*n),w=[];for(let i=0;i<34;i++){const a=rnd()*6.28,f=2+Math.floor(rnd()*rnd()*26);w.push([Math.round(Math.cos(a)*f),Math.round(Math.sin(a)*f),rnd()*6.28,1/(f*.9)])}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0;for(const [a,b,p,m] of w)v+=Math.sin((a*x+b*y)/n*6.28319+p)*m;H[y*n+x]=v}
  const d=new Uint8Array(n*n*4),q=(x,y)=>H[((y+n)%n)*n+(x+n)%n];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=V((q(x-1,y)-q(x+1,y))*3.2,(q(x,y-1)-q(x,y+1))*3.2,1).normalize(),i=(y*n+x)*4;d[i]=v.x*127+128;d[i+1]=v.y*127+128;d[i+2]=v.z*127+128;d[i+3]=255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
function makeWater(){const water=new Water(new THREE.PlaneGeometry(9000,9000),{textureWidth:512,textureHeight:512,waterNormals:rippleMap(),sunDirection:SUN,sunColor:0xfff0cf,waterColor:0x1a7f96,distortionScale:1.1,fog:true});
water.rotation.x=-Math.PI/2;water.material.uniforms.size.value=2.2;water.material.uniforms.waterColor.value=seaTint;water.material.uniforms.sunColor.value=seaSun;water.material.fragmentShader=water.material.fragmentShader.replace('rf0 = 0.3','rf0 = 0.05');scene.add(water);
const mirror=water.onBeforeRender;water.onBeforeRender=(...a)=>{if(quality>0||frames%3===0)mirror(...a)};return water}
let frames=0;
function skyMove(t){skyMat.uniforms.t.value=t;sky.position.set(camera.position.x,0,camera.position.z);
  for(const f of flags){const p=f.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin(x*3.4-t*6)*.13*x/1.5)}p.needsUpdate=true}}
const sun=new THREE.DirectionalLight(0xfff0d2,3.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;
Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:120});scene.add(sun,sun.target);

/* ---------- 3. People ---------- */
// a person is nine merged meshes (trunk, and two parts per limb) that share one vertex-coloured material
const bodyMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78});
function bake(g){for(const c of [...g.children])if(!c.isMesh)bake(c);const parts=g.children.filter(c=>c.isMesh);if(!parts.length)return;
  const list=parts.map(o=>{o.updateMatrix();const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrix);g.remove(o);return[q,o.material.color]}),out=merge(list.map(l=>l[0])),col=[];
  for(const [q,c] of list)for(let i=0;i<q.attributes.position.count;i++)col.push(c.r,c.g,c.b);out.setAttribute('color',new THREE.Float32BufferAttribute(col,3));const o=new THREE.Mesh(out,bodyMat);o.castShadow=true;g.add(o)}
const skinMat=(c,r=.75)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const POSED={fists:1,jabL:1,jabR:1,hook:1,block:1,windup:1,punch:1,hit:1};
function person({coat,shirt=0xf3ead6,pants,hat,brim=.3,skin=0xb9835a,sash,scarf,hair=0x20150f,tash=false,skirt}){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);
  const part=(geo,c,x,y,z,to=b)=>{const o=new THREE.Mesh(geo,skinMat(c));o.position.set(x,y,z);o.castShadow=true;to.add(o);return o};
  const turned=(pts,n=20)=>{const up=pts.reduce((s,p,i)=>s+(i?(p[0]+pts[i-1][0])*(p[1]-pts[i-1][1]):0),0)>=0;return new THREE.LatheGeometry((up?pts:[...pts].reverse()).map(p=>new THREE.Vector2(...p)),n)}; // seen from outside whichever way the outline runs
  part(turned([[.17,.86],[.185,.98],[.215,1.14],[.235,1.28],[.22,1.37],[.15,1.435],[.06,1.46]]),coat,0,0,0).scale.z=.68;       // jacket
  part(turned([[.05,.9],[.075,1.1],[.1,1.3],[.05,1.42]]),shirt,0,0,-.112).scale.z=.72;                                            // shirt front
  part(turned([[.165,.79],[.19,.84],[.19,.92],[.17,.96]]),sash??pants,0,0,0).scale.z=.74;
  part(new THREE.SphereGeometry(.17,16,10),pants,0,.8,0).scale.set(1,.7,.75);
  part(new THREE.CylinderGeometry(.055,.065,.12,10),skin,0,1.47,0);if(scarf){const s=part(new THREE.TorusGeometry(.078,.034,8,16),scarf,0,1.445,-.01);s.rotation.x=Math.PI/2}
  part(new THREE.SphereGeometry(.13,20,14),skin,0,1.61,-.005).scale.set(.88,1.1,.96);part(new THREE.SphereGeometry(.135,18,12),hair,0,1.635,.022).scale.set(.93,1,.92);
  part(new THREE.SphereGeometry(.024,8,6),skin,0,1.6,-.133).scale.set(.8,1.2,1);for(const s of [-1,1]){part(new THREE.SphereGeometry(.013,8,6),0x15100c,s*.043,1.632,-.112);part(new THREE.CapsuleGeometry(.008,.03,2,5),hair,s*.043,1.662,-.114).rotation.z=Math.PI/2;part(new THREE.SphereGeometry(.026,8,6),skin,s*.115,1.61,.005)}
  if(tash)part(new THREE.CapsuleGeometry(.013,.055,3,6),hair,0,1.565,-.12).rotation.z=Math.PI/2;
  if(hat!=null){
  part(turned(brim>.2?[[0,.155],[.085,.15],[.108,.12],[.122,.012],[brim*.8,0],[brim,.022],[brim,.008],[.12,-.012]]:[[0,.14],[.08,.125],[.125,.07],[.142,0],[.146,-.045],[.128,-.05]]),hat,0,1.7,.01).rotation.x=.06;
  if(brim>.2)part(new THREE.CylinderGeometry(.121,.125,.03,18),sash??0x15100c,0,1.725,.01);
  }else part(new THREE.SphereGeometry(.07,10,8),hair,0,1.66,.13);
  if(skirt!=null){part(turned([[.17,.97],[.23,.75],[.31,.35],[.36,.07],[.3,.06]]),skirt,0,0,0);part(turned([[.27,1.12],[.25,1.3],[.17,1.43],[.07,1.47]]),scarf??skirt,0,0,.01).scale.z=.75}
  const limb=(x,y,len,r,c,foot)=>{const u=new THREE.Group();u.position.set(x,y,0);b.add(u);part(new THREE.CapsuleGeometry(r,len-r*.6,5,12),c,0,-len/2,0,u);
    const k=new THREE.Group();k.position.y=-len;u.add(k);part(new THREE.CapsuleGeometry(r*.84,len-r*.9,5,12),foot?0x2b1d14:c,0,-len/2+.01,0,k);
    if(foot)part(new THREE.CapsuleGeometry(.056,.15,4,10),0x2b1d14,0,-len+.005,-.06,k).rotation.x=Math.PI/2;else part(new THREE.SphereGeometry(.052,10,8),skin,0,-len-.02,0,k).scale.set(.8,1.25,1);return{u,k}};
  const me={g,b,phase:0,armL:limb(-.255,1.36,.28,.062,coat),armR:limb(.255,1.36,.28,.062,coat),legL:limb(-.095,.82,.38,.085,pants,1),legR:limb(.095,.82,.38,.085,pants,1)};bake(g);return me}
// pose: 'ground' | 'air' | 'climb' | 'sit'. Poses blend, so changes of state never snap
function animate(p,pose,speed,dt,crouch=false,carry=false){
  p.phase+=speed*dt*(pose==='climb'?2.4:1.75);const s=Math.sin(p.phase),c=Math.cos(p.phase),a=Math.min(1,speed/5.5);
  let q; // [armL,elbowL,armR,elbowR,legL,kneeL,legR,kneeR,lean,drop]
  if(pose==='climb')q=[2.5+s*.4,.5-s*.4,2.5-s*.4,.5+s*.4,.75-s*.55,-1.1+s*.5,.75+s*.55,-1.1-s*.5,-.05,0];
  else if(POSED[pose]){const b=Math.sin(p.phase)*.45*a; // fighting stance, legs still step
    q=[.75,1.95,.95,1.85,.35+b,-.45,-.3-b,-.4,-.14,-.07,.35];
    if(pose==='jabL'){q[0]=1.6;q[1]=.05;q[10]=-.55}if(pose==='jabR'){q[2]=1.6;q[3]=.05;q[10]=.65}if(pose==='hook'){q[2]=1.75;q[3]=.75;q[10]=1.15;q[8]=-.3}
    if(pose==='block'){q[0]=1.5;q[1]=2.1;q[2]=1.5;q[3]=2.1;q[8]=-.24;q[10]=0}if(pose==='windup'){q[2]=-.75;q[3]=2;q[0]=1.3;q[1]=1;q[10]=-.75}if(pose==='punch'){q[2]=1.65;q[3]=.1;q[10]=.8;q[8]=-.32}
    if(pose==='hit'){q[0]=.3;q[2]=.2;q[8]=.38;q[10]=.4}}
  else if(pose==='out')q=[2.7,.3,2.2,.6,.15,-.2,.05,-.5,1.5,.2];
  else if(pose==='shove')q=[1.6,.05,1.6,.05,.5,-.4,-.5,-.3,-.38,-.05];
  else if(pose==='down')q=[2.2,.5,-1.2,.9,.7,-.9,.2,-1.3,.95,-.38];
  else if(pose==='air')q=[1.1,.6,-.9,.6,.8,-.9,-.35,-.6,-.12,0];
  else if(pose==='sit')q=[.8+s*.4,.5,.8+s*.4,.5,1.45,-1.3,1.45,-1.3,0,-.4];
  else q=[-s*.85*a,.25+a*.8,s*.85*a,.25+a*.8,s*.95*a,-(.1+Math.max(0,c)*1.15*a),-s*.95*a,-(.1+Math.max(0,-c)*1.15*a),-.16*a,Math.abs(c)*.05*a-.03*a];
  if(crouch&&pose==='ground'){q[4]+=.95;q[6]+=.95;q[5]-=1.55;q[7]-=1.55;q[8]-=.45;q[9]-=.27}
  if(carry){q[0]=2.75;q[1]=.35;q[2]=2.75;q[3]=.35}
  if(pose==='ride')q=[.75,.75,.75,.75,1.15,-1.25,1.15,-1.25,-.03*a,Math.abs(s)*.05*a];
  const k=1-Math.exp(-(POSED[pose]?30:16)*dt);p.b.rotation.y+=((q[10]||0)-p.b.rotation.y)*k;const e=(o,v)=>o.rotation.x+=(v-o.rotation.x)*k;
  e(p.armL.u,q[0]);e(p.armL.k,q[1]);e(p.armR.u,q[2]);e(p.armR.k,q[3]);e(p.legL.u,q[4]);e(p.legL.k,q[5]);e(p.legR.u,q[6]);e(p.legR.k,q[7]);e(p.b,q[8]);p.b.position.y+=(q[9]-p.b.position.y)*k}
const tomas=person({coat:0x1f4e6b,pants:0x5a4630,hat:0x1d1814,brim:.34,sash:0xc93a26,scarf:0xf0c24f});
const mateo=person({coat:0xf0ead8,pants:0x2f4a66,hat:0xc93a26,brim:.17,sash:0x3b2a1c,scarf:0x2b4f78,tash:true});
scene.add(tomas.g,mateo.g);
/* ---------- 4. Physics and climbing ---------- */
const R=.3,FOOT=.26;
const hits=(x,y,z,h,c)=>x+R>c.x0+1e-4&&x-R<c.x1-1e-4&&z+R>c.z0+1e-4&&z-R<c.z1-1e-4&&y+.02<c.y1&&y+h>c.y0;
const blocked=(x,y,z,h)=>cols.some(c=>hits(x,y,z,h,c));
let under=null; // what support() found
function support(x,z,y){let best=-99;under=null;
  for(const c of cols)if(c.y1<=y+.05&&c.y1>best&&x+FOOT>c.x0&&x-FOOT<c.x1&&z+FOOT>c.z0&&z-FOOT<c.z1){best=c.y1;under=c}
  for(const r of ramps)if(x+FOOT>r.x0&&x-FOOT<r.x1&&z>r.z0&&z<r.z1){const h=lerp(r.ya,r.yb,(z-r.z0)/(r.z1-r.z0));if(h<=y+T.step&&h>best){best=h;under=r}}
  return best}
const body=(x,y,z)=>({p:V(x,y,z),v:V(0,0,0),h:1.7,ground:true,on:null,hit:null,hx:0,hz:0});
function moveBody(b,dt,guard=false){
  b.hit=null;
  for(const ax of ['x','z']){const d=b.v[ax]*dt;if(!d)continue;const old=b.p[ax];b.p[ax]+=d;
    for(const c of cols)if(hits(b.p.x,b.p.y,b.p.z,b.h,c)){
      if(b.ground&&c.y1-b.p.y<=T.step&&!blocked(b.p.x,c.y1,b.p.z,b.h)){b.p.y=c.y1;continue}
      const to=d>0?c[ax+'0']-R:c[ax+'1']+R;if(Math.abs(to-old)>.5)continue; // already overlapping it: let him walk out, never throw him to its far end
      b.p[ax]=to;b.v[ax]=0;b.hit=c;b.hx=ax==='x'?Math.sign(d):0;b.hz=ax==='z'?Math.sign(d):0}
    if(guard&&b.ground&&support(b.p.x,b.p.z,b.p.y)<b.p.y-.5){b.p[ax]=old;b.v[ax]=0}}
  let ny=b.p.y+b.v.y*dt;
  if(b.v.y>0&&blocked(b.p.x,ny,b.p.z,b.h)){b.v.y=0;ny=b.p.y}
  const s=support(b.p.x,b.p.z,b.p.y);
  if(b.v.y<=0&&(ny<=s||(b.ground&&ny-s<.36))){b.p.y=s;b.impact=b.ground?0:-b.v.y;b.v.y=0;b.ground=true;b.on=under}
  else{b.p.y=ny;b.ground=false;b.impact=0}}

const P=body(0,2,8.5);
Object.assign(P,{mode:'move',face:0,coyote:0,jumpBuf:0,stun:0,cool:0,settle:false,push:0,bucket:false,lower:0,lowering:false,best:0,atk:0,atkBuf:0,combo:0,lastAtk:-9,landed:true,block:false,hp:T.health,calm:9,fought:0,crouch:false,carry:false,ship:0,high:false});
// Where the player is relative to a net: s up it, u across it, d out from it
function onNet(n){const s=(P.p.y-n.a.y)/(n.b.y-n.a.y),q=n.a.clone().lerp(n.b,s),r=P.p.clone().sub(q);return{s,u:r.dot(n.side),d:r.dot(n.n),w:lerp(n.w0,n.w1,clamp(s,0,1))/2}}
function findNet(air){for(const n of nets){if(air&&n.noCatch)continue;const k=onNet(n);if(k.s<-.12||k.s>(air?.99:.85)||Math.abs(k.u)>k.w+.3||k.d<-.45||k.d>(air?.95:1.1))continue;
  if(!air&&-(n.n.x*-Math.sin(P.face)+n.n.z*-Math.cos(P.face))<.25)continue;return n}return null}
function grab(n){const k=onNet(n);P.mode='climb';P.net=n;P.s=clamp(k.s,.02,.97);P.u=clamp(k.u,-k.w+.25,k.w-.25);P.from=P.p.clone();P.blend=0;P.v.set(0,0,0);P.crouch=false;P.h=1.7;P.hang=!P.ground&&k.s>.8;sound('rope')}
function mantle(to){P.mode='mantle';P.from=P.p.clone();P.to=to;P.t=0;P.dur=.24+.14*Math.max(0,to.y-P.p.y);P.v.set(0,0,0);sound('rope')}
const on=a=>keys[a]?1:0;
function wish(){let x=on('KeyD')-on('KeyA'),z=on('KeyW')-on('KeyS');const l=Math.hypot(x,z)||1;return{x:x/l,z:z/l}}

function stepPlayer(dt){
  P.cool-=dt;P.jumpBuf-=dt;P.stun-=dt;P.push-=dt;stepFight(dt);
  if(P.mode==='mantle'){P.t+=dt/P.dur;const k=clamp(P.t,0,1),e=k*k*(3-2*k);
    P.p.set(lerp(P.from.x,P.to.x,clamp(e*1.7-.7,0,1)),lerp(P.from.y,P.to.y,clamp(e*1.45,0,1)),lerp(P.from.z,P.to.z,clamp(e*1.7-.7,0,1)));
    if(k>=1){P.mode='move';P.ground=true;P.v.set(0,0,0)}return}
  const w=wish();
  if(P.settle){if(w.z<0)w.z=0;else P.settle=false}
  if(P.mode==='climb')return stepClimb(dt,w);
  // crouch, unless something overhead stops Tomás standing
  P.crouch=!P.riding&&(!!keys.KeyC||(P.crouch&&blocked(P.p.x,P.p.y,P.p.z,1.7)));P.h=P.crouch?1.15:P.riding?2.3:1.7;
  const fx=-Math.sin(cam.yaw),fz=-Math.cos(cam.yaw);let wx=fx*w.z-fz*w.x,wz=fz*w.z+fx*w.x;
  let sp=P.crouch?T.crouch:keys.ShiftLeft||keys.ShiftRight?(P.carry?T.carry:T.run):T.walk;if(P.riding)sp=keys.ShiftLeft||keys.ShiftRight?T.gallop:T.trot;if(P.stun>0)sp*=.25;if(P.lowering)sp=0;if(P.atk>0)sp*=.3;if(P.block&&!P.carry&&!P.riding)sp=Math.min(sp,1.9);
  // yardarm assist: moving along it, drift is damped and Tomás is eased to its centre line
  if(P.ground&&P.on?.beam&&Math.abs(wz)>.75){P.p.x+=((P.on.x0+P.on.x1)/2-P.p.x)*Math.min(1,7*dt);wx*=.15}
  const a=(P.riding?T.rideAccel:P.ground?T.accel:T.airAccel)*dt,dx=wx*sp-P.v.x,dz=wz*sp-P.v.z,l=Math.hypot(dx,dz);
  if(l>0&&(P.ground||w.x||w.z)){const k=Math.min(1,a/l);P.v.x+=dx*k;P.v.z+=dz*k}
  const foe=(P.block||P.atk>0)&&nearest(4);if(foe)turn(Math.atan2(-(foe.p.x-P.p.x),-(foe.p.z-P.p.z)),dt,16);else if(P.block)turn(cam.yaw,dt,14);else if(w.x||w.z)turn(Math.atan2(-wx,-wz),dt,P.riding?6:P.ground?14:7);
  P.coyote=P.ground?T.coyote:P.coyote-dt;
  if(P.jumpBuf>0){const n=!P.carry&&!P.riding&&P.cool<=0&&findNet(false);
    if(n){P.jumpBuf=0;return grab(n)}
    if(P.coyote>0&&P.stun<=0){P.jumpBuf=0;P.coyote=0;P.v.y=T.jump;P.ground=false;sound('step')}}
  P.v.y-=T.gravity*(P.v.y>0&&!keys.Space&&!P.riding?1.8:P.v.y<0?1.15:1)*dt;
  const was=P.ground;moveBody(P,dt,P.crouch);
  if(P.ground){P.ship=P.on?.ship??P.ship;mission.onGround?.();
    if(!was&&P.impact>4){sound('land');cam.dip=Math.min(.5,P.impact*.03);if(P.impact>12)P.stun=.4}}
  else{
    // catch a ledge
    const c=P.hit;if(c&&!P.riding&&P.v.y<3.5&&wx*P.hx+wz*P.hz>.3){const top=c.y1-P.p.y;
      if(top>.05&&top<T.mantleReach){let x=P.p.x+P.hx*.52,z=P.p.z+P.hz*.52;if(c.beam)x=(c.x0+c.x1)/2;if(!blocked(x,c.y1,z,1.7))return mantle(V(x,c.y1,z))}}
    // catch the rigging out of the air
    if(!P.carry&&!P.riding&&P.cool<=0&&P.v.y<0){const n=findNet(true);if(n)return grab(n)}}
  if(P.p.y<(mission.waterY??-99))splash()}

function stepClimb(dt,w){
  const n=P.net,L=n.a.distanceTo(n.b),sp=keys.ShiftLeft||keys.ShiftRight?T.climbFast:T.climb;
  // stepped off a platform onto its net: hold there until W is released, or he would climb straight back up
  if(P.hang){if(w.z>0)w.z=0;else P.hang=false}
  P.s+=w.z*sp/L*dt;P.u+=w.x*sp*.7*dt*(n.side.x*Math.cos(faceNet(n))-n.side.z*Math.sin(faceNet(n))>0?1:-1);
  const hw=lerp(n.w0,n.w1,clamp(P.s,0,1))/2-.2;P.u=clamp(P.u,-hw,hw);P.climbing=Math.hypot(w.x,w.z)*sp;
  const to=n.a.clone().lerp(n.b,P.s).addScaledVector(n.side,P.u).addScaledVector(n.n,.33);
  P.blend=Math.min(1,P.blend+dt*6);P.p.lerpVectors(P.from,to,P.blend);if(P.blend>=1)P.from.copy(to);
  turn(faceNet(n),dt,14);
  if(P.s>=.93&&w.z>0)return mantle(n.exit.clone());
  if(P.s<=0&&w.z<0){P.cool=.4;P.settle=true;mantle(n.foot.clone());return} // S must be released before it walks him backwards
  if(P.jumpBuf>0){P.jumpBuf=0;P.mode='move';P.cool=.45;P.ground=false;P.coyote=0;P.v.copy(n.n).multiplyScalar(3.6);P.v.y=5.4;sound('step');
    const f=-Math.sin(cam.yaw),g=-Math.cos(cam.yaw);P.v.x+=f*2*(w.z?0:1);P.v.z+=g*2*(w.z?0:1)}
  else if(keys.KeyC){P.mode='move';P.cool=.5;P.ground=false;P.coyote=0;P.v.copy(n.n).multiplyScalar(1);P.v.y=0}}
const faceNet=n=>Math.atan2(n.n.x,n.n.z);
function turn(to,dt,k){let d=(to-P.face)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;P.face+=d*Math.min(1,k*dt)}

/* ---------- 5. Fighting ---------- */
/* Fighting. Everyone uses the same rules: thieves wind up before they swing, a punch that lands breaks
   the wind-up, a block staggers the man who threw it. Only one thief swings at a time */
const fighter=(b,o={})=>Object.assign(b,{max:o.hp??T.thiefHealth,hp:T.thiefHealth,stun:0,cool:0,wind:0,punch:0,out:false,gone:false,flung:false,face:0,speed:0,hitT:0},o);
const foes=()=>mission.foes().filter(b=>!b.out);
const gap=b=>Math.abs(b.p.y-P.p.y)<1.4?Math.hypot(b.p.x-P.p.x,b.p.z-P.p.z):99;
const nearest=d=>foes().filter(b=>gap(b)<d).sort((a,b)=>gap(a)-gap(b))[0];
const canAct=()=>P.mode==='move'&&!P.riding&&P.stun<=0&&wet<=0&&state==='play';
const facing=b=>{const l=gap(b)||1;return(-Math.sin(P.face)*(b.p.x-P.p.x)-Math.cos(P.face)*(b.p.z-P.p.z))/l};
function strike(){if(!canAct()||P.atk>0)return false;if(mission.beforeStrike?.())return true;if(P.carry)mission.dropCarry();
  P.combo=clock-P.lastAtk<.75?(P.combo+1)%3:0;P.atk=P.combo===2?.46:.3;P.landed=false;P.lastAtk=clock;const b=nearest(2.9);sound('step');
  if(b){const dx=b.p.x-P.p.x,dz=b.p.z-P.p.z,l=Math.hypot(dx,dz)||1;P.face=Math.atan2(-dx,-dz);if(l>1.05){P.v.x=dx/l*5;P.v.z=dz/l*5}}
  else P.face=cam.yaw;return true}
function hurtFoe(b,dmg,push,up=1.5){const dx=b.p.x-P.p.x,dz=b.p.z-P.p.z,l=Math.hypot(dx,dz)||1;b.hp-=dmg;b.wind=0;b.punch=0;b.stun=Math.max(b.stun,dmg>1?.75:.42);b.hitT=.3;b.v.set(dx/l*push,up,dz/l*push);b.ground=false;b.face=Math.atan2(dx,dz);
  mission.onFoeHurt?.(b);spark(b.p);freeze=dmg>1?.09:.05;cam.shake=dmg>1?.22:.11;sound(dmg>1?'heavy':'punch');P.fought++;if(b.hp<=0){b.out=true;b.stun=9}}
function shove(){if(!canAct()||P.push>0)return;if(P.carry)mission.dropCarry();P.push=.42;sound('step');
  for(const b of foes()){if(gap(b)>T.shoveReach)continue;const dz=b.p.z-P.p.z,rail=mission.overRail?.(b,dz);
    hurtFoe(b,.5,rail?7:7.5,rail?6.8:2.4);b.stun=T.shoveStun;b.flung=true;P.face=Math.atan2(-(b.p.x-P.p.x),-dz)}}
function hurtPlayer(b){const dx=P.p.x-b.p.x,dz=P.p.z-b.p.z,l=Math.hypot(dx,dz)||1;
  if(P.block&&!P.carry&&facing(b)>.1){b.stun=.85;b.hitT=.3;P.v.x=dx/l*2;P.v.z=dz/l*2;cam.shake=.08;sound('block');return}
  P.hp--;P.calm=0;P.stun=.3;P.atk=0;P.v.set(dx/l*4.2,1.4,dz/l*4.2);P.ground=false;P.coyote=0;cam.hurt=1;cam.shake=.2;sound('punch');
  if(P.hp<=0)fail(mission.koText)}
// player side of the fight, once per step
function stepFight(dt){P.atkBuf-=dt;P.calm+=dt;if(P.calm>4&&P.hp<T.health)P.hp=Math.min(T.health,P.hp+dt*.7);
  if(P.atk>0){P.atk-=dt;if(!P.landed&&P.atk<(P.combo===2?.24:.17)){P.landed=true;mission.onSwing?.();const hit=foes().filter(b=>gap(b)<T.punchReach&&facing(b)>.15).sort((a,b)=>gap(a)-gap(b));
    for(const b of P.combo===2?hit:hit.slice(0,1))hurtFoe(b,P.combo===2?2:1,P.combo===2?6:2.4)}}
  if(P.atkBuf>0&&strike())P.atkBuf=0}
// one man on foot: heads for (x,z) and slides round obstacles
function walkFoe(b,x,z,sp,dt){const dx=x-b.p.x,dz=z-b.p.z,l=Math.hypot(dx,dz)||1;
  b.v.x=dx/l*sp;b.v.z=dz/l*sp;b.v.y-=T.gravity*dt;b.speed=sp;if(sp)b.face=Math.atan2(-dx,-dz);moveBody(b,dt,true);
  if(b.hit&&b.ground&&sp){const s=b.hx?'z':'x';b.v[s]=(b.hx?(dz>=0?1:-1):(dx>=0?1:-1))*sp;b.v[b.hx?'x':'z']=0;moveBody(b,dt,true)}
  return l}
// returns true while he is staggered, down or swimming
function reel(b,dt){b.cool-=dt;b.punch-=dt;b.hitT-=dt;b.stun-=dt;if(b.gone)return true;
  if(b.p.y<(mission.waterY??-99)+.1){b.out=b.gone=true;sound('splash');mission.onFoeGone?.(b);return true}
  if(b.out||b.stun>0){const k=Math.exp(-(b.ground?6:.6)*dt);b.v.x*=k;b.v.z*=k;b.v.y-=T.gravity*dt;moveBody(b,dt,!b.flung);b.speed=0;return true}
  b.flung=false;return false}
// close in, wait for a turn, wind up, swing
function brawl(b,dt,detour){const l=gap(b);b.face=Math.atan2(-(P.p.x-b.p.x),-(P.p.z-b.p.z));
  if(b.wind>0){b.wind-=dt;walkFoe(b,P.p.x,P.p.z,l>1.05?2.2:0,dt);if(b.wind<=0){b.punch=.24;b.cool=.75+Math.random()*.7;if(gap(b)<1.45&&P.mode==='move'&&wet<=0)hurtPlayer(b)}return}
  const busy=foes().some(o=>o!==b&&o.wind>0);
  if(l<1.3&&b.cool<=0&&!busy){b.wind=T.windup;return}
  const near=b.cool>0||busy?1.75:1.05;if(l>near)walkFoe(b,detour?detour[0]:P.p.x,detour?detour[1]:P.p.z,l>3?T.thiefChase:2.6,dt);
  else{walkFoe(b,P.p.x,P.p.z,0,dt);b.speed=0}
  if(!detour)b.face=Math.atan2(-(P.p.x-b.p.x),-(P.p.z-b.p.z))}
// impact flash
let freeze=0;const sparks=[];{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);g.fillStyle='#fff';g.beginPath();for(let i=0;i<16;i++){const q=i%2?9:30;g.lineTo(Math.cos(i*Math.PI/8)*q,Math.sin(i*Math.PI/8)*q)}g.fill();const t=new THREE.CanvasTexture(c);
  for(let i=0;i<3;i++){const o=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color:0xffe9b0,transparent:true,depthTest:false,fog:false}));o.visible=false;o.life=0;scene.add(o);sparks.push(o)}}
function spark(p){const o=sparks.sort((a,b)=>a.life-b.life)[0];o.life=.16;o.visible=true;o.material.rotation=Math.random()*3;o.position.set(lerp(P.p.x,p.x,.75),p.y+1.4,lerp(P.p.z,p.z,.75))}
// small health bar over a man who has been hit. It shows only while the mission lists him as someone to fight
const bars=[];function foeView(m){const mk=c=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({color:c,fog:false,depthTest:false}));o.visible=false;bars.push(o);o.center.set(0,.5);scene.add(o);return o};return{m,bg:mk(0x14222d),fg:mk(0xff5a3c)}}
const poseOf=b=>b.out?'out':b.hitT>0?'hit':b.stun>0?'down':b.punch>0?'punch':b.wind>0?'windup':gap(b)<4&&b.speed<4?'fists':'ground';
// every bar starts each frame hidden, so one can never hang in the air after its man has left
function drawMission(...a){for(const b of bars)b.visible=false;mission.draw(...a)}
function drawFoe(v,b,dt,carry){const {m}=v;m.g.visible=!b.gone;m.g.position.copy(b.p);m.g.rotation.y=b.face;animate(m,poseOf(b),b.speed,dt,false,carry);drawBar(v,b)}
function drawBar({bg,fg},b){const show=state==='play'&&foes().includes(b)&&gap(b)<9&&(b.hp<b.max||gap(b)<4),f=clamp(b.hp/b.max,0,1),r=V(1,0,0).applyQuaternion(camera.quaternion);
  bg.visible=fg.visible=show;if(!show)return;bg.scale.set(.86,.13,1);fg.scale.set(.8*f+.001,.075,1);bg.position.copy(b.p).add(V(0,2.08,0)).addScaledVector(r,-.43);fg.position.copy(b.p).add(V(0,2.08,0)).addScaledVector(r,-.4);fg.material.color.set(b.wind>0?0xffd34a:0xff5a3c);bg.renderOrder=5;fg.renderOrder=6}
/* ---------- 6. Mission flow ---------- */
let state='title',falls=0,clock=0,line=0,wet=0,taught=false;
function show(id){for(const p of ['title','brief','pause','fail','pass'])$(p).classList.toggle('on',p===id);$('talk').classList.toggle('on',id==='talk');
  const h=state==='play';for(const e of document.querySelectorAll('.hud'))e.style.opacity=h?1:0}
function reset(){
  Object.assign(P,{mode:'move',face:0,coyote:0,jumpBuf:0,stun:0,cool:0,settle:false,push:0,bucket:false,lower:0,lowering:false,best:0,atk:0,atkBuf:0,combo:0,lastAtk:-9,landed:true,block:false,hp:T.health,calm:9,fought:0,crouch:false,carry:false,riding:false,ship:0,high:false,ground:true,on:null,h:1.7});P.p.copy(mission.spawn);P.face=mission.face??0;P.v.set(0,0,0);
  falls=clock=wet=freeze=0;cam.hurt=0;mission.reset();
  cam.yaw=mission.yaw??0;cam.pitch=-.14;cam.y=P.p.y;$('fade').style.opacity=0;$('say').textContent='';for(const k in keys)keys[k]=false}
function play(){state='play';show('');lock()}
function begin(){reset();state='talk';P.face=mission.talkFace??P.face;line=0;show('talk');say()}
function say(){$('who').textContent=mission.talk[line][0];$('line').textContent=mission.talk[line][1]}
function nextLine(){if(++line>=mission.talk.length)play();else say()}
function unlock(){if(document.pointerLockElement)document.exitPointerLock()}
function fail(why){if(state!=='play')return;state='fail';$('why').textContent=why;show('fail');unlock();sound('bell');$('retry').focus({preventScroll:true})}
function pass(){state='pass';const m=Math.floor(clock/60),s=String(Math.floor(clock%60)).padStart(2,'0');
  $('passBody').innerHTML=mission.passHtml();$('stats').textContent=`Time ${m}:${s}. ${mission.stats()}`;show('pass');unlock();sound('bell');window.setTimeout(()=>{if(state==='pass')$('next').focus({preventScroll:true})},900)}
function pause(){if(state!=='play')return;state='pause';show('pause');unlock()}
function splash(){if(wet>0)return;falls++;wet=1.1;sound('splash');$('fade').style.opacity=1}
// cut to black for a second. mission.respawn() then says where Tomás stands
function cut(){if(wet>0)return;wet=1.1;sound('bell');$('fade').style.opacity=1}
function respawn(){const p=mission.respawn(falls);if(!p)return;P.p.copy(p);P.v.set(0,0,0);P.mode='move';P.ground=true;P.high=false;cam.y=P.p.y;$('fade').style.opacity=0}
let sayT=0;function tell(who,text){$('say').textContent=`${who}: ${text}`;sayT=4.5}
const near=(q,r)=>Math.hypot(P.p.x-q.x,P.p.z-q.z)<r&&Math.abs(P.p.y-q.y)<1.2;
function use(){if(state==='play'&&wet<=0&&P.mode==='move')mission.use()}
function step(dt){ // one slice of simulation
  clock+=dt;if(wet>0){wet-=dt;if(wet<=0)respawn()}else stepPlayer(dt);
  if(state==='play')mission.step(dt);
  if((sayT-=dt)<0&&$('say').textContent)$('say').textContent=''}

/* ---------- 7. Camera and HUD ---------- */
const cam={yaw:0,pitch:-.14,dist:4.6,y:2,dip:0,idle:9,hurt:0,shake:0,pos:V(0,4,14)};
function clearTo(a,b){ // fraction of a..b before the camera would enter something solid
  let best=1;for(const c of cols){if(c.nocam)continue;let t0=0,t1=1,ok=true;
    for(const ax of ['x','y','z']){const d=b[ax]-a[ax],lo=c[ax+'0']-.2,hi=c[ax+'1']+.2;if(Math.abs(d)<1e-6){if(a[ax]<lo||a[ax]>hi){ok=false;break}continue}
      let p=(lo-a[ax])/d,q=(hi-a[ax])/d;if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q);if(t0>t1){ok=false;break}}
    if(ok&&t0>0)best=Math.min(best,t0)}return best}
function updateCamera(dt,t){
  if(state==='title'){mission.titleCam(t);return}
  if(state==='talk'){mission.talkCam();return}
  if(mission.view?.(dt,t))return; // a mission can hold the camera on something close, such as papers on a wall
  cam.idle+=dt;
  const turnK=1.9*dt;look((on('ArrowLeft')-on('ArrowRight'))*turnK,(on('ArrowUp')-on('ArrowDown'))*turnK*.7,true);
  if(P.mode==='climb'&&cam.idle>.6){let d=(faceNet(P.net)-cam.yaw)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;cam.yaw+=d*Math.min(1,2.5*dt)}
  cam.y+=(P.p.y-cam.y)*(1-Math.exp(-(P.p.y<cam.y-1.5?22:13)*dt));cam.dip*=Math.exp(-7*dt);
  const want=P.mode==='climb'?5.6:P.riding?6.2:P.high?5.2:4.4;cam.dist+=(want-cam.dist)*(1-Math.exp(-4*dt));
  const cy=Math.cos(cam.pitch),f=V(-Math.sin(cam.yaw)*cy,Math.sin(cam.pitch),-Math.cos(cam.yaw)*cy),r=V(Math.cos(cam.yaw),0,-Math.sin(cam.yaw));
  const head=V(P.p.x,cam.y+(P.crouch?1.15:P.riding?2.35:1.6)-cam.dip,P.p.z),eye=head.clone().addScaledVector(r,.55).addScaledVector(f,-cam.dist).add(V(0,.25,0));
  const k=clearTo(head,eye);eye.lerpVectors(head,eye,Math.max(.12,k));eye.y=Math.max(mission.minEye??.5,eye.y);
  cam.shake*=Math.exp(-9*dt);eye.x+=(Math.random()-.5)*cam.shake;eye.y+=(Math.random()-.5)*cam.shake;camera.position.copy(eye);camera.lookAt(eye.clone().add(f));
  const sp=Math.hypot(P.v.x,P.v.z),fov=62+(sp>5?6:0);if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*Math.min(1,6*dt);camera.updateProjectionMatrix()}}
function set(id,v){const e=$(id);if(e.textContent!==v)e.textContent=v}
function updateHud(){
  set('goalText',mission.goal());const pips=mission.pips(),key=pips.on.join();set('pipsLabel',pips.label);if($('falls').dataset.n!==key){$('falls').dataset.n=key;$('falls').innerHTML=pips.on.map(c=>`<i class="${c}"></i>`).join('')}
  const tr=mission.track();$('raceBar').style.left=clamp(tr.red,0,1)*100+'%';$('youBar').style.display=tr.blue==null?'none':'';if(tr.blue!=null)$('youBar').style.left=clamp(tr.blue,0,1)*100+'%';$('race').classList.toggle('hot',!!tr.hot);set('raceText',tr.text);
  cam.hurt*=.94;$('hurt').style.opacity=cam.hurt;
  let pr='';if(wet<=0){pr=mission.prompt()||'';if(!pr){if(P.mode==='climb')pr=taught?'':'W and S climb. Space jumps clear. C lets go.';else if(P.mode==='move'&&P.ground&&!P.carry&&findNet(false))pr='Space: climb'}}
  if(P.fought<5&&P.mode==='move'&&nearest(3.6)&&!P.lowering)pr=P.carry?mission.carryFight:'Left click: punch. Right click: block. F: shove';
  const hb=$('hp').firstChild;hb.style.width=P.hp/T.health*100+'%';hb.className=P.hp<=2?'low':'';
  if(P.mode==='climb'&&P.s>.8)taught=true;
  if(!pr&&!document.pointerLockElement&&!lockFails)pr='Click to look with the mouse';set('prompt',pr);
  const m=$('mark'),q=mission.mark();if(!q){m.style.opacity=0;return}const d=q.distanceTo(P.p);q.project(camera);let x=q.x,y=q.y;if(q.z>1){x=x>0?-.9:.9;y=0}
  m.style.opacity=d<2.5||wet>0?0:1;m.style.transform=`translate(${(clamp(x,-.92,.92)+1)/2*innerWidth}px,${(1-clamp(y,-.8,.8))/2*innerHeight}px)`;set('mark',Math.round(d)+' m')}

/* ---------- 8. Input ---------- */
const keys={};let sens=1,drag=false,lockFails=0;
function look(dx,dy,key){if(key&&!dx&&!dy)return;cam.yaw+=dx;cam.pitch=clamp(cam.pitch+dy,-1.25,1.0);cam.idle=0}
function lock(){ // some browsers refuse mouse capture for a second after Esc: dragging still works
  try{const p=canvas.requestPointerLock();p?.catch?.(()=>{lockFails++})}catch{lockFails++}}
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)pause();else lockFails=0});
canvas.addEventListener('mousedown',e=>{drag=true;if(state!=='play')return;const held=document.pointerLockElement||lockFails;if(!document.pointerLockElement)lock();
  if(held&&e.button===0)P.atkBuf=.25;if(e.button===2)P.block=true});
addEventListener('contextmenu',e=>{if(state==='play')e.preventDefault()});
addEventListener('mouseup',e=>{drag=false;if(e.button===2)P.block=false});
addEventListener('mousemove',e=>{if(state!=='play'||!(document.pointerLockElement||drag))return;if(Math.abs(e.movementX)+Math.abs(e.movementY)>400)return;look(-e.movementX*.0023*sens,-e.movementY*.0021*sens)});
addEventListener('keydown',e=>{
  if(state==='play'&&(e.code==='Space'||e.code.startsWith('Arrow')||e.code==='Tab'))e.preventDefault();
  if(state==='talk'&&!e.repeat&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();nextLine();return}
  if($('brief').classList.contains('on')&&!e.repeat&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();begin();return}
  if(e.code==='Escape'){if(state==='play')pause();return}
  if(e.repeat||state!=='play')return;keys[e.code]=true;if(e.code==='KeyF')shove();if(e.code==='Space')P.jumpBuf=T.buffer;if(e.code==='KeyE')use()});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;pause()});
$('begin').onclick=()=>{startSound();show('brief')};$('go').onclick=()=>{if($('brief').classList.contains('on'))begin()};$('talk').onclick=nextLine;$('resume').onclick=play;
$('again').onclick=$('restart').onclick=()=>{reset();play()};
// after a failure a mission can pick up at the step that failed: saved() names it, restore() sets it up
$('retry').onclick=()=>{const at=mission.saved?.(),t=clock;reset();if(at){clock=t;mission.restore(at);cam.y=P.p.y}play()};
$('sens').oninput=e=>sens=+e.target.value;$('snd').onchange=e=>{if(master)master.gain.value=e.target.checked?.5:0};

/* ---------- 9. Sound, all synthesised ---------- */
let ac=null,master=null,noise=null;
function startSound(){if(ac)return;try{ac=new AudioContext();master=ac.createGain();master.gain.value=$('snd').checked?.5:0;master.connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),o=ac.createOscillator(),og=ac.createGain();s.buffer=noise;s.loop=true;f.type='lowpass';f.frequency.value=420;g.gain.value=.11;o.frequency.value=.13;og.gain.value=.05;o.connect(og).connect(g.gain);s.connect(f).connect(g).connect(master);s.start();o.start()}catch{ac=null}}
function hush(freq,q,vol,len,type='bandpass'){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=noise;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(master);s.start(t,Math.random()*2);s.stop(t+len)}
function noiseBed(freq,q){let g=null;return v=>{if(!ac)return;if(!g){const n=ac.createBufferSource(),f=ac.createBiquadFilter();g=ac.createGain();n.buffer=noise;n.loop=true;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.value=0;n.connect(f).connect(g).connect(master);n.start()}g.gain.setTargetAtTime(v,ac.currentTime,.3)}}
function sound(n){if(!ac)return;
  if(n==='step')hush(190+Math.random()*90,2,.7,.09);else if(n==='land')hush(120,1.2,1.6,.2);else if(n==='rope')hush(1300+Math.random()*500,3,.35,.13);else if(n==='punch'){hush(260,.9,1.7,.12);hush(1700,1.5,.5,.05)}else if(n==='heavy'){hush(110,.8,2.6,.26);hush(900,1,.9,.09)}else if(n==='block')hush(420,2.5,1.3,.1);else if(n==='splash')hush(900,.4,1.3,.9,'lowpass');
  else if(n==='bell')for(const [f,v] of [[620,.2],[1490,.1],[2210,.05]]){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+2.6);o.connect(g).connect(master);o.start();o.stop(t+2.6)}}

/* ---------- 10. Loop ---------- */
function resize(){renderer.setSize(innerWidth,innerHeight);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
let last=performance.now(),stride=0;
function simulate(dt){if(freeze>0){freeze-=dt;return} // a beat of stillness when a punch lands
  for(let left=dt;left>1e-5&&state==='play';left-=1/90)step(Math.min(left,1/90))}
function draw(dt,t){
  skyMove(t);
  const sp=P.mode==='climb'?P.climbing||0:Math.hypot(P.v.x,P.v.z),live=state==='play';
  tomas.g.position.copy(P.p);if(P.riding)tomas.g.position.y+=.66;tomas.legL.u.rotation.z=P.riding?-.6:0;tomas.legR.u.rotation.z=P.riding?.6:0;tomas.g.rotation.y=P.face;tomas.g.visible=wet<=0;
  if(live||state==='talk')animate(tomas,P.riding?'ride':P.push>0?'shove':P.stun>0?'hit':P.atk>0?['jabL','jabR','hook'][P.combo]:P.block&&!P.carry&&P.mode==='move'?'block':P.mode==='climb'?'climb':P.mode==='mantle'?'climb':P.ground?nearest(3.2)&&!P.carry&&sp<4.5?'fists':'ground':'air',live?(P.mode==='mantle'?4:sp):0,dt,P.crouch,P.carry&&P.push<=0);
  if(live&&(P.ground||P.mode==='climb')&&(stride+=sp*dt)>(P.mode==='climb'?.9:1.75)){stride=0;sound(P.mode==='climb'?'rope':'step')}
  for(const o of sparks){o.life-=dt;o.visible=o.life>0;const q=1.1-Math.max(0,o.life)*3;o.scale.set(q,q,1)}
  drawMission(dt,t,live);
  updateCamera(dt,t);if(live)updateHud();
  const c=state==='title'?mission.titleFocus:P.p;sun.target.position.set(c.x,c.y,c.z-5);sun.position.set(c.x,c.y,c.z-5).addScaledVector(SUN,62);
  if(quality>1)composer.render();else renderer.render(scene,camera)}
// Graphics level. Auto starts high and steps down if frames run long
let quality=1,auto=true,since=0,count=0,smoothFor=0,tried=false;
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)}));
composer.addPass(new RenderPass(scene,camera));const contact=new ContactPass(camera);composer.addPass(contact);composer.addPass(new UnrealBloomPass(new THREE.Vector2(256,256),.2,.5,.92));composer.addPass(new OutputPass());
function setQuality(q){quality=q;since=count=0;renderer.setPixelRatio(Math.min(devicePixelRatio,q<0?.55:[.8,1.15,1.5][q]));renderer.shadowMap.autoUpdate=q>0;resize()}
$('gfx').onchange=e=>{auto=e.target.value==='auto';setQuality(auto?1:+e.target.value)};
// Auto: judge each second of play by its average frame, and step down at once if it is slow
function watch(ms){if(!auto||document.hidden||ms>4000){since=count=0;return}since+=ms;count++;if(since<1000||count<3)return;const avg=since/count;since=count=0;
  if(avg>32&&quality>-1){if(quality>1)tried=true;setQuality(quality-1);smoothFor=0}
  // three smooth seconds of play in a row: try High once, and come back down for good if it stutters
  else if(quality===2&&avg>24){tried=true;setQuality(1)}else if(quality===1&&!tried&&state==='play'&&avg<19){if(++smoothFor>2)setQuality(2)}else smoothFor=0}
// If anything breaks, say what, instead of leaving a still picture
function trouble(title,text){let e=$('oops');if(!e){e=document.createElement('div');e.id='oops';e.className='panel on';e.innerHTML='<div class="sheet"><h2></h2><p></p><button>Reload the game</button></div>';document.body.append(e);e.querySelector('button').onclick=()=>location.reload()}
  e.querySelector('h2').textContent=title;e.querySelector('p').textContent=text;if(document.pointerLockElement)document.exitPointerLock()}
let lost=false;
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;trouble('The graphics card stopped','Your browser shut down the 3D drawing. This clears by itself in a few seconds, or you can reload.')});
canvas.addEventListener('webglcontextrestored',()=>{lost=false;$('oops')?.remove();auto=true;setQuality(0)});
function frame(now){if(!window.LEDGER.testing)requestAnimationFrame(frame);if(lost)return;const dt=Math.min(.05,Math.max(0,now-last)/1000);watch(now-last);last=now;frames++;
  if(quality<1&&frames%3===0)renderer.shadowMap.needsUpdate=true;
  try{simulate(dt);draw(dt,now/1000)}catch(err){lost=true;trouble('The game hit an error','Error: '+err.message+' '+String(err.stack).split('\n')[1]);console.error(err)}}
// Hand the engine a mission and it runs
function start(m){mission=m;document.title='The Ledger: '+m.title;$('name').textContent=m.title;$('intro').textContent=m.intro;$('passTitle').textContent=m.passTitle;
  // the same key list on the title and pause screens, and the same history before the mission and in the pause menu
  for(const e of document.querySelectorAll('.history'))e.innerHTML=m.history.then.map(t=>`<p>${t}</p>`).join('')+`<h3>Where this is today</h3><p>${m.history.today}</p><h3>What is real</h3><p>${m.history.real}</p>`;$('when').textContent=m.history.when;
  for(const e of document.querySelectorAll('.controls'))e.innerHTML=m.controls.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('');
  window.LEDGER={renderer,strike,shove,foes,gap,camera,setQuality,P,T,cam,keys,nets,cols,scene,simulate,draw,frame,watch,contact,mission};
  for(const [k,get] of Object.entries({quality:()=>quality,state:()=>state,falls:()=>falls,clock:()=>clock}))Object.defineProperty(window.LEDGER,k,{get});
  for(const [k,v] of Object.entries(m.debug||{})){if(k in window.LEDGER||k==='testing')throw new Error('debug name taken: '+k);window.LEDGER[k]=v}
  reset();addEventListener('resize',resize);setQuality(1);show('title');requestAnimationFrame(frame);$('begin').disabled=false;$('begin').textContent='Begin'}
export {THREE, tint, $, V, clamp, lerp, T, renderer, scene, camera, rnd, mat, M, hash, noise2, fbm, smooth, put, merge, collect, flush, boxGeo, cols, ramps, nets, solid, rod, flag, flags, nameBoard, barrel, crateBox, gable, landMat, surface, grid, SUN, sky, skyMat, atmosphere, makeWater, sun, hemi, person, animate, tomas, mateo, hits, blocked, support, body, moveBody, P, findNet, turn, on, fighter, foes, gap, nearest, canAct, facing, hurtFoe, walkFoe, reel, brawl, spark, foeView, drawFoe, state, falls, clock, wet, frames, quality, tell, near, cut,splash, fail, pass, cam, keys, sound, hush, noiseBed, start, planks, bake};
