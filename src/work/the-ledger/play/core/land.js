/* The far shores seen from Yerba Buena Cove: Marin and Mount Tamalpais, the Gate, the East Bay hills, the islands.
   Shared by every mission that looks out over the bay. Distances are shortened and heights raised. */
import {THREE,lerp,clamp,smooth,fbm,noise2,grid,tint} from './engine.js';
export const GOLD=new THREE.Color(0xcdb75a),GREEN=new THREE.Color(0x5b8f45),ROCK=new THREE.Color(0xb8a88c),SAND=new THREE.Color(0xdccba0),FOREST=new THREE.Color(0x2a6a4a);
// a far range on an arc: a0..a1 are degrees east of north, prof gives the crest height
export function range(a0,a1,r,depth,prof,green){const k=Math.PI/180;
  grid(200,16,(u,v)=>{const a=lerp(a0,a1,u),rr=r+v*depth,rise=Math.sin(Math.min(1,v*1.2)*Math.PI/2),spur=1-Math.abs(noise2(a*.42+v*1.6,v*3.4+a*.13)*2-1);
    const h=prof(a)*rise*(.8+.24*spur*(1-v*.6)+.12*fbm(a,v*5))*smooth(0,.03,u)*smooth(1,.97,u);return[Math.sin(a*k)*rr,h-2,-Math.cos(a*k)*rr]},
    (p,u,v)=>{const a=lerp(a0,a1,u),spur=1-Math.abs(noise2(a*.42+v*1.6,v*3.4+a*.13)*2-1);tint.copy(GOLD).lerp(FOREST,clamp(green(a,p[1])+(.55-spur)*.9+(fbm(a*3,v*9)-.5)*.7,0,1));if(p[1]<4)tint.lerp(ROCK,.6)})}
const peak=(a,c,w,h)=>h*Math.exp(-(((a-c)/w)**2));
export function island(a,r,rx,rz,h,green,rough=.5){const k=Math.PI/180,cx=Math.sin(a*k)*r,cz=-Math.cos(a*k)*r;
  grid(72,20,(u,v)=>{const t=-u*Math.PI*2,q=1-v,X=Math.cos(t)*q,Z=Math.sin(t)*q,w=.8+.4*fbm(Math.cos(t)*1.6+a,Math.sin(t)*1.6+3),
    // several summits and gullies, not one dome
    m=.5*Math.exp(-((X-.1)**2+Z*Z)*7)+.34*Math.exp(-((X+.45)**2+(Z-.1)**2)*12)+.3*Math.exp(-((X-.55)**2+Z*Z)*14)+.34*(1-q*q),e=1-Math.abs(noise2(X*4+a,Z*4)*2-1);
    return[cx+X*rx*w,h*Math.min(1,(1-q)*7)*m*(1-rough*.4+rough*.7*e)*1.25-1.2,cz+Z*rz*w]},
    (p,u,v)=>{tint.copy(green<0?new THREE.Color(0xe9e2d0):GOLD).lerp(green<0?ROCK:FOREST,clamp(Math.abs(green)+(fbm(u*14,v*6)-.5)*1.3,0,1));if(p[1]<2.5)tint.lerp(ROCK,.7)})}
export function farShores(){
// Marin: headlands at the Gate, the long shoulder and summit of Mount Tamalpais, then Tiburon
range(8,-60,840,760,a=>Math.max(peak(a,-54,5,66),peak(a,-46,6,80))+peak(a,-33,9,112)+peak(a,-22,6.4,168)+peak(a,-25,2.2,16)+peak(a,-9,8,50)+peak(a,3,6,36),(a,y)=>smooth(30,120,y)+.12);
// the San Francisco side of the Gate, and the East Bay hills with Mount Diablo behind them
range(-69,-88,700,260,a=>peak(a,-80,7,58)+16,()=>.35);
range(105,24,980,340,a=>52+18*Math.sin(a*.21)+14*Math.sin(a*.53+1)+peak(a,60,9,26),(a,y)=>.12+smooth(50,95,y)*.35);
range(98,62,1500,300,a=>peak(a,80,8,215)+peak(a,86,5,60)+30,()=>.3);
island(14,640,130,60,84,.5);        // Angel Island
island(-4,470,42,17,15,-.45,.35);  // Alcatraz, bare rock and gulls in 1849
island(58,420,66,40,44,.6);         // Yerba Buena Island
}
