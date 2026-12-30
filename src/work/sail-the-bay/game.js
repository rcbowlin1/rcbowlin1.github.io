/* Sail the Bay: input, camera, chart, lesson, race and the landmark log. */
import * as W from './world.js';import * as S from './boat.js';import * as L from './landmarks.js';import * as T from './traffic.js';import * as City from './city.js';
const {THREE,V,clamp,lerp,DEG,META,K,camera,renderer,scene}=W,B=S.B,$=i=>document.getElementById(i),TAU=Math.PI*2;
const abs=Math.abs;const store={get(k,d){try{return JSON.parse(localStorage.getItem('sailbay.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('sailbay.'+k,JSON.stringify(v))}catch{}}};
const coarse=matchMedia('(pointer:coarse)').matches;let state='load',mode='free',t=0,chartOn=false,view=0,muted=store.get('mute',false),time='day',windKn=16,fast=1;const found=new Set(store.get('found',[]));
const START={x:0,z:0,h:0};{const [x,z]=W.geo(-122.4440,37.8125);START.x=x;START.z=z;START.h=30*DEG}

/* ---------- input ---------- */
const key={},touch={rud:0,sheet:0};addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(state==='sail'&&/^(Arrow|Space)/.test(e.code))e.preventDefault();if(e.repeat)return;key[e.code]=true;press(e.code)});addEventListener('keyup',e=>key[e.code]=false);addEventListener('blur',()=>{for(const k in key)key[k]=false});
const on=(...c)=>c.some(k=>key[k])?1:0;
function press(c){if(c==='Escape'||c==='KeyP'){if(chartOn)toggleChart(false);else if(state==='sail')pause(true);else if(state==='pause')pause(false);return}
 if(state!=='sail')return;({KeyM:()=>toggleChart(),KeyT:()=>{B.auto=!B.auto;say(B.auto?'The crew trims the sails for you':'You trim the sails: W pulls in, S lets out')},KeyR:()=>{B.reef=!B.reef;say(B.reef?'Reefed: smaller sails, less lean':'Full sails up')},KeyC:()=>{view=(view+1)%3;cam.yaw=0;cam.idle=0},KeyN:()=>{muted=!muted;store.set('mute',muted);say(muted?'Sound off':'Sound on')},KeyX:tow,Space:tack,KeyK:()=>help(),KeyO:()=>{setTime({day:'sunset',sunset:'night',night:'day'}[time])},KeyH:()=>$('ui').classList.toggle('bare')})[c]?.()}
const cam={yaw:0,pitch:.17,dist:19,idle:9,pos:V(),look:V(),init:false};let drag=null;const ptrs=new Map();
renderer.domElement.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];try{renderer.domElement.setPointerCapture(e.pointerId)}catch{}});
renderer.domElement.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;if(ptrs.size===2){const a=[...ptrs.values()],d0=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);ptrs.set(e.pointerId,[e.clientX,e.clientY]);const b=[...ptrs.values()],d1=Math.hypot(b[0][0]-b[1][0],b[0][1]-b[1][1]);cam.dist=clamp(cam.dist*d0/Math.max(d1,1),9,70);return}
 const p=ptrs.get(e.pointerId);cam.yaw-=(e.clientX-p[0])*.0052;cam.pitch=clamp(cam.pitch+(e.clientY-p[1])*.0036,-.10,1.35);cam.idle=0;ptrs.set(e.pointerId,[e.clientX,e.clientY])});
for(const n of ['pointerup','pointercancel'])renderer.domElement.addEventListener(n,e=>ptrs.delete(e.pointerId));
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();cam.dist=clamp(cam.dist*Math.exp(e.deltaY*.0011),9,70)},{passive:false});
for(const b of document.querySelectorAll('[data-hold]')){const [k,v]=b.dataset.hold.split(':'),set=n=>e=>{e.preventDefault();touch[k]=n;b.classList.toggle('on',!!n)};b.addEventListener('pointerdown',set(+v));for(const n of ['pointerup','pointerleave','pointercancel'])b.addEventListener(n,set(0));b.addEventListener('contextmenu',e=>e.preventDefault())}
for(const b of document.querySelectorAll('[data-key]'))b.addEventListener('click',()=>{press(b.dataset.key);b.blur()});

/* ---------- messages ---------- */
let sayT=0;function say(m,s=4){$('say').textContent=m;$('say').classList.add('on');sayT=s}
function card(title,body,foot=''){$('goalT').textContent=title;$('goalB').textContent=body;$('goalF').textContent=foot;}
let postT=0;function postcard(p,extra){$('postN').textContent=p.n;$('postT').textContent=p.t;$('postC').textContent=extra;$('post').classList.add('on');postT=11}

