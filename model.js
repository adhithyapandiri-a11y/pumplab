import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const $=s=>document.getElementById(s), PI=Math.PI, TAU=PI*2,{cos,sin}=Math,V=(...p)=>new T.Vector3(...p),clamp=x=>Math.max(0,Math.min(1,x));
let seed=932;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1920/932,.5,1200);
const renderer=new T.WebGLRenderer({canvas:$('model'),antialias:true,alpha:true,preserveDrawingBuffer:false});
renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
function texture(w,h,fn){const cvs=document.createElement('canvas');cvs.width=w;cvs.height=h;fn(cvs.getContext('2d'),w,h);const tx=new T.CanvasTexture(cvs);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx}
const env=texture(1024,512,(c,w,h)=>{
 let a=c.createLinearGradient(0,0,0,h);['#b4d0e7','#eff7ff','#283c50','#d9d9cf','#8f9caa'].forEach((s,i)=>a.addColorStop([0,.36,.52,.57,1][i],s));c.fillStyle=a;c.fillRect(0,0,w,h);
 for(let [x,y,b,v] of [[12,90,210,153],[570,130,46,190],[720,140,183,66],[360,70,64,175],[948,50,31,200]]){c.fillStyle='white';c.fillRect(x,y,b,v)}
});
env.mapping=T.EquirectangularReflectionMapping;
const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(env).texture;scene.environmentIntensity=.72;pm.dispose();
scene.add(new T.HemisphereLight(0xfbfcff,0x9eb4bc,1.1));
function light(x,y,z,col,k){let l=new T.DirectionalLight(col,k);l.position.set(x,y,z);scene.add(l);return l}
const sun=light(-42,83,48,0xfff0d5,2.2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-62,right:62,top:60,bottom:-60,near:1,far:190});sun.shadow.normalBias=.029;sun.shadow.bias=-.00015;
light(40,30,-55,0xc2e8ff,1.75);
const std=(color,roughness=.45,metalness=0,params={})=>new T.MeshStandardMaterial({color,roughness,metalness,...params}),
 basic=(color,p={})=>new T.MeshBasicMaterial({color,toneMapped:false,...p}),
 clear=(color,opacity)=>std(color,.12,.08,{transparent:true,opacity,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
const ink=std(0x0c263a),rail=std(0x344d61,.32,.44),silver=std(0xc7d4da,.24,.86),steel=std(0x748898,.34,.8),rubber=std(0x102229,.7),ivory=std(0xf9f5e9,.27),orange=std(0xf18b2e,.31),brass=std(0xe59c45,.31,.62),blue=std(0x0074ba,.21),glass=clear(0x9ccee9,.055),edge=clear(0x89c7d8,.62),wall=clear(0x82d5f9,.3),liquid=std(0x008fd4,.14,.11),tube=clear(0xa6eff7,.35);
const groups=Array.from({length:10},()=>{const g=new T.Group();scene.add(g);return g});let active=0;
function add(obj,x,y,z,g){obj.position.set(x,y,z);(g||groups[active]).add(obj);return obj}
const group=(x=0,y=0,z=0,parent)=>add(new T.Group(),x,y,z,parent);
function mesh(geo,m,x,y,z,g){let o=add(new T.Mesh(geo,m),x,y,z,g);o.castShadow=!m.transparent&&!m.isMeshBasicMaterial;o.receiveShadow=!m.transparent;return o}
const box=(x,y,z,w,h,d,m,r=0,g)=>mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,g);
function cyl(x,y,z,r,h,m,g,dir='y',open=false){let a=mesh(new T.CylinderGeometry(r,r,h,r>.95?64:24,1,open),m,x,y,z,g);if(dir==='x')a.rotation.z=PI/2;if(dir==='z')a.rotation.x=PI/2;return a}
function ring(x,y,z,r,t,m,g,dir='y'){let a=mesh(new T.TorusGeometry(r,t,10,64),m,x,y,z,g);if(dir==='y')a.rotation.x=PI/2;if(dir==='x')a.rotation.y=PI/2;return a}
function sphere(x,y,z,r,m,g){return mesh(new T.SphereGeometry(r,16,12),m,x,y,z,g)}
function plane(x,y,z,w,h,m,g){return mesh(new T.PlaneGeometry(w,h),m,x,y,z,g)}
function decal(x,y,z,w,h,str,col='#092d40',bg='',g,sz=.62){let map=texture(1024,256,(c,a,b)=>{if(bg){c.fillStyle=bg;c.fillRect(0,0,a,b)}c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.min(225,sz*256)+'px Arial';c.fillText(str,a/2,b*.54,1000)});let o=plane(x,y,z,w,h,basic(0xffffff,{map,transparent:true,depthWrite:false}),g);o.renderOrder=10;return o}
const soft=texture(256,256,(c,w,h)=>{const g=c.createRadialGradient(128,128,1,128,128,128);g.addColorStop(0,'#071929b0');g.addColorStop(.5,'#071a3044');g.addColorStop(1,'#06172400');c.fillStyle=g;c.fillRect(0,0,w,h)});
function shadow(x,y,z,w,h,k){const o=plane(x,y,z,w,h,basic(0xffffff,{map:soft,transparent:true,opacity:k,depthWrite:false}));o.rotation.x=-PI/2;return o}
const grain=(rx,ry)=>{const tx=texture(1024,512,(c,w,h)=>{
 c.fillStyle='#a8744a';c.fillRect(0,0,w,h);
 for(let i=0;i<260;i++){const y=rand()*h,a=rand()*9,k=rand()*6;c.strokeStyle=rand()<.72?'#3d2010':'#d09a68';c.globalAlpha=.05+rand()*.16;c.lineWidth=.6+rand()*2.6;c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,y+sin(x/w*TAU+k)*a+sin(x/w*TAU*2+k*2)*a*.4);c.stroke()}
 c.globalAlpha=1});tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(rx,ry);return tx};
