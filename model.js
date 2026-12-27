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
const ply=std(0x465867,.58,.6),layers=std(0x263847,.48,.6);
shadow(0,.012,0,127,54,.75);
for(let x of [-41,41])for(let z of [-12,12]){cyl(x,.42,z,1.35,.81,rubber);shadow(x,.02,z,6,6,1)}
box(0,1.46,0,92,1.46,33,layers,.25);box(0,2.22,0,91.92,.14,32.93,ply,.06);
box(-10,2.46,0,66.9,.35,26.85,rubber,.16);
box(-10,2.85,0,66.4,.46,26.4,std(0x507381),.12);
box(-10,3.13,0,65.9,.14,25.96,std(0x214155));
for(let s of [-1,1]){
 box(-10,15.5,s*13.1,66.4,24.8,.28,glass).renderOrder=6;
 box(-10,27.9,s*13.1,66.5,.14,.31,edge);
 box(-10+s*33.1,15.5,0,.28,24.8,26.4,glass).renderOrder=6;
 box(-10+s*33.1,27.9,0,.32,.14,26.45,edge);
 for(let q of [-1,1]){box(-10+s*33.07,15.5,q*13.07,.22,24.8,.22,edge);box(-10+s*33,3.37,q*13,1.4,1.5,1.4,rail,.15)}
}
box(-9,1.48,16.52,24,1.27,.13,rail,.06);decal(-9,1.48,16.61,21,1.04,'P R O J E C T   3 2     /     W A V E   P U M P','#ffffff','',null,.81);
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
const catchWater=cyl(rx,20,rz,3.86,1,liquid);
for(let j=0;j<21;j++){const y=20.15+j*.48;box(rx+1.22,y,rz+3.89,j%5===0?1.48:.85,.06,.065,ink)}
decal(rx,18.78,rz+7.02,9,.79,'C O L L E C T O R','#f2fafb','#123143');
lifted.push(...groups[7].children.filter(o=>o.position.y>18&&o!==catchWater&&!lifted.includes(o)));
const stream=cyl(rx,29,rz,.23,1,liquid);
let splashes=Array.from({length:9},()=>sphere(rx,0,rz,.103,liquid));
const ripple=ring(rx,20,rz,1,.045,ivory);
// Blue water and travelling pale tracers within clear hoses. Both valves open to the right.
const inletPath=new T.LineCurve3(V(-21,4.86,pz),V(px,4.86,pz));
let outletPath,cursor;
function next(x,y,z,mid){let e=V(x,y,z);outletPath.add(mid?new T.QuadraticBezierCurve3(cursor,V(...mid),e):new T.LineCurve3(cursor,e));cursor=e}
function route(d){
 outletPath=new T.CurvePath();cursor=V(px,4.86,pz);
 next(14.6,4.86,pz);next(17.2,7.46,pz,[17.2,4.86,pz]);next(17.2,31.7+d,pz);next(20.2,34.7+d,pz,[17.2,34.7+d,pz]);next(31.7,34.7+d,pz);next(rx,32.4+d,pz,[rx,34.7+d,pz]);
}
route(0);
function hose(curve,n){
 const outer=mesh(new T.TubeGeometry(curve,n,.8,20,false),tube,0,0,0);outer.renderOrder=2;
 const inner=mesh(new T.TubeGeometry(curve,n,.6,14,false),std(0x0079bc,.23,.13),0,0,0);
 const marks=Array.from({length:Math.round(curve.getLength()/3.6)},()=>{const o=sphere(0,0,0,.445,basic(0x9dfff7));o.scale.y=1.73;return o});
 marks.tubes=[outer,inner];return marks
}
active=4;const inMarks=hose(inletPath,16);
active=6;const outMarks=hose(outletPath,140);
active=3;
cyl(px,5.32,pz,.81,1.76,ivory);cyl(px,4.86,pz,.87,2.4,ivory,null,'x');
for(let q of [-1,1])cyl(px+1.1*q,4.86,pz,.89,.37,brass,null,'x');
active=4;
cyl(-21.9,4.86,pz,.9,2.6,rail,null,'x');
for(let i=0;i<5;i++)ring(-22.96+i*.42,4.86,pz,.88,.074,silver,null,'x');
const balls=[];
for(let x of [-12.2,8.2]){
 active=x<0?4:5;
 cyl(x,4.86,pz,1.19,4.32,wall,null,'x',true).renderOrder=3;
 for(let s of [-1,1]){
 cyl(x+2.06*s,4.86,pz,1.24,.65,rail,null,'x');cyl(x+2.6*s,4.86,pz,.83,.74,brass,null,'x');
 ring(x+2.8*s,4.86,pz,.83,.085,silver,null,'x');
 }
 cyl(x-1.42,4.86,pz,.99,.28,ivory,null,'x');
 const ball=sphere(x,4.86,pz,.89,orange);balls.push(ball);
 box(x,3.41,pz,5.32,.45,3.98,rail,.12);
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
 outMarks.tubes.forEach((o,i)=>{o.geometry.dispose();o.geometry=new T.TubeGeometry(outletPath,150,i?.6:.8,i?14:20,false)});
 raised.forEach(o=>o.position.y=o.userData.baseY+d);
 legs.forEach(o=>{o.scale.y=(16.3+d)/16.3;o.position.y=10.8+d/2});
}
active=9;
for(let x of [px,-12,9])shadow(x,3.22,pz,14,9,.77);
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
 const t=cycles*4,a=cycles*TAU,up=m.up,k=clamp(Math.abs(m.v)/.025),out=m.down?k:0,inn=up?k:0;setLift(settings.lift);
 const total=Math.floor(cycles)+m.part,fill=m.stroke>0?m.x/m.stroke:0;
 float.position.y=waterLevel+m.x*100;
 paddle.rotation.z=Math.min(1,settings.height/50)*.26*sin(a+.14);
 const top=float.position.y-9.65;
 chamber.scale.y=top-6.21;chamber.position.y=6.21+chamber.scale.y/2;
 balls[0].position.x=-12.2-.58+1.57*inn;balls[1].position.x=8.2-.58+1.57*out;
 trace(inMarks,inletPath,fill*.85,inn>.15,-20.7,-3.4);
 trace(outMarks,outletPath,total*.62,out>.15,-.6,35);
 const factor=settings.bore/32.4;
 barrelParts.forEach(([o,p])=>{o.position.x=px+(p.x-px)*factor;o.position.z=pz+(p.z-pz)*factor;
 if(o.geometry.type==='TorusGeometry')o.scale.set(factor,factor,1);
 else{o.scale.x=factor;o.scale.z=factor}});
 seals.forEach(o=>{o.scale.x=factor;o.scale.z=factor});
 const base=19.71+rise,level=base+m.collected/(Math.PI*3.86**2);
 catchWater.scale.y=Math.max(.001,level-base);catchWater.position.y=base+catchWater.scale.y/2;
 stream.visible=out>.01;stream.scale.set(.2+out*.8,32.21+rise-level,.2+out*.8);stream.position.y=level+stream.scale.y/2;
 ripple.visible=out>.01;ripple.scale.setScalar(1.4+.89*sin(t*10));ripple.position.y=level+.035;
 splashes.forEach((o,i)=>{const f=(t*2.44+i*.192)%1;o.visible=out>.2;o.position.set(rx+cos(i*2.8)*f*1.9,level+4*f*(1-f)*out,rz+sin(i*2.8)*f*1.9)});
 if(dry){
  for(const o of [...inMarks,...outMarks,...splashes,stream,ripple])o.visible=false;
 }
 groups[9].visible=!dry;
 catchWater.visible=!dry&&m.collected>.03;chamber.visible=!dry;
 if(!dry)waterUpdate(a);
 bubbles.forEach(([o,f,x,z])=>{o.position.set(x+.24*sin(t*3+x),4.1+11.62*((t*.137+f)%1),z)});
 return {up,k}
}
