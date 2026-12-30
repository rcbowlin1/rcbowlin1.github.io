/* Spreading fire, shared by every mission that burns (Era 1 fires, 1906).
   A structure is a box that can be safe, burning or gone. Burning ones heat their neighbours by distance and wind.
   All flames, smoke and embers are three draw calls, however many buildings are alight. */
import {THREE,V,clamp,lerp,smooth,rnd,scene,merge,collect,cols,M} from './engine.js';

const NOISE=`float bh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+1.),f.x),f.y);}
`;
// a copy of a material that chars, glows along the burning edge and, if eat is set, is eaten into holes
function burnMaterial(base,eat){const m=base.clone(),u={uBurn:{value:0},uGlow:{value:1}};m.side=THREE.DoubleSide;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader='varying vec3 vBW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 vBW;uniform float uBurn,uGlow;\n'+NOISE+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float nb=bn(vBW.xy*.8+vBW.z*.6)*.6+bn(vBW.zy*2.1+vBW.x*1.3)*.4,burnt=uBurn*1.35-nb-.12;
        ${eat?'if(burnt>.2)discard;':''}
        diffuseColor.rgb*=mix(1.,.05,smoothstep(-.32,.04,burnt));
        float hotEdge=uGlow*step(.001,uBurn)*smoothstep(-.13,.0,burnt)*(1.-smoothstep(.08,.5,burnt));`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(2.,.5,.07)*hotEdge;')};
  m.customProgramCacheKey=()=>'burn'+eat+(base.map?1:0);m.userData.u=u;return m}

export function makeFire({wind=[-1,0],spread=.05,reach=13,flames=300,smokes=170,embers=320,lights=5,power=1}={}){
  const list=[],W=new THREE.Vector2(...wind).normalize(),time={value:0},uw={value:W};
  const quads=(n,mat)=>{const g=new THREE.InstancedBufferGeometry();g.index=new THREE.PlaneGeometry(1,1).index;g.setAttribute('position',new THREE.PlaneGeometry(1,1).attributes.position);g.instanceCount=n;
    for(const [k,s] of [['iPos',3],['iSeed',1],['iSize',1],['iHot',1]])g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(n*s),s));
    const o=new THREE.Mesh(g,mat);o.frustumCulled=false;scene.add(o);return o};
  const HEAD='attribute vec3 iPos;attribute float iSeed,iSize,iHot;uniform float t;uniform vec2 w;varying vec2 q;varying float sd,ht,ag;\n';
  const flame=quads(flames,new THREE.ShaderMaterial({uniforms:{t:time,w:uw},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:HEAD+`void main(){q=position.xy+.5;sd=iSeed;ht=iHot;ag=0.;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
      float s=iSize*sqrt(iHot)*(.86+.2*sin(t*8.+iSeed*50.));vec3 p=iPos+r*position.x*s+vec3(0,1,0)*(q.y*1.7-.15)*s;p.xz+=w*q.y*q.y*s*.6;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:'uniform float t;varying vec2 q;varying float sd,ht;\n'+NOISE+`void main(){vec2 u=vec2(q.x*2.6+sd*31.,q.y*2.4-t*(1.7+sd));float n=bn(u)*.6+bn(u*2.3)*.4;
      float x=abs(q.x-.5)*2.,a=(1.-x*x)-q.y*1.05+(n-.5)*1.25*(q.y+.25);a=smoothstep(.02,.55,a)*smoothstep(0.,.13,q.y)*min(1.,ht*2.);if(a<.01)discard;
      vec3 c=mix(vec3(1.,.17,.02),vec3(1.,.72,.24),smoothstep(.25,.95,a*(1.15-q.y)));gl_FragColor=vec4(c*a*.62,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  const smoke=quads(smokes,new THREE.ShaderMaterial({uniforms:{t:time,w:uw},transparent:true,depthWrite:false,
    vertexShader:HEAD+`void main(){q=position.xy+.5;sd=iSeed;ht=iHot;ag=fract(t*(.07+iSeed*.03)+iSeed*7.);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      float s=iSize*mix(.7,4.2,ag)*step(.01,iHot);vec3 p=iPos+vec3(0,ag*19.,0)+(r*position.x+u*position.y)*s;p.xz+=w*ag*ag*15.+vec2(sin(iSeed*90.),cos(iSeed*70.))*ag*3.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:'uniform float t;varying vec2 q;varying float sd,ht,ag;\n'+NOISE+`void main(){vec2 c=q-.5;float n=bn(q*3.2+sd*40.+t*.12),a=smoothstep(.5,.06,length(c)+(n-.5)*.3)*smoothstep(0.,.09,ag)*smoothstep(1.,.45,ag)*.42*min(1.,ht*1.6);
      gl_FragColor=vec4(mix(vec3(.42,.17,.06),vec3(.055,.058,.075),smoothstep(0.,.3,ag)),a);
      #include <colorspace_fragment>
    }`}));
  smoke.renderOrder=2;flame.renderOrder=3;
  const eg=new THREE.BufferGeometry();for(const [k,s] of [['position',3],['iSeed',1],['iHot',1]])eg.setAttribute(k,new THREE.BufferAttribute(new Float32Array(embers*s),s));
  const ember=new THREE.Points(eg,new THREE.ShaderMaterial({uniforms:{t:time,w:uw},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute float iSeed,iHot;uniform float t;uniform vec2 w;varying float a;void main(){float g=fract(t*(.13+iSeed*.12)+iSeed*13.);vec3 p=position+vec3(sin(t*1.7+iSeed*60.)*1.2,g*13.,cos(t*1.4+iSeed*80.)*1.2);p.xz+=w*g*17.;a=iHot*(1.-g)*step(.05,iHot);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(7.,70./-m.z)*step(.05,iHot);gl_Position=projectionMatrix*m;}`,
    fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5||a<.01)discard;gl_FragColor=vec4(vec3(1.,.5,.12)*a*1.6,1.);}'}));ember.frustumCulled=false;ember.renderOrder=4;scene.add(ember);
  const lamps=[...Array(lights)].map(()=>{const l=new THREE.PointLight(0xff7a2a,0,38,1.5);l.position.set(0,3,0);scene.add(l);return l});
  // thrown water
  const drops=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(180),3)),new THREE.PointsMaterial({color:0xbfe2f5,size:.13,transparent:true,opacity:.85,depthWrite:false}));drops.frustumCulled=false;drops.visible=false;scene.add(drops);const dv=[...Array(60)].map(()=>V(0,0,0));let dropT=0;

  const gapBetween=(a,b)=>Math.hypot(Math.max(0,a.x0-b.x1,b.x0-a.x1),Math.max(0,a.z0-b.z1,b.z0-a.z1));
  const distTo=(s,p)=>Math.hypot(Math.max(0,s.x0-p.x,p.x-s.x1),Math.max(0,s.z0-p.z,p.z-s.z1));
  const F={list,wind:W,onIgnite:null,onGone:null,
    // o: {name,x0,x1,z0,z1,h, fuel (seconds to burn down), max (burn level it never passes), keep (materials never eaten away), inside (the player can go in, so the mission works out heat and smoke), build(), sign (mesh that goes with it), frame (materials that are never eaten away)}
    add(o){const n=cols.length,parts=collect(o.build),s={heat:0,burn:0,wet:0,state:'safe',fall:0,...o};s.group=new THREE.Group();s.mats=[];
      for(const [m,g] of parts){const bm=burnMaterial(m,!(m===M.mast||m===M.iron||m===M.glass||o.keep?.includes(m))),q=new THREE.Mesh(g,bm);q.castShadow=q.receiveShadow=true;s.mats.push(bm.userData.u);s.group.add(q)}
      if(o.sign)s.group.add(o.sign);scene.add(s.group);s.cols=cols.slice(n).map(c=>({c,y0:c.y0,y1:c.y1}));list.push(s);return s},
    // a loose flame with no building: a jet, a burning puddle, a blocked stair. The mission sets level from 0 to 1.
    // y0 is the floor it stands on, dark a flame too far off to light anything, top the height a jump has to clear, n how many flame sprites it gets
    flame(o){const s={y0:0,level:0,wet:0,heat:0,burn:1,fall:0,state:'safe',flame:true,cols:[],mats:[],near:[],group:new THREE.Group(),n:8,...o};list.push(s);return s},
    // call once after every structure is added
    ready(){for(const s of list)if(!s.flame)s.near=list.filter(o=>o!==s&&!o.flame).map(o=>{const d=gapBetween(s,o);if(d>reach)return null;const dx=(o.x0+o.x1-s.x0-s.x1)/2,dz=(o.z0+o.z1-s.z0-s.z1)/2,l=Math.hypot(dx,dz)||1;return[o,(1-d/reach)**2*(1+.7*(dx*W.x+dz*W.y)/l)]}).filter(Boolean);
      const area=s=>Math.sqrt((s.x1-s.x0)*(s.z1-s.z0))*Math.sqrt(s.h),tot=list.reduce((a,s)=>a+(s.flame?0:area(s)),0),loose=key=>list.reduce((a,s)=>a+(s.flame?key==='flame'?s.n:2:0),0);F.slots={};
      for(const [key,n,mesh] of [['flame',flames,flame.geometry],['smoke',smokes,smoke.geometry],['ember',embers,eg]]){const pos=mesh.attributes[key==='ember'?'position':'iPos'],seed=mesh.attributes.iSeed,own=[];let i=0;
        list.forEach((s,k)=>{const m=s.flame?Math.min(n-i,key==='flame'?s.n:2):Math.min(n-i,Math.max(3,Math.floor(area(s)/tot*(n-loose(key)))));for(let j=0;j<m;j++,i++){
          const wall=rnd(),x=wall<.45?s.x0-.05:lerp(s.x0,s.x1,rnd()),z=wall>.45&&wall<.75?(rnd()<.5?s.z0:s.z1):lerp(s.z0,s.z1,rnd()),y=key==='flame'?s.flame?s.y0+rnd()*.15*s.h:s.h*(wall<.75?rnd()*.95:.8+rnd()*.25):(s.y0||0)+s.h*.8;
          pos.setXYZ(i,x,y,z);seed.setX(i,rnd());if(mesh.attributes.iSize)mesh.attributes.iSize.setX(i,key==='flame'?s.flame?s.h*(.5+rnd()*.3):clamp(s.h*(.34+rnd()*.34),1.1,3.4):clamp(s.h*.42,1.3,2.8));own.push([s,rnd()])}});
        for(const k in mesh.attributes)mesh.attributes[k].needsUpdate=true;for(;i<n;i++)own.push(null);F.slots[key]=[own,mesh.attributes.iHot]}},
    ignite(s,burn=.02){if(s.state!=='safe')return;s.state='burning';s.burn=burn;F.onIgnite?.(s)},
    collapse(s){if(s.state==='gone')return;s.pulled=s.state==='safe';s.state='gone';if(!s.pulled)s.burn=1;for(const c of s.cols){c.c.y0=-61;c.c.y1=-60}F.onGone?.(s)},
    reset(){for(const s of list){if(s.flame){s.level=s.wet=0;continue}s.heat=s.burn=s.wet=s.fall=0;s.pulled=false;s.state='safe';for(const c of s.cols){c.c.y0=c.y0;c.c.y1=c.y1}}},
    hot:s=>s.flame?s.level*(s.wet>0?.2:1):s.state==='burning'?smooth(0,.14,s.burn)*(1-.75*smooth(.8,1,s.burn))*(s.wet>0?.3:1):s.state==='gone'&&!s.pulled?.13:0,
    step(dt){for(const s of list){s.wet-=dt;if(s.flame)continue;
      if(s.state==='burning'){s.burn+=dt/s.fuel*(s.wet>0?.2:1);const h=F.hot(s);for(const [o,k] of s.near)if(o.state==='safe'&&o.wet<=0&&(o.heat+=h*k*spread*dt)>=1)F.ignite(o);if(s.max)s.burn=Math.min(s.burn,s.max);if(s.burn>=1)F.collapse(s)}
      else if(s.state==='safe'&&s.wet>0)s.heat=Math.max(0,s.heat-dt*.03)}},
    distTo,smokeAt(p){let v=0;for(const s of list){if(s.flame||s.inside)continue;const h=F.hot(s);if(h>.05)v+=h*Math.max(0,1-distTo(s,p)/7)}return Math.min(1.4,v)},
    heatAt(p){let v=0;for(const s of list){if(s.inside||s.flame&&(p.y<s.y0-1||p.y>s.y0+(s.top??s.h)))continue;const h=F.hot(s);if(h>.3)v=Math.max(v,h*(1-distTo(s,p)/1.3))}return v},
    douse(p,r){let n=0;for(const s of list)if(s.state!=='gone'&&distTo(s,p)<r){if(s.flame&&!s.level||s.flame&&Math.abs(s.y0-p.y)>1.5)continue;s.wet=10;n++;if(s.flame)continue;s.burn=Math.max(s.state==='burning'?.03:0,s.burn-.07);s.heat*=.4}return n},
    throwWater(from,face){dropT=.7;drops.visible=true;const a=drops.geometry.attributes.position;for(let i=0;i<60;i++){a.setXYZ(i,from.x,from.y+1.2,from.z);const f=face+(Math.random()-.5)*.6,v=4+Math.random()*4;dv[i].set(-Math.sin(f)*v,1.5+Math.random()*2.5,-Math.cos(f)*v)}},
    share:()=>list.filter(s=>s.state!=='safe'&&!s.pulled).length/list.filter(s=>!s.flame).length,
    draw(dt,t,eye){time.value=t;
      for(const s of list){const down=s.state==='gone'?1:0;s.fall+=(down-s.fall)*Math.min(1,dt*2.6);if(!down&&!s.burn)s.fall=0;s.group.scale.y=1-.8*s.fall;s.group.rotation.z=s.fall*.02;for(const u of s.mats){u.uBurn.value=s.pulled?0:s.burn;u.uGlow.value=s.state==='gone'?.35:s.wet>0?.4:1}if(s.sign)s.sign.visible=s.burn<.35&&!down}
      for(const k in F.slots){const [own,attr]=F.slots[k];own.forEach((q,i)=>{if(!q)return;const [s,r]=q,h=F.hot(s);if(s.flame){attr.array[i]=h;return}attr.array[i]=s.state==='gone'?(k==='smoke'&&r<.5?h*2:r<.15?h:0):h*smooth(r*.34,r*.34+.1,s.burn)});attr.needsUpdate=true}
      const top=list.filter(s=>!s.dark&&F.hot(s)>.1).map(s=>[s,F.hot(s)*(s.h*.5+1)/(1+distTo(s,eye)*.06)]).sort((a,b)=>b[1]-a[1]).slice(0,lights);
      lamps.forEach((l,i)=>{const s=top[i]?.[0],want=s?F.hot(s)*power*(s.flame?8+s.h*7:26+s.h*16)*(.85+.15*Math.sin(t*11+i*4)+.1*Math.sin(t*23+i)):0;l.intensity+=(want-l.intensity)*Math.min(1,dt*7);
        if(s)l.position.lerp(V(clamp(eye.x,s.x0-2.2,s.x1),(s.y0||0)+(s.flame?.9:1.6+s.h*.4),clamp(eye.z,s.z0,s.z1)),l.intensity<2?1:Math.min(1,dt*5))});
      if(dropT>0){dropT-=dt;const a=drops.geometry.attributes.position;for(let i=0;i<60;i++){dv[i].y-=14*dt;a.setXYZ(i,a.getX(i)+dv[i].x*dt,Math.max(.03,a.getY(i)+dv[i].y*dt),a.getZ(i)+dv[i].z*dt)}a.needsUpdate=true;if(dropT<=0)drops.visible=false}}};
  return F}
