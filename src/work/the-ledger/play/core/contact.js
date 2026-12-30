/* Soft contact shadows for High graphics: darkens the creases where things meet, such as a wall and the ground.
   It reads the depth the scene already drew, so nothing is drawn twice. Half size, then blurred without crossing edges. */
import * as THREE from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const common=`varying vec2 vUv;uniform sampler2D tDepth;uniform vec2 nf,tan2,px;
float dist(vec2 u){float z=texture2D(tDepth,u).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
// always read from the middle of a pixel: between two pixels the depth flips and leaves dark bands
vec2 snap(vec2 u){return(floor(u/px)+.5)*px;}
vec3 at(vec2 u){u=snap(u);float d=dist(u);return vec3((u*2.-1.)*tan2*d,-d);}`;
const REACH=.8,FAR=70;
export class ContactPass extends Pass{
  constructor(camera){super();this.camera=camera;this.needsSwap=true;
    this.target=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false});
    const shared={tDepth:{value:null},nf:{value:new THREE.Vector2()},tan2:{value:new THREE.Vector2()},px:{value:new THREE.Vector2()}};this.shared=shared;
    this.find=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:shared,vertexShader,depthTest:false,depthWrite:false,fragmentShader:common+`
void main(){vec2 c=snap(vUv-px*.25);vec3 p=at(c);float d=-p.z;if(d>${FAR.toFixed(1)}){gl_FragColor=vec4(1.);return;}
 // surface direction from the nearer neighbour on each side, so edges stay clean
 vec3 r=at(c+vec2(px.x,0.))-p,l=p-at(c-vec2(px.x,0.)),u=at(c+vec2(0.,px.y))-p,b=p-at(c-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
 float spin=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),sum=0.;
 vec2 size=min(${REACH.toFixed(2)}/d/tan2*.5,vec2(.16));
 for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,a=spin+float(i)*2.39996;vec2 q=c+vec2(cos(a),sin(a))*size*sqrt(f);if(q!=clamp(q,px*2.,1.-px*2.))continue;vec3 v=at(q)-p;float m=length(v);
  sum+=max(0.,dot(n,v)/(m+1e-4)-.12-.0015*d)*smoothstep(${(REACH*1.5).toFixed(2)},${(REACH*.4).toFixed(2)},m);}
 gl_FragColor=vec4(vec3(1.-clamp(sum/14.*3.4,0.,.68)*smoothstep(${FAR.toFixed(1)},${(FAR*.5).toFixed(1)},d)),1.);}`}));
    this.mix=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:{...shared,tDiffuse:{value:null},tShade:{value:this.target.texture}},vertexShader,depthTest:false,depthWrite:false,fragmentShader:common+`
uniform sampler2D tDiffuse,tShade;
void main(){vec4 c=texture2D(tDiffuse,vUv);float d=dist(vUv),s=0.,w=0.;
 if(d<${FAR.toFixed(1)}){for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 u=vUv+vec2(x,y)*px*2.;float k=max(0.,1.-abs(dist(u)-d)/(.12+.03*d))+1e-4;s+=texture2D(tShade,u).x*k;w+=k;}
  // flames, lamps and lit windows give off light, so they stay bright
  c.rgb*=mix(s/w,1.,smoothstep(.9,1.6,max(c.r,max(c.g,c.b))));}
 gl_FragColor=c;}`}))}
  setSize(w,h){this.target.setSize(Math.ceil(w/2),Math.ceil(h/2));this.shared.px.value.set(1/w,1/h)}
  render(renderer,write,read){const c=this.camera,t=Math.tan(c.fov*Math.PI/360)/c.zoom;this.shared.nf.value.set(c.near,c.far);this.shared.tan2.value.set(t*c.aspect,t);this.shared.tDepth.value=read.depthTexture;
    renderer.setRenderTarget(this.target);this.find.render(renderer);this.mix.material.uniforms.tDiffuse.value=read.texture;renderer.setRenderTarget(this.renderToScreen?null:write);this.mix.render(renderer)}
  dispose(){this.target.dispose();this.find.dispose();this.mix.dispose()}
}