/* ---------- moving, running aground ---------- */
const safe=[];let aground=0;
const blocked=(x,z)=>{if(!W.inBounds(x,z,420))return 'edge';if(W.depth(x,z)<2.3)return 'ground';if(W.onPier(x,z))return 'pier';for(const s of L.solids)if((x-s.x)**2+(z-s.z)**2<s.r*s.r)return 'pile'};
function tow(){let best=null;for(const min of [7,3.2])for(let r=20;r<900&&!best;r+=20)for(let a=0;a<TAU&&!best;a+=.3){const x=B.x+Math.cos(a)*r,z=B.z+Math.sin(a)*r;if(W.depth(x,z)>min&&!blocked(x,z)&&!blocked(x+16,z)&&!blocked(x-16,z)&&!blocked(x,z+16)&&!blocked(x,z-16))best=[x,z]}if(best){place(best[0],best[1],W.wind.from+100*DEG);say('Towed to deep water')}}
function place(x,z,h){Object.assign(B,{x,z,h,v:3,turn:0,rud:0,heel:0});S.clearWake();safe.length=0;cam.init=false;aground=0;tacking=0}
/* Space: turn the bow through the wind and settle on the other side */
const CLOSE=46*DEG;let tacking=0;function tack(){if(Math.abs(B.twa)>88*DEG){say('Tacking is for sailing toward the wind. Steer toward the yellow arrow first.',5);return}tacking=-(Math.sign(B.twa)||1);B.tackT=0;say('Tacking',2)}
/* which way to a mark, and how to get there when it lies upwind */
function guide(m){const off=S.wrap(Math.atan2(m.x-B.x,-(m.z-B.z))-B.twd),a=Math.abs(B.twa)/DEG,side=-Math.sign(B.twa)||1;if(Math.abs(off)>44*DEG)return'';const key=coarse?'Tap Tack':'Press Space';
 if(a>62)return'It is upwind, so zigzag. Steer toward the wind until the yellow arrow meets a green line.';let shoal=false;for(let r=20;r<110;r+=15)if(blocked(B.x+Math.sin(B.h)*r,B.z-Math.cos(B.h)*r))shoal=true;if(shoal&&!tacking)return`Tack now, shallow water ahead. ${key}.`;if(side*off<-34*DEG)return`Tack now. ${key} to turn onto the other zigzag.`;return`It is upwind, so zigzag. Keep the yellow arrow on a green line. ${key} to tack.`}
function move(dt){const inp={rud:clamp(on('KeyD','ArrowRight')-on('KeyA','ArrowLeft')+touch.rud,-1,1),sheet:clamp(on('KeyS','ArrowDown')-on('KeyW','ArrowUp')+touch.sheet,-1,1),onGybe:()=>sfx('gybe')};
 if(abs(B.twa)<32*DEG&&B.v<.8&&!tacking){if((B.irons=(B.irons||0)+dt)>1.5){B.irons=-8;say(`In irons: you point straight at the wind, so the sails flap and you stop. Hold ${coarse?(B.twa>0?'Left':'Right'):(B.twa>0?'A':'D')} to turn away.`,6)}}else if(B.irons>0)B.irons=0;
 if(inp.rud)tacking=0;else if(tacking){const e=tacking*CLOSE-B.twa;inp.rud=clamp(-S.wrap(e)*3,-1,1);B.tackT+=dt;if(abs(e)<5*DEG||B.tackT>12)tacking=0}
 else if(B.auto&&mode!=='learn'&&abs(B.twa)<CLOSE-2*DEG)inp.rud=-(Math.sign(B.twa)||1)*clamp((CLOSE-abs(B.twa))/(12*DEG),0,.8); // hands off the wheel, the crew keeps her out of the no-sail zone
 if(inp.sheet&&B.auto){B.auto=false;say('You have the sails now. T gives them back to the crew.')}
 const [dx,dz]=S.step(dt,inp,t);let nx=B.x+dx,nz=B.z+dz,why=blocked(nx+Math.sin(B.h)*4,nz-Math.cos(B.h)*4)||blocked(nx,nz);
 const h=T.hit(nx,nz);if(h){nx+=h.x*2.5*dt*10;nz+=h.z*2.5*dt*10;if(B.v>1){say(h.b.r>14?'You hit the ship. It always wins.':'Bump! Keep clear of other boats.');sfx('bump')}B.v*=.4;if(blocked(nx,nz)){nx=B.x;nz=B.z}why=why&&blocked(nx,nz)}
 if(why==='ground'&&W.depth(nx+Math.sin(B.h)*4,nz-Math.cos(B.h)*4)>W.depth(B.x+Math.sin(B.h)*4,B.z-Math.cos(B.h)*4)&&!W.onPier(nx,nz)){B.x=nx;B.z=nz;aground=1.2;return}
 if(why){if(aground<=0){say({edge:'This is the edge of the chart. Turn back toward the Bay.',ground:'Aground! Turn away, or press X for a tow.',pier:'That is a pier. Turn away, or press X for a tow.',pile:'You hit the bridge. Turn away.'}[why],5);if(why!=='edge')sfx('bump')}aground=1.2;B.v=Math.min(B.v,1.2);
  // slide back toward the last safe spot so the boat is never stuck
  const s=safe[0];if(s){const l=Math.hypot(s[0]-B.x,s[1]-B.z);if(l>.1){B.x+=(s[0]-B.x)/l*Math.min(l,5*dt);B.z+=(s[1]-B.z)/l*Math.min(l,5*dt)}else safe.shift()}else{const g=12,ax=W.depth(B.x+g,B.z)-W.depth(B.x-g,B.z),az=W.depth(B.x,B.z+g)-W.depth(B.x,B.z-g),l=Math.hypot(ax,az)||1;B.x+=ax/l*4*dt;B.z+=az/l*4*dt}
  return}
 aground-=dt;B.x=nx;B.z=nz;const q=safe.at(-1);if(!q||Math.hypot(q[0]-nx,q[1]-nz)>6){safe.push([nx,nz]);if(safe.length>4)safe.shift()}}

