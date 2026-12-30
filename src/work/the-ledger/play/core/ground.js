/* Things that lie on the ground near the player: wheel ruts on dirt streets and tufts of grass.
   They use their own random numbers, so adding some never moves the rest of the scenery. */
import {THREE,scene,mat} from './engine.js';
let n=11;const dice=()=>(n=(n*16807)%2147483647)/2147483647;
const mud=new THREE.MeshStandardMaterial({color:0x4a3828,transparent:true,opacity:.26,roughness:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
// ruts([[x0,z0,x1,z1],...]): each line is one cart track, two wheels wide, that wanders a little
export function ruts(lines){const pos=[];for(const [x0,z0,x1,z1] of lines){const L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L,N=Math.ceil(L/1.2),ph=dice()*9,at=(i,o)=>{const s=i/N*L,w=o+Math.sin(s*.13+ph)*.5+Math.sin(s*.41+ph*2)*.12;return[x0+ux*s-uz*w,.018,z0+uz*s+ux*w]};
    for(const side of [-.72,.72])for(let i=0;i<N;i++){if(dice()<.04)continue;const h=.06+dice()*.07,a=at(i,side-h),b=at(i,side+h),c=at(i+1,side-h),d=at(i+1,side+h);pos.push(...a,...b,...c,...b,...d,...c)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));const o=new THREE.Mesh(g,mud);mud.side=THREE.DoubleSide;o.receiveShadow=true;scene.add(o);return o}
// tufts(count, pick): pick(dice) gives [x, y, z] for one tuft, or null to skip it. One draw call for all of them
export function tufts(count,pick,color=0x7f9a45){const pos=[],nor=[];for(let k=0;k<7;k++){const a=k/7*6.28+dice(),r=.03+dice()*.09,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.16+dice()*.2,w=.018+dice()*.012,lx=x*2.6,lz=z*2.6;pos.push(x-Math.sin(a)*w,0,z+Math.cos(a)*w,x+Math.sin(a)*w,0,z-Math.cos(a)*w,x+lx*.7,h,z+lz*.7);for(let i=0;i<3;i++)nor.push(0,1,0)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  const spots=[];for(let i=0;i<count;i++){const p=pick(dice);if(p)spots.push(p)}const o=new THREE.InstancedMesh(g,mat(color,{side:THREE.DoubleSide,flatShading:false}),spots.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),c=new THREE.Color();
  spots.forEach(([x,y,z],i)=>{const s=.7+dice()*1;q.setFromAxisAngle(up,dice()*6.28);m.compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(s,s*(.8+dice()*.5),s));o.setMatrixAt(i,m);o.setColorAt(i,c.setHSL(.17+dice()*.08,.3+dice()*.2,.62+dice()*.3))});o.receiveShadow=true;o.frustumCulled=false;scene.add(o);return o}