const ply=std(0xffffff,.82,0,{map:grain(1,1),envMapIntensity:.35}),layers=std(0x6b4a36,.75,0,{map:grain(1,1),envMapIntensity:.4});
const sandMap=texture(1024,512,(c,w,h)=>{c.fillStyle='#d8c39a';c.fillRect(0,0,w,h);for(let i=0;i<15000;i++){c.fillStyle=['#8f744c','#f6e9ca','#b99c6d','#ffffff','#6d5a41'][Math.floor(rand()*5)];c.globalAlpha=.18+rand()*.5;const s=.7+rand()*2;c.fillRect(rand()*w,rand()*h,s,s)}c.globalAlpha=1});
const sand=std(0xffffff,.95,0,{map:sandMap}),plaque=std(0xc99a55,.3,.85),lip=std(0x15191c,.5,.2);
shadow(0,.012,0,127,54,.75);
for(let x of [-41,41])for(let z of [-12,12]){cyl(x,.42,z,1.35,.81,rubber);shadow(x,.02,z,6,6,1)}
box(0,1.46,0,92,1.46,33,layers,.25);box(0,2.22,0,91.92,.14,32.93,ply,.06);
box(-10,2.42,0,67.6,.3,27.8,lip,.12);
box(-10,2.86,0,66.8,.56,26.8,glass).renderOrder=6;
// Low, uneven sand bed with a few pebbles around the edges.
const bedLevel=(x,z)=>3.2+.055*sin(x*.42+z*.3)+.05*sin(x*.17-z*.63)+.12*Math.max(0,Math.abs(z)/13-.55);
const bed=new T.PlaneGeometry(65.6,25.8,84,34);bed.rotateX(-PI/2);
{const q=bed.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,bedLevel(q.getX(i)-10,q.getZ(i)));bed.computeVertexNormals()}
const floor=mesh(bed,sand,-10,0,0);floor.castShadow=false;
box(-10,3.1,0,65.6,.14,25.8,sand).castShadow=false;
for(let i=0;i<46;i++){
 const side=rand()<.5?-1:1,x=-41+62*rand(),z=side*(8.4+4.1*rand()),r=.24+.5*rand()*rand();
 const o=sphere(x,bedLevel(x,z)+r*.22,z,r,std([0xe8e2d4,0x9a9384,0x6f6a62,0xc2a37c,0x54606a][Math.floor(rand()*5)],.6));o.scale.set(1.25,.62,.95);o.rotation.y=rand()*6;
}
for(let s of [-1,1]){
 box(-10,15.6,s*13.2,66.8,25,.5,glass).renderOrder=6;
 box(-10+s*33.15,15.6,0,.5,25,25.9,glass).renderOrder=6;
 // Polished top edges and seams catch the light.
 box(-10,28.12,s*13.2,66.8,.07,.52,edge).renderOrder=7;box(-10+s*33.15,28.12,0,.52,.07,25.9,edge).renderOrder=7;
 for(let q of [-1,1]){box(-10+s*33.38,15.6,q*13.43,.07,25,.07,edge).renderOrder=7;box(-10+s*32.9,15.6,q*12.96,.05,25,.05,edge).renderOrder=7}
}
// Wave scale printed on the front glass, in millimetres from calm water.
const scaleMap=texture(400,640,(c,w,h)=>{c.fillStyle=c.strokeStyle='#ffffff';c.lineWidth=7;c.font='700 58px Arial';c.textBaseline='middle';
 c.beginPath();c.moveTo(20,h/2-280);c.lineTo(20,h/2+280);c.stroke();
 for(let mm=-35;mm<=35;mm+=5){const y=h/2-mm*8,big=mm%10===0;c.beginPath();c.moveTo(18,y);c.lineTo(mm===0?130:big?92:58,y);c.stroke();if(mm%20===0)c.fillText((mm>0?'+':'')+mm+(mm?'':' mm'),mm===0?146:108,y)}});