function help(v=!$('help').open){$('help').open=v}$('help').open=store.get('help',true);$('help').addEventListener('toggle',()=>store.set('help',$('help').open));
/* ---------- modes ---------- */
const deg=a=>abs(a)/DEG;let les=0,lt=0,les0=null;
const fix=s=>coarse?s.replace('A and D turn','Left and Right turn').replace('Hold S','Hold Out').replace('then W','then In').replace('with W','with In'):s;
const LESSON=[
 {t:'Steer',b:'A and D turn the boat. Turn until the wind comes over the side: aim the dial between 80 and 110 degrees.',ok:()=>deg(B.twa)>78&&deg(B.twa)<114,hold:2.5,f:()=>`Wind angle ${deg(B.twa).toFixed(0)}°`},
 {t:'Trim the sail',b:'You have the sails now. Hold S to let the sail out until it flaps, then W to pull it in until the flapping just stops.',start:()=>{B.auto=false;B.sheet=clamp(B.sheet-28,5,85)},ok:()=>abs(B.sheet-S.bestSheet())<9&&B.v>4,hold:3,f:()=>S.trimWord()},
 {t:'Sail close to the wind',b:'Turn toward the wind and pull the sail in with W. Hold a wind angle of 42 to 58 degrees. Closer than 40 and you stop.',ok:()=>deg(B.twa)>40&&deg(B.twa)<60&&B.v>3.8,hold:4,f:()=>`Wind angle ${deg(B.twa).toFixed(0)}°, ${B.v.toFixed(1)} knots`},
 {t:'Tack',b:'You cannot sail straight at the wind, so you zigzag. Turn the bow through the wind until the sail fills on the other side.',start:()=>{les0=Math.sign(B.twa)},ok:()=>Math.sign(B.twa)!==les0&&deg(B.twa)>38&&deg(B.twa)<100&&B.v>2.5,hold:1.5,f:()=>'Keep turning the same way until the sail swings across'},
 {t:'Gybe',b:'Now turn away from the wind and keep going until the wind crosses the stern. Watch the boom: it swings fast.',start:()=>{les0=Math.sign(B.twa)},ok:()=>Math.sign(B.twa)!==les0&&deg(B.twa)>95,hold:1.2,f:()=>`Wind angle ${deg(B.twa).toFixed(0)}°: go past 180`}];
function lesson(dt){const l=LESSON[les];if(!l)return;card(`Lesson ${les+1} of ${LESSON.length}: ${l.t}`,fix(l.b),l.f());lt=l.ok()?lt+dt:Math.max(0,lt-dt*2);$('prog').style.width=clamp(lt/l.hold,0,1)*100+'%';if(lt>=l.hold){sfx('good');les++;lt=0;if(LESSON[les]){say('Good. Next step.');LESSON[les].start?.()}else{mode='free';say('You can sail. The Bay is yours.',7);$('prog').style.width=0}}}
const RACE=[['Crissy buoy',-122.4560,37.8125],['Alcatraz, north side',-122.4245,37.8315],['Pier 39 buoy',-122.4075,37.8150],['Finish line, off Fort Mason',-122.4300,37.8120]].map(([n,a,b])=>{const [x,z]=W.geo(a,b);return{n,x,z}});let leg=0,rt=0,best=store.get('best',{});
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function race(dt){rt+=dt;const m=RACE[leg],d=Math.hypot(m.x-B.x,m.z-B.z);card(`Race: ${m.n}`,guide(m)||`Mark ${leg+1} of ${RACE.length}. Pass within 90 meters of the buoy.`,`${fmt(rt)}   ${nm(d)} at ${brg(m)}${best[windKn]?'   Best '+fmt(best[windKn]):''}`);if(d<36){sfx('good');leg++;if(leg>=RACE.length){const old=best[windKn],rec=!old||rt<old;if(rec){best[windKn]=rt;store.set('best',best)}say(`Finished in ${fmt(rt)}.${rec?' New best time for this wind.':` Your best is ${fmt(old)}.`}`,10);mode='free'}else say(`${m.n}: rounded.`)}}
const nm=d=>{const n=d/K/1852;return n<.1?Math.round(d/K)+' m':n.toFixed(1)+' nm'},brg=m=>String(Math.round(((Math.atan2(m.x-B.x,-(m.z-B.z))/DEG)+360)%360)).padStart(3,'0')+'°';
let pick=null;function free(){let m=pick&&!found.has(pick)?L.PLACES.find(p=>p.id===pick):null;if(!m){let bd=1e9;for(const p of L.PLACES)if(!found.has(p.id)){const d=Math.hypot(p.x-B.x,p.z-B.z);if(d<bd){bd=d;m=p}}}
 if(m)card(`Next landmark: ${m.n}`,guide(m)||`Found ${found.size} of ${L.PLACES.length}. Open the chart to choose another.`,`${nm(Math.hypot(m.x-B.x,m.z-B.z))} at ${brg(m)}`);else card('Every landmark found',`All ${L.PLACES.length} are in your log. Try the race, or a windier day.`);return m}
function discover(){for(const p of L.PLACES)if(!found.has(p.id)&&Math.hypot(p.x-B.x,p.z-B.z)<p.r){found.add(p.id);store.set('found',[...found]);postcard(p,`${found.size} of ${L.PLACES.length} landmarks`);sfx('good');break}}
const target=()=>mode==='race'?RACE[leg]:mode==='free'?free():null;
const buoys=[];function buildBuoys(){const m=new THREE.MeshStandardMaterial({color:0xff5a1f,roughness:.5}),g=new THREE.CylinderGeometry(1.5,1.5,4.2,20);for(const r of RACE){const o=new THREE.Mesh(g,m);scene.add(o);buoys.push(o)}
 const b=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,260,16,1,true),new THREE.MeshBasicMaterial({color:0xffb27a,transparent:true,opacity:.30,depthWrite:false,side:THREE.DoubleSide,fog:false}));scene.add(b);buoys.beam=b}
function start(m){mode=m;leg=0;rt=0;les=0;lt=0;pick=null;$('prog').style.width=0;B.reef=windKn>20;B.auto=true;B.sheet=40;if(m!=='free'||!B.started){place(START.x,START.z,START.h);B.started=true}if(m==='race'){W.tide.clock=.5;B.h=W.wind.from-60*DEG}if(m==='learn')B.h=W.wind.from+60*DEG;state='sail';show();cam.idle=9;cam.yaw=0;audio();
 say(m==='race'?'Go! The first mark is upwind, toward the Golden Gate Bridge.':m==='learn'?'Welcome aboard.':matchMedia('(pointer:coarse)').matches?'Tiller at left, sails at right. Drag to look around.':'A and D steer. Drag the mouse to look around. M opens the chart.',7)}
function setTime(k){time=k;W.setTime(k);sync()}
function pause(p){state=p?'pause':'sail';show()}
function show(){document.body.dataset.state=state;$('menu').classList.toggle('on',state==='menu'||state==='pause');$('resume').hidden=state!=='pause';sync()}
function sync(){for(const b of document.querySelectorAll('[data-time]'))b.setAttribute('aria-pressed',b.dataset.time===time);for(const b of document.querySelectorAll('[data-wind]'))b.setAttribute('aria-pressed',+b.dataset.wind===windKn);$('logn').textContent=`${found.size} of ${L.PLACES.length} landmarks found`}
for(const b of document.querySelectorAll('[data-time]'))b.onclick=()=>setTime(b.dataset.time);for(const b of document.querySelectorAll('[data-wind]'))b.onclick=()=>{windKn=+b.dataset.wind;W.setWind(windKn);sync()};
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>{if(state!=='load'){start(b.dataset.go);b.blur()}};$('resume').onclick=()=>pause(false);