const gauge=plane(-24,18.58,13.5,5,8,basic(0xffffff,{map:scaleMap,transparent:true,depthWrite:false,depthTest:false}));gauge.renderOrder=9;
box(-9,1.48,16.52,24,1.27,.13,plaque,.06);decal(-9,1.48,16.61,21,1.04,'P R O J E C T   3 2     /     W A V E   P U M P','#2a1a0c','',null,.81);
for(let i of [-20.35,2.35])cyl(i,1.49,16.65,.18,.09,silver,null,'z');
// A submerged paddle turns about a horizontal axle spanning both tank walls.
active=1;
const paddle=group(-35.5,28.78,0);
for(let s of [-1,1]){
 box(-35.5,28.18,13*s,3.3,1.62,1.58,rail,.23);
 cyl(-35.5,28.74,14*s,.75,.36,silver,null,'z');
 cyl(-35.5,28.74,14.25*s,.43,.26,ink,null,'z');
}
cyl(0,0,0,.43,29.4,silver,paddle,'z');
box(0,-13.05,0,.65,18.5,22.8,ivory,.26,paddle);
box(0,-21.98,0,.76,.6,22.81,orange,.2,paddle);
for(let s of [-1,1]){box(0,-4.88,7*s,1,10,1.4,steel,.15,paddle);cyl(0,0,7*s,.91,2,rail,paddle,'z');for(let y of [-6,-9])cyl(.56,y,s*7,.31,.24,silver,paddle,'x')}
box(0,3.5,0,1.1,9,1.5,rail,.16,paddle);cyl(0,8,0,.94,10.8,orange,paddle,'z');
for(let s of [-1,1])cyl(0,8,5.4*s,.94,.3,rail,paddle,'z');
// Transparent chamber fixed to a submerged foot. A rigid stem links plunger and buoy.
active=3;
const px=-2,pz=3;
box(px,3.51,pz,8,.6,6.5,rail,.18);
for(let x of [-3,3])for(let z of [-2.55,2.55])cyl(px+x,3.91,pz+z,.32,.2,silver);
for(let s of [-1,1])box(px+2.36*s,4.94,pz,.44,2.45,1.22,steel,.09);
cyl(px,6.03,pz,2.65,.62,rail);
const barrelStart=groups[3].children.length;
cyl(px,9.4,pz,1.83,6.4,wall,null,'y',true).renderOrder=3;
for(let y of [6.34,12.5])ring(px,y,pz,1.84,.12,ivory);
box(px,12.49,pz,5.5,.21,1.1,ivory,.09);
const chamber=cyl(px,7,pz,1.62,1,liquid);
for(let j=0;j<=14;j++)box(px-.78,6.73+j*.37,pz+1.7,j%5===0?1.08:.53,.052,.05,ink);
const barrelParts=groups[3].children.slice(barrelStart).map(o=>[o,o.position.clone()]);
active=2;
const float=group(px,0,pz);
cyl(0,-4.5,0,.43,9.85,silver,float);
const headStart=float.children.length;
cyl(0,-9.31,0,1.67,.75,rubber,float);cyl(0,-9.19,0,1.72,.23,orange,float);
cyl(0,-8.72,0,1.47,.46,ivory,float);
const seals=float.children.slice(headStart);
cyl(0,-3.08,0,2.5,.38,steel,float);
cyl(0,0,0,6.8,5.42,orange,float);
for(let s of [-1,1]){ring(0,s*2.55,0,6.43,.4,orange,float);cyl(0,s*2.76,0,6.43,.33,orange,float)}
cyl(0,.94,0,6.83,1.15,ivory,float);
cyl(0,3,0,2.25,.31,rail,float);
for(let i=0;i<4;i++)cyl(cos(i*PI/2)*1.68,3.21,sin(i*PI/2)*1.68,.23,.18,silver,float);
cyl(0,3.54,0,1.12,.8,brass,float);cyl(0,9.38,0,.36,12.5,silver,float);
cyl(0,15.68,0,.7,.4,orange,float);
active=8;
for(let s of [-1,1]){
 box(px,27.56,s*13.12,3.4,2.27,1.49,rail,.2);
 box(px,28.75,s*12.7,3.4,.44,2.4,steel,.1);
 cyl(px,27.56,s*13.96,.43,.3,silver,null,'z');
}
box(px,29.09,0,2,.62,27.22,silver,.11);
cyl(px,29.18,pz,1.37,1.08,rail);cyl(px,29.86,pz,.88,.35,brass);
// Receiver on an independent raised stand. The hose end stays above the rim.
active=7;
const rx=34,rz=3;
box(rx,2.59,rz,14,.59,14,rail,.23);
for(let i of [-1,1])for(let j of [-1,1]){
 cyl(rx+5.5*i,10.8,rz+5.5*j,.5,16.3,silver);
 for(let y of [3.28,18.03])cyl(rx+5.5*i,y,rz+5.5*j,.85,.83,rail)
}
box(rx,18.79,rz,14,.92,14,ply,.2);cyl(rx,19.38,rz,5.32,.28,rubber);
cyl(rx,25.26,rz,4,11.44,wall,null,'y',true).renderOrder=4;
cyl(rx,19.64,rz,4,.29,edge);ring(rx,30.99,rz,4.04,.17,edge);
const legs=[],lifted=[];
for(const o of groups[7].children){if(o.geometry.parameters?.height===16.3)legs.push(o);else if(o.position.y>10)lifted.push(o)}
const cupM=std(0x1b9bd6,.08,.04,{transparent:true,opacity:.74,depthWrite:false});
const catchWater=cyl(rx,20,rz,3.86,1,cupM);catchWater.renderOrder=2;
for(let j=0;j<21;j++){const y=20.15+j*.48;box(rx+1.22,y,rz+3.89,j%5===0?1.48:.85,.06,.065,ink)}
decal(rx,18.78,rz+7.02,9,.79,'C O L L E C T O R','#f2fafb','#123143');
lifted.push(...groups[7].children.filter(o=>o.position.y>18&&o!==catchWater&&!lifted.includes(o)));
// Falling water. Each slice left the spout a moment earlier, so it carries that moment's flow.
// It speeds up as it falls and gets thinner: radius = sqrt(Q / (pi v)).
const ROWS=44,AROUND=14,fallM=std(0xa9e6ff,.05,.02,{transparent:true,opacity:.86,envMapIntensity:1.9});
const fallGeo=new T.CylinderGeometry(1,1,1,AROUND,ROWS,true),stream=mesh(fallGeo,fallM,rx,0,rz);stream.renderOrder=3;stream.castShadow=false;stream.frustumCulled=false;
const white=o=>basic(0xffffff,{transparent:true,opacity:o,depthWrite:false});
const drops=Array.from({length:22},()=>{const o=sphere(rx,0,rz,.12,fallM);o.castShadow=false;o.renderOrder=3;return o});
const rings=Array.from({length:4},()=>{const o=ring(rx,20,rz,1,.03,white(.5));o.renderOrder=4;return o});
const foamDots=Array.from({length:26},(_,i)=>{const o=sphere(rx,0,rz,.07+.09*rand(),white(.62));o.userData.seed=rand();o.renderOrder=4;return o});
const cupTop=new T.RingGeometry(.01,3.84,44,16);cupTop.rotateX(-PI/2);
const cupSurface=mesh(cupTop,std(0x4cc0ee,.05,.05,{transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.5}),rx,20,rz);cupSurface.renderOrder=3;
const flowAt=n=>n<=0?0:solve(settings,n).flow;
function pour(n,level){
 const T0=settings.period,t=n*T0,top=31.95+rise,drop=top-level,g=981,p=fallGeo.attributes.position,per=AROUND+1;let q=0,v=0,late=0;
 for(let j=0;j<=ROWS;j++){
  const s=drop*j/ROWS;q=flowAt(n);late=0;
  for(let k=0;k<3;k++){const v0=q/1.131;late=(Math.sqrt(v0*v0+2*g*s)-v0)/g;q=flowAt(n-late/T0)}
  v=Math.sqrt((q/1.131)**2+2*g*s);
  const born=t-late,far=j/ROWS;let r=q>.4?Math.sqrt(q/(PI*Math.max(20,v))):0;
  r*=1+far*(.2*sin(born*95)+.12*sin(born*151+1))*(q<18?2.2:1);
  const ox=far*.09*sin(born*31),oz=far*.08*cos(born*27);
  for(let i=0;i<per;i++){const a=i/AROUND*TAU,w=1+.09*sin(a*3+born*40)*far;p.setXYZ(j*per+i,ox+cos(a)*Math.max(0,r)*w,top-s,oz+sin(a)*Math.max(0,r)*w)}
 }
 p.needsUpdate=true;fallGeo.computeVertexNormals();
 const hit=n-late/T0,power=clamp(q/45);
 drops.forEach((o,i)=>{
  const up=42+26*((i*.618)%1),life=2*up/g,age=((t/life+i*.377)%1)*life,k=clamp(flowAt(hit-age/T0)/45),a=i*2.4+Math.floor(t/life+i*.377)*1.9,out=(5+12*((i*.29)%1))*age;
  o.visible=k>.12;o.position.set(rx+cos(a)*(.3+out),level+(up*age-g*age*age/2)*k,rz+sin(a)*(.3+out));o.scale.setScalar(.45+k*.75)});
 rings.forEach((o,i)=>{const f=(t/.62+i/4)%1,k=clamp(flowAt(hit-f*.62/T0)/45);o.visible=k>.05;o.scale.set(.3+3.35*f,.3+3.35*f,1);o.position.y=level+.05;o.material.opacity=.62*k*(1-f)});
 foamDots.forEach((o,i)=>{const f=(t/.8+o.userData.seed)%1,k=clamp(flowAt(hit-f*.8/T0)/45),a=i*2.4,d=.2+1.1*Math.sqrt((i*.37)%1);
  o.visible=k>.08&&level-base0()>.5;o.position.set(rx+cos(a)*d*(.4+f),Math.max(base0()+.2,level-.05-1.9*k*4*f*(1-f)*(.4+((i*.71)%1))),rz+sin(a)*d*(.4+f))});
 const c=cupTop.attributes.position;for(let i=0;i<c.count;i++){const r=Math.hypot(c.getX(i),c.getZ(i));c.setY(i,power*(.13*sin(r*4.6-t*26)*Math.exp(-r*.42)-.2*Math.exp(-r*r*3)))}
 c.needsUpdate=true;cupTop.computeVertexNormals();cupSurface.position.y=level+.02;
}
const base0=()=>19.71+rise;
// Blue water and travelling pale tracers within clear hoses. Both valves open to the right.
const inletPath=new T.LineCurve3(V(-21,4.86,pz),V(px,4.86,pz));
let outletPath,cursor;
function next(x,y,z,mid){let e=V(x,y,z);outletPath.add(mid?new T.QuadraticBezierCurve3(cursor,V(...mid),e):new T.LineCurve3(cursor,e));cursor=e}
function route(d){
 outletPath=new T.CurvePath();cursor=V(px,4.86,pz);
 next(14.6,4.86,pz);next(17.2,7.46,pz,[17.2,4.86,pz]);next(17.2,31.7+d,pz);next(20.2,34.7+d,pz,[17.2,34.7+d,pz]);next(31.7,34.7+d,pz);next(rx,32.4+d,pz,[rx,34.7+d,pz]);
}
route(0);
// Leave the pipe open inside each valve so the ball and the moving water can be seen.
function pipe(curve,n,r,k){
 const g=new T.TubeGeometry(curve,n,r,k,false),p=g.attributes.position,keep=[];
 const inside=i=>p.getY(i)<6.5&&(Math.abs(p.getX(i)+12.2)<1.75||Math.abs(p.getX(i)-8.2)<1.75);
 for(let i=0;i<g.index.count;i+=3){const a=[0,1,2].map(j=>g.index.getX(i+j));if(!a.some(inside))keep.push(...a)}
 g.setIndex(keep);return g;
}
tube.side=T.FrontSide;
function hose(curve,n){
 const outer=mesh(pipe(curve,n,.8,20),tube,0,0,0);outer.renderOrder=2;
 const inner=mesh(pipe(curve,n,.6,14),std(0x0079bc,.23,.13),0,0,0);
 const marks=Array.from({length:Math.round(curve.getLength()/3.6)},()=>{const o=sphere(0,0,0,.445,basic(0x9dfff7));o.scale.y=1.73;return o});
 marks.tubes=[outer,inner];return marks
}
active=4;const inMarks=hose(inletPath,90);
active=6;const outMarks=hose(outletPath,220);
active=3;
cyl(px,5.32,pz,.81,1.76,ivory);cyl(px,4.86,pz,.87,2.4,ivory,null,'x');
for(let q of [-1,1])cyl(px+1.1*q,4.86,pz,.89,.37,brass,null,'x');
active=4;
cyl(-21.9,4.86,pz,.9,2.6,rail,null,'x');
for(let i=0;i<5;i++)ring(-22.96+i*.42,4.86,pz,.88,.074,silver,null,'x');
const ballMap=texture(512,256,(c,w,h)=>{c.fillStyle='#ff5a1f';c.fillRect(0,0,w,h);c.fillStyle='#fff6e8';c.fillRect(0,h*.43,w,h*.14)});
const spin=(points,m,x,g)=>{const o=mesh(new T.LatheGeometry(points.map(([y,r])=>new T.Vector2(r,y)),64),m,x,0,0,g);o.rotation.z=-PI/2;return o};
const bodyLine=new T.CatmullRomCurve3([[-2,.94],[-1.62,.96],[-1.05,1.24],[-.3,1.42],[.45,1.42],[1.1,1.22],[1.62,.96],[2,.94]].map(([y,r])=>V(y,r,0))).getPoints(48).map(q=>[q.x,q.y]);
const valves=[-12.2,8.2].map((x,i)=>{
 active=4+i;const g=group(x,4.86,pz);
 // Blown-glass body, turned brass seat, hexagonal unions.
 spin(bodyLine,clear(0xd6f7ff,.15),0,g).renderOrder=4;
 const core=spin(bodyLine.map(([y,r])=>[y,r*.93]),clear(0x1f9fe0,.3),0,g);core.renderOrder=3;
 spin([[-1.6,.6],[-1.6,1],[-1.12,1.14],[-.93,1.02],[-.95,.76],[-1.3,.6],[-1.6,.6]],brass,0,g);
 for(let s of [-1,1]){
  const nut=mesh(new T.CylinderGeometry(1.24,1.24,.62,6),brass,2.18*s,0,0,g);nut.rotation.z=PI/2;
  cyl(1.82*s,0,0,1.06,.16,silver,g,'x');cyl(2.62*s,0,0,.95,.3,silver,g,'x');
 }
 // Three guide ribs keep the ball centred and a pin limits its travel.
 for(let k=0;k<3;k++){const a=k*TAU/3+PI/2,o=box(.32,sin(a)*1.13,cos(a)*1.13,1.5,.3,.09,silver,0,g);o.rotation.x=-a+PI/2}
 cyl(1.17,0,0,.09,2.3,silver,g,'z');
 const lamps=[-1.62,1.62].map(u=>{const o=ring(u,0,0,1,.07,basic(0x3b4a52),g,'x');return o});
 const ball=mesh(new T.SphereGeometry(.89,40,28),std(0xffffff,.16,0,{map:ballMap,envMapIntensity:1.4}),-.5,0,0,g);
 const streaks=Array.from({length:26},()=>{const o=sphere(0,0,0,.055,basic(0xe6fdff,{transparent:true,opacity:.95,depthWrite:false}),g);o.scale.set(4.6,1,1);o.renderOrder=6;return o});
 // Cradle with the flow direction on its front face.
 box(0,-1.5,0,4.7,.24,3,lip,.08,g);for(let s of [-1,1])box(1.86*s,-1.12,0,.5,.66,1.5,rail,.08,g);
 decal(0,-1.49,1.52,3.6,.3,i?'O U T L E T  \u25B6':'I N L E T  \u25B6','#e9fbff','',g,.8);
 return {ball,lamps,streaks};
});
const lampOff=new T.Color(0x3b4a52),lampOn=new T.Color(0x58ffd0);
function moveValve({ball,lamps,streaks},open,push,t){
 const k=open*open*(3-2*open);
 // The ball lifts 6.5 mm off its seat, trembles in the flow, and rolls as it travels.
 ball.position.set(-.5+.65*k+.022*k*sin(t*43),.035*k*sin(t*37),.035*k*cos(t*29));ball.rotation.set(.35+.25*k*sin(t*5),.3,-.35-.75*k-.05*k*sin(t*31));
 lamps.forEach(o=>o.material.color.lerpColors(lampOff,lampOn,k));
 streaks.forEach((o,i)=>{
  const f=((i*.618+push)%1+1)%1,u=-1.7+3.4*f,a=((i*.7549)%1)*TAU,d=u-ball.position.x,r=.2+.24*((i*.37)%1)+.72*Math.exp(-((d/.95)**4));
  o.visible=k>.12;o.position.set(u,sin(a)*r,cos(a)*r);o.material.opacity=k*Math.min(1,f*7,(1-f)*7);
 });
}
active=6;
box(20.05,28.47,pz,7,.59,1.96,rail,.15);cyl(17.2,28.49,pz,1.15,1.2,steel);box(23.2,27.41,pz,1.34,2.3,2.08,rail,.16);
for(let y of [7.6,14.2,24.55])cyl(17.2,y,pz,.93,.5,silver);
const raised=[cyl(17.2,31.6,pz,.93,.5,silver),cyl(rx,32.39,pz,.91,.89,rail)];
// Raise or lower the outlet and the cup together when the lift changes.
raised.push(...lifted);raised.forEach(o=>o.userData.baseY=o.position.y);
let rise=0;
function setLift(mm){
 const d=(mm-138.2)/10;if(Math.abs(d-rise)<1e-6)return;rise=d;route(d);
 outMarks.tubes.forEach((o,i)=>{o.geometry.dispose();o.geometry=pipe(outletPath,220,i?.6:.8,i?14:20)});
 raised.forEach(o=>o.position.y=o.userData.baseY+d);
 legs.forEach(o=>{o.scale.y=(16.3+d)/16.3;o.position.y=10.8+d/2});
}
active=9;
for(let x of [px,-12,9])shadow(x,3.36,pz,14,9,.5);
// Moving light patterns on the sand.
const caustic=new T.Mesh(new T.PlaneGeometry(65.4,25.6),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0}},
 vertexShader:'varying vec2 u;void main(){u=uv*vec2(2.55,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 u;uniform float t;void main(){vec2 p=mod(u*8.,6.2832)-250.;vec2 i=p;float c=1.;for(int n=0;n<4;n++){float q=t*(1.-3.5/float(n+1));i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(p.x/(sin(i.x+q)/.005),p.y/(cos(i.y+q)/.005)));}c/=4.;c=1.17-pow(c,1.4);float k=pow(abs(c),8.);gl_FragColor=vec4(vec3(.7,.95,1.)*k*.34,k);}'}));