/* ---------- chart ---------- */
let base;const CW=1400,CH=Math.round(CW*(META.z1-META.z0)/(META.x1-META.x0)),cxp=x=>(x-META.x0)/(META.x1-META.x0),czp=z=>(z-META.z0)/(META.z1-META.z0);
function bakeChart(){base=document.createElement('canvas');base.width=CW;base.height=CH;const g=base.getContext('2d'),im=g.createImageData(CW,CH);for(let j=0;j<CH;j++)for(let i=0;i<CW;i++){const x=lerp(META.x0,META.x1,i/CW),z=lerp(META.z0,META.z1,j/CH),h=W.ground(x,z),o=(j*CW+i)*4;let c;if(h>0){const s=clamp((h-W.ground(x-14,z-14))*.02,-.16,.16);c=[236,221,181].map(v=>v*(1-s-Math.min(.22,h*.0006)))}else c=h>-3?[163,205,213]:h>-10?[196,226,232]:h>-20?[221,238,241]:[240,247,247];im.data[o]=c[0];im.data[o+1]=c[1];im.data[o+2]=c[2];im.data[o+3]=255}g.putImageData(im,0,0);
 const ln=(p,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach((q,i)=>{const [x,z]=W.geo(...q);g[i?'lineTo':'moveTo'](cxp(x)*CW,czp(z)*CH)});g.stroke()};ln([[-122.4774,37.8095],[-122.4797,37.8295]],3.5,'#c0402a');ln([[-122.3908,37.7861],[-122.3655,37.8092],[-122.3634,37.8110],[-122.3543,37.8173],[-122.3501,37.8186],[-122.3180,37.8230]],3.5,'#77828a');ln([[-122.4053,37.9326],[-122.4544,37.9365],[-122.4778,37.9427]],3.5,'#77828a');
 g.fillStyle='#2a4552';g.font='600 21px "Saira Semi Condensed",sans-serif';g.textAlign='center';for(const [n,a,b] of [['SAN FRANCISCO',-122.445,37.762],['SAUSALITO',-122.496,37.858],['TIBURON',-122.468,37.888],['BERKELEY',-122.283,37.868],['OAKLAND',-122.272,37.812],['RICHMOND',-122.352,37.932],['ALAMEDA',-122.297,37.782],['PACIFIC OCEAN',-122.570,37.770]]){const [x,z]=W.geo(a,b);g.fillText(n,cxp(x)*CW,czp(z)*CH)}}
function arrow(g,x,y,a,s,c){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,-s);g.lineTo(s*.62,s*.8);g.lineTo(0,s*.42);g.lineTo(-s*.62,s*.8);g.fill();g.restore()}
const mini=$('mini'),mg=mini.getContext('2d'),big=$('big'),bg=big.getContext('2d');
function drawMini(){const s=mini.width,z=1.15,m=mode==='race'?RACE[leg]:mode==='free'?cur:null,ox=cxp(B.x)*CW,oy=czp(B.z)*CH,q=s/z/2/1.9;mg.save();mg.clearRect(0,0,s,s);mg.beginPath();mg.arc(s/2,s/2,s/2-2,0,TAU);mg.clip();mg.fillStyle='#f0f7f7';mg.fillRect(0,0,s,s);mg.imageSmoothingQuality='high';mg.drawImage(base,ox-q,oy-q,q*2,q*2,0,0,s,s);const f=s/2/q;
 for(const b of T.boats){mg.fillStyle='#5b6e79';mg.beginPath();mg.arc(s/2+(cxp(b.x)*CW-ox)*f,s/2+(czp(b.z)*CH-oy)*f,3.4,0,TAU);mg.fill()}
 if(m){let dx=(cxp(m.x)*CW-ox)*f,dy=(czp(m.z)*CH-oy)*f;const l=Math.hypot(dx,dy),k=Math.min(1,(s/2-16)/l);mg.fillStyle='#d9471f';mg.beginPath();mg.arc(s/2+dx*k,s/2+dy*k,8,0,TAU);mg.fill()}
 arrow(mg,s/2,s/2,B.h,14,'#0d2c40');mg.restore()}
function drawBig(){const r=big.width/CW;bg.drawImage(base,0,0,big.width,big.height);const P=(x,z)=>[cxp(x)*big.width,czp(z)*big.height];bg.lineWidth=2.2*r;
 for(let j=1;j<17;j++)for(let i=1;i<20;i++){const x=lerp(META.x0,META.x1,i/20),z=lerp(META.z0,META.z1,j/17);if(W.depth(x,z)<4)continue;const [a,b]=P(x,z),w=W.windAt(x,z,t),c=W.currentAt(x,z),wa=w.from+Math.PI,wl=w.kn*1.15*r;bg.strokeStyle='rgba(38,120,150,.75)';line(a,b,Math.sin(wa),-Math.cos(wa),wl,r);const cl=Math.hypot(c.x,c.z);if(cl>.35){bg.strokeStyle='rgba(217,71,31,.8)';line(a+7*r,b+13*r,c.x/cl,c.z/cl,cl*12*r,r)}}
 for(const p of L.PLACES){const [a,b]=P(p.x,p.z),f=found.has(p.id);bg.fillStyle=f?'#1f7a5a':'#d9471f';bg.beginPath();bg.arc(a,b,(p.id===pick?12:8)*r,0,TAU);bg.fill();bg.strokeStyle='#fff';bg.lineWidth=2.5*r;bg.stroke();bg.font=`600 ${19*r}px "Saira Semi Condensed",sans-serif`;const lf=/ferry|fort|ballpark/.test(p.id);bg.textAlign=lf?'right':'left';bg.lineWidth=5*r;bg.strokeStyle='rgba(255,255,255,.9)';bg.strokeText(p.n,a+(lf?-13:13)*r,b+6*r);bg.fillStyle='#12303f';bg.fillText(p.n,a+(lf?-13:13)*r,b+6*r)}
 if(mode==='race')RACE.forEach((m,i)=>{const [a,b]=P(m.x,m.z);bg.fillStyle=i===leg?'#ff5a1f':'#8aa';bg.fillRect(a-7*r,b-7*r,14*r,14*r)});const [a,b]=P(B.x,B.z);arrow(bg,a,b,B.h,20*r,'#0d2c40')}
function line(x,y,ux,uy,l,r){bg.beginPath();bg.moveTo(x-ux*l/2,y-uy*l/2);const ex=x+ux*l/2,ey=y+uy*l/2;bg.lineTo(ex,ey);bg.lineTo(ex-ux*6*r-uy*4*r,ey-uy*6*r+ux*4*r);bg.moveTo(ex,ey);bg.lineTo(ex-ux*6*r+uy*4*r,ey-uy*6*r-ux*4*r);bg.stroke()}
function toggleChart(v=!chartOn){chartOn=v;$('chart').classList.toggle('on',v);if(v){const w=Math.min(1800,Math.round(big.clientWidth*Math.min(devicePixelRatio,2)));big.width=w;big.height=Math.round(w*CH/CW);drawBig()}}
$('closeChart').onclick=()=>toggleChart(false);mini.onclick=()=>toggleChart(true);
big.onclick=e=>{const r=big.getBoundingClientRect(),u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height,x=lerp(META.x0,META.x1,u),z=lerp(META.z0,META.z1,v);const p=L.PLACES.find(p=>Math.hypot(cxp(p.x)-u,(czp(p.z)-v)*CH/CW)*r.width<16);if(p){pick=p.id;$('chartNote').textContent=found.has(p.id)?`${p.n}: ${p.t}`:`${p.n} is your next landmark.`;drawBig();return}
 if(mode==='race'){$('chartNote').textContent='No jumping ahead during a race.';return}if(blocked(x,z)||W.depth(x,z)<4){$('chartNote').textContent='Too shallow there. Pick deeper water.';return}place(x,z,W.wind.from+100*DEG);toggleChart(false);say('Moved')};

/* ---------- instruments ---------- */
const dial=$('dial'),dg=dial.getContext('2d');
function drawDial(){const s=dial.width,c=s/2,R=c-8;dg.clearRect(0,0,s,s);dg.save();dg.translate(c,c);dg.fillStyle='rgba(8,32,46,.78)';dg.beginPath();dg.arc(0,0,R,0,TAU);dg.fill();
 const w=B.twa;dg.fillStyle='rgba(235,84,44,.42)';dg.beginPath();dg.moveTo(0,0);dg.arc(0,0,R,w-Math.PI/2-40*DEG,w-Math.PI/2+40*DEG);dg.fill(); // no-go zone
 dg.strokeStyle='rgba(255,255,255,.35)';dg.lineWidth=2;for(let a=0;a<360;a+=30){const q=a*DEG;dg.beginPath();dg.moveTo(Math.sin(q)*(R-3),-Math.cos(q)*(R-3));dg.lineTo(Math.sin(q)*(R-(a%90?11:18)),-Math.cos(q)*(R-(a%90?11:18)));dg.stroke()}
 dg.strokeStyle='#6fe39a';dg.lineWidth=5;for(const e of [-1,1]){const q=e*CLOSE;dg.beginPath();dg.moveTo(Math.sin(q)*(R-2),-Math.cos(q)*(R-2));dg.lineTo(Math.sin(q)*(R-34),-Math.cos(q)*(R-34));dg.stroke()}
 {const m=target0();if(m){const q=Math.atan2(m.x-B.x,-(m.z-B.z))-B.h;dg.fillStyle='#ff7a45';dg.strokeStyle='#fff';dg.lineWidth=3;dg.beginPath();dg.arc(Math.sin(q)*(R-12),-Math.cos(q)*(R-12),9,0,TAU);dg.fill();dg.stroke()}}
 dg.fillStyle='#fff';dg.font='600 21px "Saira Semi Condensed",sans-serif';dg.textAlign='center';dg.textBaseline='middle';for(const [n,a] of [['N',0],['E',90],['S',180],['W',270]]){const q=a*DEG-B.h;dg.fillText(n,Math.sin(q)*(R-33),-Math.cos(q)*(R-33))}
 dg.fillStyle='#f4f1e8';dg.beginPath();dg.moveTo(0,-58);dg.bezierCurveTo(26,-24,24,24,17,50);dg.lineTo(-17,50);dg.bezierCurveTo(-24,24,-26,-24,0,-58);dg.fill();
 const b=B.boom*DEG;dg.strokeStyle=B.luff>.4?'#ff6a3a':'#0d6b8a';dg.lineWidth=7;dg.lineCap='round';dg.beginPath();dg.moveTo(0,-14);const ex=Math.sin(b)*62,ey=-14+Math.cos(b)*62,k=(Math.sign(B.boom)||1)*12*(1-B.luff);dg.quadraticCurveTo(ex/2+Math.cos(b)*k,(ey-14)/2-Math.sin(b)*k,ex,ey);dg.stroke();
 dg.rotate(w);dg.fillStyle='#ffc24a';dg.beginPath();dg.moveTo(0,-R+36);dg.lineTo(13,-R+6);dg.lineTo(0,-R+13);dg.lineTo(-13,-R+6);dg.fill();dg.restore()}