caustic.rotation.x=-PI/2;caustic.renderOrder=1;add(caustic,-10,3.4,0);
// Fluid surface, front/rear faces, and a continuous meniscus around the tank perimeter.
const W=92,D=20,waterM=std(0x0987ae,.15,.26,{transparent:true,opacity:.54,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
let grid=new T.PlaneGeometry(65.8,25.9,W,D);grid.rotateX(-PI/2);
const water=mesh(grid,waterM,-10,0,0);water.renderOrder=5;water.castShadow=false;
const faceM=clear(0x007898,.22),foam=basic(0xf1ffff,{transparent:true,opacity:.71,depthWrite:false});
let faces=[];
for(let i=0;i<4;i++){
 let n=i<2?W:D,len=i<2?65.8:25.9;
 let f=mesh(new T.PlaneGeometry(len,1,n,1),faceM,-10+(i>=2?(i===2?-32.9:32.9):0),0,i<2?(i?-12.95:12.95):0);
 if(i>=2)f.rotation.y=-PI/2;
 f.renderOrder=5;
 const line=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:n+1},()=>V(0,0,0))),foam);f.add(line);line.renderOrder=7;faces.push({f,n,line})
}
const waterLevel=18.58;
function wave(x,z,a){
 const phase=a-(x-px)*.098;
 return waterLevel-settings.height/20*cos(phase)+Math.min(1,Math.abs(x-px)/9)*settings.height/36*(.082*sin(phase*2+z*.49)+.047*cos(.71*x+a*2+z*.24)+.06*sin(Math.hypot(x-px,z-pz)*1.7-2*a))
}
function waterUpdate(a){
 const b=grid.attributes.position;
 for(let i=0;i<b.count;i++)b.setY(i,wave(b.getX(i)-10,b.getZ(i),a));
 b.needsUpdate=true;grid.computeVertexNormals();
 for(const {f,n,line} of faces){
 let p=f.geometry.attributes.position,lp=line.geometry.attributes.position;
 for(let j=0;j<=n;j++){let d=p.getX(j),v=wave(f.position.x+(n===W?d:0),f.position.z+(n===D?d:0),a);p.setY(j,v);p.setY(j+n+1,3.2);lp.setXYZ(j,d,v,.03)}
 p.needsUpdate=true;lp.needsUpdate=true
 }
}
const bubbles=[];
for(let i=0;i<17;i++)bubbles.push([sphere(0,0,0,.033+rand()*.088,clear(0xeaffff,.62)),rand(),-31+49*rand(),-10+20*rand()]);
function trace(objects,curve,s,open,xFrom,xTo){
 objects.forEach((o,i)=>{
 let u=((i/objects.length+s)%1+1)%1;let p=curve.getPointAt(u);
 o.position.copy(p);o.visible=open&&p.x>xFrom&&p.x<xTo&&Math.abs(p.x+12.2)>1.8&&Math.abs(p.x-8.2)>1.8;
 o.quaternion.setFromUnitVectors(V(0,1,0),curve.getTangentAt(u));
 })
}
function dynamics(cycles,m,dry){
 const t=cycles*settings.period,a=cycles*TAU,up=m.up,k=clamp(Math.abs(m.v)/.025),out=m.down?k:0,inn=up?k:0;setLift(settings.lift);
 const total=Math.floor(cycles)+m.part,fill=m.stroke>0?m.x/m.stroke:0;
 float.position.y=waterLevel+m.x*100;
 paddle.rotation.z=Math.min(1,settings.height/50)*.26*sin(a+.14);
 const top=float.position.y-9.65;
 chamber.scale.y=top-6.21;chamber.position.y=6.21+chamber.scale.y/2;
 moveValve(valves[0],inn,fill*2.2,t);moveValve(valves[1],out,total*2.6,t);caustic.material.uniforms.t.value=20+t*.8;
 trace(inMarks,inletPath,fill*.85,inn>.15,-20.7,-3.4);
 trace(outMarks,outletPath,total*.62,out>.15,-.6,35);
 const factor=settings.bore/32.4;
 barrelParts.forEach(([o,p])=>{o.position.x=px+(p.x-px)*factor;o.position.z=pz+(p.z-pz)*factor;
 if(o.geometry.type==='TorusGeometry')o.scale.set(factor,factor,1);
 else{o.scale.x=factor;o.scale.z=factor}});
 seals.forEach(o=>{o.scale.x=factor;o.scale.z=factor});
 const base=19.71+rise,level=base+m.collected/(Math.PI*3.86**2);
 catchWater.scale.y=Math.max(.001,level-base);catchWater.position.y=base+catchWater.scale.y/2;
 const falling=[stream,cupSurface,...drops,...rings,...foamDots];falling.forEach(o=>o.visible=!dry);if(!dry)pour(cycles,level);
 if(dry){
  for(const o of [...inMarks,...outMarks,...valves[0].streaks,...valves[1].streaks])o.visible=false;
 }
 groups[9].visible=!dry;
 catchWater.visible=!dry&&m.collected>.03;chamber.visible=!dry;
 if(!dry)waterUpdate(a);
 bubbles.forEach(([o,f,x,z])=>{o.position.set(x+.24*sin(t*2+x),4.1+11.62*((t*.11+f)%1),z)});
 return {up,k}
}