let hudT=0,cur=null;function hud(dt){sayT-=dt;if(sayT<0)$('say').classList.remove('on');postT-=dt;if(postT<0)$('post').classList.remove('on');hudT-=dt;if(hudT>0)return;hudT=.1;
 $('spd').textContent=Math.max(0,B.v).toFixed(1);$('trim').textContent=B.auto?'Crew trimming':S.trimWord();$('trim').classList.toggle('bad',!B.auto&&S.trimWord()!=='Well trimmed');$('wind').textContent=`${B.tws.toFixed(0)} kn`;$('ang').textContent=`${deg(B.twa).toFixed(0)}°`;$('dep').textContent=`${Math.max(0,W.depth(B.x,B.z)*3.281).toFixed(0)} ft`;const f=W.tideNow(),c=Math.hypot(B.cur.x,B.cur.z);$('tide').textContent=`${f>0?'Flood':'Ebb'} ${c.toFixed(1)}`;$('lean').textContent=`${abs(B.heel).toFixed(0)}°`;$('lean').classList.toggle('bad',abs(B.heel)>29);$('ff').hidden=fast<2;
 if(mode==='free')cur=free();drawDial();drawMini();if(chartOn&&Math.random()<.1)drawBig();
 if(abs(B.heel)>32&&!B.reef&&!hud.told){hud.told=1;say('Leaning too far slows you down. Press R to reef the sails.',6)}}

/* ---------- camera ---------- */
function moveCam(dt){const a=1-Math.exp(-dt*5);if(state==='menu'||state==='load'){const q=t*.018+.35,[ax,az]=W.geo(-122.4600,37.8160);camera.position.set(ax+Math.cos(q)*520,58+Math.sin(q*1.7)*14,az+Math.sin(q)*230);const [gx,gz]=W.geo(-122.4788,37.8205);camera.lookAt(gx,46,gz);camera.fov=50;camera.updateProjectionMatrix();return}
 cam.idle+=dt;if(cam.idle>6&&B.v>1&&!ptrs.size)cam.yaw=lerp(cam.yaw,0,1-Math.exp(-dt*.6));cam.yaw=S.wrap(cam.yaw);if(!cam.init)cam.h=B.h;cam.h=cam.h+S.wrap(B.h-cam.h)*(1-Math.exp(-dt*2.2));
 const p=S.model.position;let f=58;
 if(view===2){const m=S.model.matrixWorld,e=V(0.6,3.45,4.7).applyMatrix4(m);const y=-B.h+cam.yaw,x=clamp(.17-cam.pitch,-.8,.6);camera.position.copy(e);camera.rotation.set(x,y,-B.heel*DEG*.35,'YXZ');f=70;cam.init=false}
 else{const d=view===1?cam.dist*2.6:cam.dist,pt=view===1?Math.max(cam.pitch,.42):cam.pitch,h=-cam.h+cam.yaw,o=V(Math.sin(h)*Math.cos(pt),Math.sin(pt),Math.cos(h)*Math.cos(pt)).multiplyScalar(d),look=V(p.x-Math.sin(h)*2,3.3,p.z-Math.cos(h)*2),want=look.clone().add(o);want.y=Math.max(want.y,1.3+W.wave(want.x,want.z,t),W.ground(want.x,want.z)*K+2);
  if(!cam.init){cam.pos.copy(want);cam.init=true}const w=V(want.x-p.x,want.y,want.z-p.z);cam.rel=cam.rel&&cam.pos.distanceTo(want)<200?cam.rel.lerp(w,1-Math.exp(-dt*12)):w;cam.pos.set(p.x+cam.rel.x,cam.rel.y,p.z+cam.rel.z);camera.position.copy(cam.pos);camera.lookAt(look)}
 if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}}

/* ---------- sound, made in code ---------- */
let ac,nWind,nWater,nFlap;function audio(){if(ac){ac.resume?.();return}try{ac=new AudioContext();const b=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.97+(Math.random()*2-1)*.06;d[i]=l*3+(Math.random()*2-1)*.12}const mk=(ty,f,q)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;const k=ac.createBiquadFilter();k.type=ty;k.frequency.value=f;k.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(k).connect(g).connect(ac.destination);s.start(0,Math.random()*2);return{k,g:g.gain}};nWind=mk('bandpass',420,.7);nWater=mk('lowpass',800,.3);nFlap=mk('bandpass',160,1.2)}catch{ac=null}}
function hum(){if(!ac)return;const o=muted||state!=='sail'?0:1,n=ac.currentTime,s=(p,v)=>p.setTargetAtTime(v,n,.15);s(nWind.g,o*clamp(B.aws/30,0,1)**1.4*.30);s(nWind.k.frequency,300+B.aws*22);s(nWater.g,o*(.05+clamp(B.v/8,0,1.2)*.20));s(nWater.k.frequency,350+B.v*130);s(nFlap.g,o*B.luff*clamp(B.aws/18,0,1)*(.35+.35*Math.sin(t*34)))}
function sfx(k){if(!ac||muted)return;const n=ac.currentTime,tone=(f,a,d,g,ty='sine')=>{const o=ac.createOscillator(),q=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,n+a);q.gain.setValueAtTime(g,n+a);q.gain.exponentialRampToValueAtTime(.001,n+a+d);o.connect(q).connect(ac.destination);o.start(n+a);o.stop(n+a+d)};if(k==='good'){tone(660,0,.5,.12);tone(990,.13,.8,.10)}else if(k==='bump')tone(62,0,.35,.4,'triangle');else if(k==='gybe'){tone(90,0,.25,.35,'triangle');tone(170,.02,.12,.12,'square')}}

/* ---------- loop ---------- */
let pr=1,slow=0,fr=0;function size(){renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();const d=Math.min(devicePixelRatio,2);for(const c of [mini,dial])if(!c.dataset.s){c.dataset.s=1;c.width=c.height=c===dial?300:320}if(chartOn)toggleChart(true)}addEventListener('resize',size);
export function simulate(dt){t+=dt;W.tide.clock+=dt/W.tide.cycle;W.U.sea.value=lerp(W.U.sea.value,clamp(.28+W.wind.base*.043,.3,1.35),1-Math.exp(-dt));if(state==='sail'){move(dt);if(mode==='learn')lesson(dt);else if(mode==='race')race(dt);if(mode!=='race')discover()}T.step(dt,t,B)}
export function render(dt){S.draw(dt,t);S.model.visible=state!=='menu';S.model.updateMatrixWorld();moveCam(dt);const f=state==='menu'?camera.position:S.model.position;W.updateLand(f.x,f.z);if(fr++%20===0)City.updateCity(f.x,f.z);W.frame(t,state==='menu'?V(camera.position.x,0,camera.position.z):S.model.position);
 const m=target0();buoys.forEach((b,i)=>{const r=RACE[i];b.visible=mode==='race';b.position.set(r.x,1.2+W.wave(r.x,r.z,t),r.z);b.rotation.set(Math.sin(t*.9+i)*.08,0,Math.cos(t*.7+i)*.08)});buoys.beam.visible=!!m&&state==='sail';if(m){buoys.beam.position.set(m.x,128,m.z);const s=clamp(Math.hypot(m.x-B.x,m.z-B.z)/420,.6,6);buoys.beam.scale.set(s,1,s)}
 renderer.render(scene,camera)}
const target0=()=>mode==='race'?RACE[leg]:mode==='free'?cur:null;
let last=0;function loop(n){requestAnimationFrame(loop);const raw=(n-last)/1000;last=n;if(G.testing)return;let dt=Math.min(raw,.05);
 if(raw<.5&&document.hasFocus()){slow=lerp(slow||raw,raw,.04);if(fr%90===89){if(slow>1/38&&pr>.65){pr=Math.max(.65,pr*.84);size()}else if(slow>1/30&&City.quality.city>.5){City.quality.city=.5}else if(slow<1/57&&pr<Math.min(devicePixelRatio,1.5)&&!G.capped){pr=Math.min(devicePixelRatio,1.5,pr*1.1);size();if(++G.ups>4)G.capped=true}}}
 fast=state==='sail'&&(on('ShiftLeft','ShiftRight')||touch.ff)?3:1;if(state!=='pause'&&!chartOn)for(let i=0;i<fast;i++)simulate(dt);render(dt);hum();if(state==='sail')hud(dt)}
export const G=window.SAIL={testing:false,ups:0,B,W,City,S,L,T,RACE,LESSON,key,cam,simulate,render,hud,start,place,setTime,blocked,toggleChart,found,get state(){return state},get mode(){return mode},get leg(){return leg},get les(){return les},get t(){return t},get rt(){return rt},set view(v){view=v},set state(v){state=v;show()},setWind(k){windKn=k;W.setWind(k)},info:()=>renderer.info.render};
(async()=>{try{const bar=v=>$('bar').style.width=v*100+'%';await document.fonts?.ready;W.setWind(windKn);City.build(await W.load(bar));L.build();S.build();T.build();buildBuoys();bakeChart();pr=Math.min(devicePixelRatio,1.25);size();setTime('day');Object.assign(B,START);City.updateCity(0,900);bar(1);state='menu';show();$('ui').hidden=false;render(.016);requestAnimationFrame(n=>{last=n;loop(n)})}catch(e){fail(e)}})();
function fail(e){$('err').hidden=false;$('err').textContent='The game could not start. Error: '+(e?.message||e);console.error(e)}
addEventListener('error',e=>{if(state!=='load')$('err').hidden=false,$('err').textContent='Error: '+e.message});
