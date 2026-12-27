// The diagram, numerical model and plot cursor share a single phase.
const defaults={height:50,period:1.1,bore:32.4,eff:80,mass:350,friction:.5,lift:140},settings={...defaults};
const modes=['Assembly','Exploded view','Simulation','Physics','Analysis'],mi=['Box','Layers','Activity','Axis3d','ChartLine'];
const parts=[
 ['Tank & base','Container','A clear tank holds the water. A rigid base keeps the barrel fixed while the float moves.',[0,0,0],[-27,3,12],[-10,15,0,19,19,80]],
 ['Wave paddle','Waves','Rock the hinged paddle by hand to generate waves. You set the wave height and period.',[-14,15,0],[-35.5,36,0],[-34,21,0,32,14,65]],
 ['Float & plunger','MoveVertical','The buoyant disc lifts the plunger. Its weight, not buoyancy, pushes the water out as the wave falls.',[0,22,0],[-2,19,7],[-2,18,3,18,9,66]],
 ['Pump barrel','Syringe','The stationary barrel encloses the variable water volume below the piston seal.',[0,9,19],[-2,9,4.6],[-2,9,3,14,5,33]],
 ['Inlet valve','MoveRight','The inlet opens on the upstroke. It closes on the return stroke to prevent flow back into the tank.',[-13,6,24],[-12.2,4.86,3],[-12,6,3,15,8,30]],
 ['Outlet valve','MoveRight','This check valve opens during delivery. It holds the water column in the tube during suction.',[13,6,24],[8.2,4.86,3],[8,6,3,12,10,30]],
 ['Delivery tube','Unplug','The primed tube carries water up to the cup. The lift is measured from calm water to its outlet.',[10,13,-9],[23,34.7,3],[23,18,3,17,12,77]],
 ['Measuring cup','GlassWater','The graduated cup collects delivered water. The simulation pauses at 500 mL.',[20,0,0],[34,25,6],[34,24,3,20,15,45]],
 ['Guide bridge','Wrench','The guide constrains the shaft to vertical motion and reduces sideways loads on the plunger.',[0,35,-13],[-2,29,3],[-2,29,0,40,23,48]]
];
const order=[1,2,8,3,4,5,6,7,0],number=i=>String(order.indexOf(i)+1).padStart(2,'0');
const el=$,stage=$('stage'),panel=$('panel'),canvas=$('model'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const icon=(n,d=18)=>'<svg width="'+d+'" height="'+d+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>';
const fillIcons=()=>document.querySelectorAll('[data-ico]').forEach(b=>b.innerHTML=icon(b.dataset.ico));
const put=(id,t)=>{const o=$(id);if(o&&o.textContent!==String(t))o.textContent=t};
function accessible(b,s){b.title=s;b.setAttribute('aria-label',s)}
function rangeFill(o){o.style.setProperty('--p',((+o.value- +o.min)/(+o.max- +o.min)*100)+'%')}
let mode=0,cycles=.72,playing=false,labels=true,lightMode=false,selected=-1,solo=false,amount=0,targetAmount=0,dirty=true,last=0,noticeId,camAnim=false,focus=-1;
const trials=[];
let chartKind='x';
function spec(i){return [
 ['Tank length','660 mm'],['Paddle width','228 mm'],['Moving mass',settings.mass+' g'],['Piston diameter',settings.bore+' mm'],['Check ball diameter','17.8 mm'],['Check ball diameter','17.8 mm'],['Lift',settings.lift+' mm'],['Collection limit','500 mL'],['Bridge span','272 mm']
 ][i]}
const on=(id,fn)=>$(id).onclick=fn;
const status=msg=>{put('notice',msg);clearTimeout(noticeId);noticeId=setTimeout(()=>put('notice',''),2900)};
function action(b,playing,desc){
 const next=playing?'Pause':'Play';
 b.innerHTML=icon(playing?'Pause':'Play',20);accessible(b,next+' '+desc);
}
const modelNote=()=>{playing=false;syncPlay();$('notes').showModal()};
const styleLamp=light(4,21,-40,0x91ceff,1.9),rim=light(-45,33,8,0xb0eeff,.75);
const ground=new T.GridHelper(260,52,0x426379,0x38536a);scene.add(ground);ground.material.transparent=true;ground.material.depthWrite=false;ground.position.y=-.1;
const hemi=scene.children.find(o=>o.isHemisphereLight);
function theme(){
 stage.classList.toggle('light',lightMode);
 $('theme').innerHTML=icon(lightMode?'Moon':'Sun');accessible($('theme'),lightMode?'Switch to studio view':'Switch to light CAD view');
 scene.environmentIntensity=lightMode?.75:.38;sun.intensity=lightMode?2:1.45;hemi.intensity=lightMode?1.15:.38;
 styleLamp.intensity=lightMode?.55:2.6;rim.intensity=lightMode?.2:1;ground.material.opacity=lightMode?.14:.2;
 orange.color.setHex(lightMode?0x136abb:0xf58a26);ply.color.setHex(lightMode?0xa1acb5:0x40576b);layers.color.setHex(lightMode?0x6e8294:0x263949);
 edge.color.setHex(lightMode?0x327d97:0x83bbd1);edge.opacity=lightMode?.47:.68;
 wall.opacity=lightMode?.28:.36;waterM.opacity=lightMode?.42:.5;
 dirty=true;
}
const original=new Map();
groups.slice(0,9).forEach((g,i)=>g.traverse(o=>{if(!o.isMesh)return;o.userData.index=i;
 if(o.material.emissive){const mat=o.material.clone();mat.emissive.setHex(0x12bcab);mat.emissiveIntensity=.3;original.set(o,[o.material,mat])}}));
function highlight(){
 for(const [o,[a,b]] of original){b.color.copy(a.color);o.material=o.userData.index===selected&&!solo?b:a}
 groups.slice(0,9).forEach((g,i)=>g.visible=!solo||i===selected);
 dirty=true;
}
const guideLines=parts.map((p,i)=>{
 const from=V(...p[4]),geo=new T.BufferGeometry().setFromPoints([from,from.clone().add(V(...p[3]))]);
 const o=new T.Line(geo,new T.LineDashedMaterial({color:0x6ba7b5,dashSize:.85,gapSize:.6,transparent:true,opacity:.7,depthTest:false}));o.computeLineDistances();scene.add(o);return o;
});
let width=1,height=1;
const cam=[0,18,0,-23,16,110];let goal=cam.slice();
const framing=()=>Math.max(1,1.95*height/width);
function fit(fast=false){
 const key=$('view').value;
 const presets={default:[0,17.8,0,-23,17,109],front:[0,18,0,0,2,98],side:[0,18,0,88,9,99],top:[0,10,0,0,89,110],pump:[-2,13,3,6,5,55]};
 let g=focus>=0?parts[focus][5].slice():(presets[key]||presets.default).slice();
 if(focus>=0){
   for(let j=0;j<3;j++)g[j]+=amount*parts[focus][3][j];
   g[5]*=Math.max(1,1.12*height/width);if(focus===2){g[1]+=3;g[5]*=1.18}if(focus===0)g[5]*=1.2;
 }else if(key==='pump'){g[5]*=Math.max(1,1.35*height/width)}
 else if(mode===3&&key==='default'){g=[-2,15,3,0,3,64*Math.max(1,1.53*height/width)]}
 else{
   if(mode===1){g[1]=32;g[3]=key==='default'?-19:g[3];g[5]*=1.52}
   g[5]*=framing();
   const tall=Math.max(0,(settings.lift-138.2)/10);g[1]+=tall*.3;g[5]*=1+tall*.012;
   if(height<420)g[5]*=1.08;
 }
 goal=g;camAnim=true;
 if(fast||reduced){cam.splice(0,6,...goal);camAnim=false}dirty=true;
}
function resetCam(fast=false){focus=-1;$('view').value='default';fit(fast)}
function resize(){
 width=stage.clientWidth;height=stage.clientHeight;if(!width||!height)return;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(2900000/(width*height))));
 renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
 if($('view').value!=='custom'||focus>=0)fit(true);dirty=true
}
function setCamera(){
 const [x,y,z,ang,pitch,d]=cam,lon=ang*PI/180,lat=pitch*PI/180;
 camera.position.set(x+d*sin(lon)*cos(lat),y+d*sin(lat),z+d*cos(lon)*cos(lat));camera.lookAt(x,y,z);camera.updateMatrixWorld();
}
function manual(){focus=-1;$('view').value='custom';camAnim=false;dirty=true}
function zoom(f){manual();cam[5]=Math.min(600,Math.max(18,cam[5]*f))}
const pointers=new Map();let drag=null,pinch=0;
const dist=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.onpointerdown=e=>{
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);
 if(pointers.size===1)drag=[e.clientX,e.clientY,cam[3],cam[4]];else{drag=null;pinch=dist()}
};
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){let d=dist();if(pinch&&d)zoom(pinch/d);pinch=d;return}
 if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
 if(Math.hypot(dx,dy)<3)return;
 manual();cam[3]=drag[2]-dx*.33;cam[4]=Math.max(1,Math.min(89,drag[3]+dy*.25))
};
canvas.onpointerup=e=>{
 if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<4&&mode<=1){
  const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)/width*2-1,1-(e.clientY-r.top)/height*2),camera);
  const hit=ray.intersectObjects(groups.slice(0,9).filter(g=>g.visible),true).find(h=>h.object.visible&&h.object.userData.index!=null&&h.object.material!==glass&&h.object.material?.map!==soft);
  if(hit)choose(hit.object.userData.index);
 }
 pointers.delete(e.pointerId);drag=null
};
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null};
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(Math.max(-.25,Math.min(.25,e.deltaY*.0013))))};
canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();manual();cam[3]+=e.key==='ArrowRight'?8:e.key==='ArrowLeft'?-8:0;cam[4]=Math.max(1,Math.min(89,cam[4]+(e.key==='ArrowUp'?6:e.key==='ArrowDown'?-6:0)))}};
function position(i){const pt=V(...parts[i][4]);if(i===2)pt.y=float.position.y;if(i===1)pt.copy(paddle.localToWorld(V(0,8,0)));else pt.add(groups[i].position);if(i===6||i===7)pt.y+=rise;return pt}
function screen(pt){const p=pt.clone().project(camera);return [Math.round((p.x+1)*width/2),Math.round((1-p.y)*height/2),p.z]}
function pins(){
 $('pins').innerHTML=parts.map((p,i)=>'<button data-pin="'+i+'"><b>'+number(i)+'</b>'+p[0]+'</button>').join('');
 document.querySelectorAll('[data-pin]').forEach(o=>o.onclick=()=>{if(mode>1)setMode(0);choose(+o.dataset.pin)});
}
function overlay(m){
 const color=lightMode?'#12605f':'#70e6db',text=lightMode?'#18324c':'#e3f2ff',hot=lightMode?'#a9540f':'#ffb869';
 let html='';
 const line=(x,y,u,v,s,w=1.5)=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+s+'" stroke-width="'+w+'"/>';
 const circle=(x,y,s,r=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+s+'"/>';
 const tag=(x,y,s,col)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+col+'" font-family="Inter" font-weight="600" font-size="12" paint-order="stroke" stroke-width="4" stroke="'+(lightMode?'#f3f6fa':'#122330')+'">'+s+'</text>';
 const spots=mode===1?[[.25,.71],[.13,.28],[.35,.2],[.39,.67],[.27,.885],[.69,.86],[.72,.22],[.88,.67],[.61,.13]]:
 [[.18,.77],[.13,.22],[.37,.19],[.39,.83],[.18,.7],[.6,.825],[.70,.19],[.835,.30],[.6,.25]];
 const compact=width<680||height<425;
 const ids=solo||selected>=0?[selected]:mode===0?[1,2,3,6,7]:mode===1?order:mode===2?[2,3,7]:[];
 const occupied=[];
 Array.from($('pins').children).forEach((o,i)=>{
  o.hidden=true;if(!labels||!ids.includes(i)||mode>=3)return;
  const [x,y,z]=screen(position(i));if(z>1||x<0||x>width||y<0||y>height)return;
  o.hidden=false;o.classList.toggle('on',selected===i);
  const tiny=compact&&selected<0;
  if(o.dataset.tiny!==String(tiny)){o.innerHTML='<b>'+number(i)+'</b>'+(tiny?'':parts[i][0]);o.dataset.tiny=String(tiny)}
  const w=o.offsetWidth,h=o.offsetHeight;
  let xx=spots[i][0]*width, yy=spots[i][1]*height;
  if($('view').value!=='default'||focus>=0){xx=x+(x<width/2?-1:1)*Math.min(width*.2,150);yy=y+(y<height/2?-1:1)*70}
  xx=Math.max(10+w/2,Math.min(width-w/2-12-(yy>height*.32&&yy<height*.68?50:0),xx));
  yy=Math.min(height-(compact?78:55),Math.max(80,yy));
  for(let a=0;a<5&&occupied.some(([u,v,d])=>Math.abs(u-xx)<(d+w)/2+6&&Math.abs(v-yy)<h+4);a++)yy+=yy>height*.55?-34:34;
  occupied.push([xx,yy,w]);o.style.left=xx+'px';o.style.top=yy+'px';
  const edgeX=xx+(x>xx?1:-1)*w*.35;
  html+='<path d="M'+x+' '+y+' L'+(edgeX+x)*.5+' '+yy+' H'+xx+'" stroke="'+(lightMode?'#255574':'#95bdce')+'" stroke-width="1.15" fill="none"/>'+circle(x,y,'#0b263b',5)+circle(x,y,color,3);
 });
 if(mode===3&&labels){
 const [x,y]=screen(position(2)),[bx,by]=screen(position(3));
 const vec=(cx,cy,dy,col,t)=>{const end=cy+dy,s=dy>0?1:-1;return line(cx,cy,cx,end,col,2.8)+'<path d="M'+(cx-6)+' '+(end-9*s)+' L'+cx+' '+end+' L'+(cx+6)+' '+(end-9*s)+'" fill="none" stroke="'+col+'" stroke-width="3"/>'+tag(cx,end+(s>0?19:-9),t,col)};
 const d=Math.min(104,width*.235);
 const size=f=>Math.max(10,Math.min(height*.2,Math.abs(f)*height*.028)),name=(n,f)=>n+' '+Math.abs(f).toFixed(1)+' N';
 if(m.buoyancy>.05)html+=vec(x-d,y,-size(m.buoyancy),color,name('Buoyancy',m.buoyancy));html+=vec(x+d,y,size(m.weight),hot,name('Weight',m.weight));
 if(m.water>.05)html+=vec(bx+d*.62,by+8,-size(m.water),color,name('Water push',m.water));
 for(let i of [4,5]){let [u,v]=screen(position(i)),open=i===4?m.up:m.down;html+=tag(u,v+32,(i===4?'Inlet ':'Outlet ')+(open?'open':'closed'),open?color:text)}
 }
 $('overlay').innerHTML=html;
 let axes='';for(let [i,s,col] of [[0,'X','#f58f87'],[1,'Y','#78dcc4'],[2,'Z','#8ebcff']]){
 const p=V(i===0?1:0,i===1?1:0,i===2?1:0).applyQuaternion(camera.quaternion.clone().invert()),x=43+25*p.x,y=43-25*p.y;
 axes+=line(43,43,x,y,col,1.7)+circle(x,y,col,3)+'<text x="'+(43+p.x*36)+'" y="'+(47-p.y*36)+'" font-size="10" text-anchor="middle" font-family="Menlo" fill="'+col+'">'+s+'</text>'
 }$('axis').innerHTML=axes+circle(43,43,'#e3e8ec',3)
}
function choose(i){
 const oldFocus=focus; selected=selected===i?-1:i;
 if(selected<0){solo=false;resetCam()}
 else if(oldFocus>=0||solo){focus=selected;fit()}
 highlight();details();if(selected>=0&&innerWidth>900&&innerHeight>600)panel.scrollTo({top:panel.scrollHeight,behavior:reduced?'instant':'smooth'})
}
function details(){
 document.querySelectorAll('[data-part]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.part===selected));
 if(selected<0){
 $('detail').innerHTML='<h2>'+(mode?'Inspect the assembly':'Explore the mechanism')+'</h2><p>'+(mode?'Adjust separation below the model. Choose a part to inspect it on its own.':'Select a part in the model or the list. Use Simulation to change wave and pump settings.')+'</p>';return}
 const [name,,desc]=parts[selected];
 $('detail').innerHTML='<h2>'+name+'</h2><p>'+desc+'</p>'+readText(...spec(selected))+'<div class="spread"><button class="secondary" id="focus">'+icon('Focus',16)+'Focus</button><button class="secondary" id="solo" aria-pressed="'+solo+'">'+icon(solo?'Eye':'EyeOff',16)+(solo?'Show all':'Isolate')+'</button><button class="ghost" id="clear">Clear</button></div>';
 on('focus',()=>{focus=selected;$('view').value='custom';fit()});
 on('solo',()=>{solo=!solo;if(solo){focus=selected;$('view').value='custom';fit()}else resetCam();highlight();details()});
 on('clear',()=>choose(selected));
}
const inputs=[
 ['height','Wave height',5,50,1,'mm'],['period','Wave period',.7,6,.1,'s'],['mass','Moving mass (float and piston)',50,600,10,'g'],['bore','Piston diameter',16,45,.2,'mm'],['lift','Lift height',120,250,5,'mm'],['friction','Friction',0,2,.1,'N'],['eff','Volumetric efficiency',50,100,1,'%']
];
const experiments=[
 ['Normal pump',{},'Our design. The float rises and falls, and water reaches the cup on every wave.'],
 ['Faster waves',{period:.8},'About 37% more waves, but only about 6% more water. Each stroke is shorter because the float has less time to move.'],
 ['Tiny waves',{height:12},'The float cannot build enough force to beat the load and friction, so nothing is pumped.'],
 ['Float too light',{mass:100},'Buoyancy lifts it easily, but weight pushes the water up. This float has too little.'],
 ['Cup too high',{lift:250},'More height means more pressure (ρgH) on the piston, so the stroke is shorter.'],
 ['Bigger piston',{bore:45},'Almost twice the area means almost twice the load (ρgHS). The flow falls by about half.']
];
let experiment=0;
const head=(title,desc)=>'<div class="head"><h2>'+title+'</h2><p>'+desc+'</p></div>';
const read=(name,id)=>'<div class="spread read"><span>'+name+'</span><b id="'+id+'"></b></div>';
const section=(name,content)=>'<div class="block"><h3>'+name+'</h3>'+content+'</div>';
const eq=(title,formula,id,copy)=>'<div class="eq"><p>'+title+'</p><div class="spread"><strong>'+formula+'</strong><output id="'+id+'"></output></div><p>'+copy+'</p></div>';
const vals=(v,k=1)=>v.toFixed(k);
function buildPanel(){
 let h='';
 if(mode<2){
 h=head(mode?'Exploded view':'Assembly',mode?'Separate the nine subassemblies along their guide lines.':'Inspect the nine parts of the wave-driven pump.')+
 '<div class="items">'+order.map(i=>'<button data-part="'+i+'" class="row"><span>'+number(i)+'</span>'+icon(parts[i][1],17)+parts[i][0]+icon('ChevronRight',14)+'</button>').join('')+'</div><div class="detail" id="detail"></div>';
 }else if(mode===2){
 h=head('Simulation','Change a value and the forces are solved again. Changes start a new run.')+
 '<div class="block result"><strong id="lpm"></strong><small>litres per minute</small><p id="verdict" role="status"></p></div>'+
 '<div class="block"><h3>Experiments</h3><div class="tries">'+experiments.map((e,i)=>'<button class="secondary" data-try="'+i+'">'+e[0]+'</button>').join('')+'</div></div>'+
 '<div class="block"><div class="spread"><h3>Parameters</h3><button class="ghost" id="defaults">Reset values</button></div>'+
 inputs.map(([key,name,min,max,step,unit])=>'<label class="param"><span class="spread">'+name+'<output id="'+key+'Out">'+settings[key]+' '+unit+'</output></span><input id="'+key+'" aria-label="'+name+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+settings[key]+'"></label>').join('')+'</div>'+
 section('Valve states',read('Inlet valve','ivalve')+read('Outlet valve','ovalve')+read('Instantaneous flow','currentFlow'))+
 section('Collection run',read('Completed cycles','completed')+read('Collected volume','waterTotal')+'<p class="labnote">The cup holds 500 mL. Restart to empty it and reset the clock.</p><button id="empty" class="wide secondary">'+icon('RotateCcw',16)+'Restart run</button>')
 }else if(mode===3){
 h=head('Physics','The float moves only as its forces allow. Arrow lengths show the size of each force.')+
 section('Current stroke','<p id="strokeText"></p>')+
 '<div class="block"><h3>Forces now</h3>'+[['Buoyancy','up'],['Weight','down'],['Water on piston',''],['Friction','']].map(([n],i)=>'<div class="force"><div class="spread read"><span>'+n+'</span><b id="f'+i+'"></b></div><i><u id="b'+i+'"></u></i></div>').join('')+read('Sum of these forces','fnet')+'<p class="labnote">The remaining force speeds up the float and the water, and overcomes water drag on the float.</p></div>'+
 '<div class="block"><h3>Newton’s second law</h3>'+eq('Delivery: float falling','mg − F<sub>b</sub> − ρgHS − f = ma','need','To pump steadily, weight must beat ρgHS + f, shown here.')+eq('Suction: float rising','F<sub>b</sub> − mg − f = ma','fbmax','Buoyancy only lifts the float and refills the cylinder. This is its largest possible value.')+'</div>'+
 '<div class="block"><h3>Load on the piston</h3>'+eq('Pressure difference','Δp = ρgH','dp','H is the lift from calm water to the outlet.')+eq('Water load','F = ρgHS','force','S is piston area. A wider piston or a higher cup needs more force.')+'</div>'+
 '<div class="block"><h3>Motion</h3>'+eq('Piston displacement','x','xp','Measured from rest. It lags the wave and moves less than it.')+eq('Piston velocity','v = dx/dt','vp','Solved step by step from the net force.')+eq('Outlet flow','Q = ηᵥ S max(0, −v)','qp','Only downward motion produces outlet flow.')+'</div>'+
 '<div class="block"><h3>Energy per wave</h3>'+read('Work done lifting water','liftWork')+read('Lost to friction','lost')+read('Check: ρgHV','check')+'</div>'
 }else{
 h=head('Analysis','Solved motion over one wave period. Select a point on either graph to inspect it.')+
 '<div class="block"><div class="spread"><select id="kind" aria-label="Graph variable"><option value="x">Displacement</option><option value="v">Velocity</option><option value="vol">Volume delivered</option></select><output id="xChart"></output></div><svg class="chart" id="cx" viewBox="0 0 320 130" role="img" aria-label="Displacement in millimetres over one wave period"></svg><div class="spread"><h3>Outlet flow</h3><output id="qChart"></output></div><svg class="chart" id="cq" viewBox="0 0 320 130" role="img" aria-label="Outlet flow in millilitres per second over one wave period"></svg></div>'+
 '<div class="block"><div class="spread"><h3>What changes the flow?</h3><select id="study" aria-label="Setting to compare">'+inputs.map(q=>'<option value="'+q[0]+'">'+q[1].replace(/ \(.*/,'')+'</option>').join('')+'</select></div><svg class="chart" id="cs" viewBox="0 0 320 130" role="img" aria-label="Litres per minute against the chosen setting"></svg><p class="labnote">Litres per minute, with every other setting unchanged. The dot is the current design.</p></div>'+
 section('Predicted performance',read('Piston stroke','st')+read('Swept volume','sv')+read('Delivered per cycle','dv')+read('Mean flow rate','mf')+read('Hydraulic power','hp')+'<button id="export" class="secondary wide">'+icon('Download',16)+'Export cycle CSV</button>')+
 section('Compare a bench trial','<p>Enter water collected over complete cycles using the current settings.</p><form id="trial"><div class="fields"><label>Volume (mL)<input required type="number" min="0" max="100000" step="any" id="vol" placeholder="Measured"></label><label>Cycles<input required id="count" type="number" min="1" max="10000" value="5"></label></div><button class="primary wide">Add observation</button></form><div id="trials"></div><p class="labnote">Trials stay in this tab only. Export them before reloading.</p>')
 }
 panel.innerHTML=h;panel.scrollTop=0;
 if(mode<2){document.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>choose(+b.dataset.part));details()}
 if(mode===2){
 inputs.forEach(([key,name,min,max,step,unit])=>{
 const r=$(key);rangeFill(r);r.oninput=()=>{settings[key]=Number(r.value);rangeFill(r);put(key+'Out',settings[key]+' '+unit);experiment=-1;showResult();restart()}
 });
 on('defaults',()=>{Object.assign(settings,defaults);experiment=0;buildPanel();restart()});on('empty',restart);
 document.querySelectorAll('[data-try]').forEach(b=>b.onclick=()=>{experiment=+b.dataset.try;Object.assign(settings,defaults,experiments[experiment][1]);const top=panel.scrollTop;buildPanel();panel.scrollTop=top;playing=true;restart();if(focus<0&&$('view').value==='default')fit()});showResult();
 }
 if(mode===4){
 $('study').value=studyKey;$('study').onchange=e=>{studyKey=e.target.value;study()};study();$('kind').value=chartKind;$('kind').onchange=e=>{chartKind=e.target.value;dirty=true};on('export',exportCycle);$('trial').onsubmit=e=>{
 e.preventDefault();const m=solve(settings,cycles),count=+$('count').value,vol=+$('vol').value;
 trials.push({...settings,count,vol,expected:m.dose*count,error:(vol/(m.dose*count)-1)*100});
 $('vol').value='';showTrials()
 };showTrials();
 for(let id of ['cx','cq'])$(id).onclick=e=>{const r=$(id).getBoundingClientRect();seek(clamp(((e.clientX-r.left)/r.width*320-35)/270))};
 }
}
function showResult(){
 put('lpm',vals(solve(settings,0).mean*.06,2));put('verdict',explain(settings)+(experiment>=0?' '+experiments[experiment][2]:''));
 document.querySelectorAll('[data-try]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.try===experiment));
}
let studyKey='mass';
function study(){
 const [key,,min,max,,unit]=inputs.find(q=>q[0]===studyKey),pts=Array.from({length:25},(_,i)=>{const v=min+(max-min)*i/24;return [v,meanFlow({...settings,[key]:v})]});
 const now=meanFlow(settings),peak=Math.max(.2,now,...pts.map(p=>p[1]))*1.08,x=v=>35+270*(v-min)/(max-min),y=q=>98-82*q/peak;
 const text=(x,v,s,align='middle')=>'<text x="'+x+'" y="'+v+'" font-family="Menlo, monospace" font-size="11.5" fill="#a9bacb" text-anchor="'+align+'">'+s+'</text>';
 let a='';for(let i=0;i<=2;i++)a+='<path d="M35 '+(16+i*41)+'H305" stroke="#30404d"/>'+text(30,20+i*41,(peak*(1-i/2)).toFixed(1),'end');
 for(const f of [0,.5,1])a+=text(x(min+(max-min)*f),117,+(min+(max-min)*f).toFixed(1)+(f===1?' '+unit:''),f===1?'end':'middle');
 $('cs').innerHTML=a+'<path d="'+pts.map((p,i)=>(i?'L':'M')+x(p[0]).toFixed(1)+' '+y(p[1]).toFixed(1)).join('')+'" stroke="#60dfce" fill="none" stroke-width="2.5"/><circle cx="'+x(settings[key])+'" cy="'+y(now)+'" r="5" fill="#ffb66d" stroke="#142633" stroke-width="1.5"/>'
}
function showTrials(){
 $('trials').innerHTML=trials.map((t,i)=>'<div class="eq"><div class="spread"><strong>Trial '+(i+1)+'</strong><button class="ghost" data-drop="'+i+'" aria-label="Remove trial '+(i+1)+'">Remove</button></div><p>'+t.height+' mm wave · '+t.period+' s · '+t.bore+' mm bore · '+t.mass+' g · '+t.lift+' mm lift · '+t.eff+'%</p>'+readText('Measured in '+t.count+' cycles',t.vol+' mL')+readText('Predicted',vals(t.expected,2)+' mL')+readText('Deviation',vals(t.error,2)+'%')+'</div>').join('')+(trials.length?'<button id="trialsCSV" class="wide secondary">'+icon('Download',16)+'Export trials CSV</button>':'');
 document.querySelectorAll('[data-drop]').forEach(b=>b.onclick=()=>{trials.splice(+b.dataset.drop,1);showTrials()});
 if(trials.length)on('trialsCSV',()=>csv('trials',[['height_mm','period_s','bore_mm','volumetric_efficiency_pct','cycles','measured_ml','predicted_ml','relative_error_pct','moving_mass_g','friction_N','lift_mm'],...trials.map(t=>[t.height,t.period,t.bore,t.eff,t.count,t.vol,t.expected,t.error,t.mass,t.friction,t.lift])]))
}
function readText(k,v){return '<div class="spread read"><span>'+k+'</span><b>'+v+'</b></div>'}
function csv(name,rows){
 const link=document.createElement('a');const url=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\r\n')],{type:'text/csv'}));
 link.href=url;link.download='Project-32-'+name+'.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function exportCycle(){
 let rows=[['time_s','phase','stroke','displacement_mm','velocity_mm_s','flow_ml_s','delivered_ml','height_mm','period_s','bore_mm','volumetric_efficiency_pct','static_lift_pa','delivery_load_N','wave_mm','buoyancy_N','weight_N','water_force_N','friction_N','moving_mass_g','lift_mm']];
 for(let i=0;i<=200;i++){
 const u=i/200,m=solve(settings,u);rows.push([vals(u*settings.period,5),u,m.state,vals(m.x*1000,5),vals(m.v*1000,5),vals(m.flow,5),vals(m.collected,5),settings.height,settings.period,settings.bore,settings.eff,m.pressure,m.load,vals(m.wave*1000,5),vals(m.buoyancy,5),vals(m.weight,5),vals(m.water,5),vals(m.friction,5),settings.mass,settings.lift])
 }csv('model-cycle',rows)
}
function chart(q,m){
 const vol=!q&&chartKind==='vol',vel=!q&&chartKind==='v',pos=!q&&!vol&&!vel,c=motion(settings),scale=Math.max(1e-6,q?m.peak:vol?m.dose:vel?m.velocity*1000:Math.max(m.A,c.top,-c.bottom)*1000),themeColor=q?'#ffb66d':'#60dfce';
 const at=u=>solve(settings,Math.min(u,.999999)),y=u=>{const s=at(u);return q?98-82*s.flow/scale:vol?98-82*s.collected/scale:57-41*(vel?s.v:s.x)*1000/scale};
 let a='';for(let i=0;i<90;i++)if(at((i+.5)/90).down)a+='<rect x="'+(35+3*i)+'" y="16" width="3.05" height="82" fill="#ffb66d12"/>';
 const text=(x,v,s,align='middle')=>'<text x="'+x+'" y="'+v+'" font-family="Menlo, monospace" font-size="11.5" fill="#a9bacb" text-anchor="'+align+'">'+s+'</text>';
 for(let k=0;k<=4;k++){
 const x=35+67.5*k;
 a+='<path d="M'+x+' 16V98" stroke="#2b3946"/>';
 if(k%2===0)a+=text(x,117,+(settings.period*k/4).toFixed(2)+(k===4?'s':''))
 }
 for(let i=0;i<=2;i++){
 const v=16+i*41;
 a+='<path d="M35 '+v+'H305" stroke="#30404d"/>';
 a+=text(30,v+4,q||vol?+(scale*(1-i/2)).toFixed(1):+(scale*(1-i)).toFixed(1),'end')
 }
 let d='';for(let i=0;i<=140;i++)d+=(i?'L':'M')+(35+270*i/140).toFixed(1)+' '+y(i/140).toFixed(2);
 const x=35+270*m.phase;
 a+='<path d="'+d+'" stroke="'+themeColor+'" fill="none" stroke-width="2.5"/><path d="M'+x+' 12V98" stroke="#abb7c1" stroke-dasharray="3 3"/><circle cx="'+x+'" cy="'+y(m.phase)+'" r="4.5" fill="'+themeColor+'" stroke="#142633" stroke-width="1.5"/>';
 if(pos){let w='';for(let i=0;i<=70;i++)w+=(i?'L':'M')+(35+270*i/70).toFixed(1)+' '+(57-41*at(i/70).wave*1000/scale).toFixed(2);a+='<path d="'+w+'" stroke="#8fc3ff" fill="none" stroke-width="1.5" stroke-dasharray="4 3"/>'+text(303,12,'dashed: wave','end')}
 $(q?'cq':'cx').innerHTML=a
}
function metrics(){
 const arr=mode===1?[['Parts',''],['Separation','%'],['Tank length','mm'],['Bore','mm']]:[['Wave height','mm'],['Period','s'],['Piston stroke','mm'],['Mean flow','L/min']];
 $('metrics').innerHTML=arr.map(([n,u],i)=>'<div><label>'+n+'</label><strong id="v'+i+'"></strong><small>'+u+'</small></div>').join('')
}
function update(m){
 const nums=mode===1?['09',Math.round(amount*100),'660',settings.bore]:[settings.height,vals(settings.period),vals(m.stroke*1000),vals(m.mean*.06,2)];
 nums.forEach((n,i)=>put('v'+i,n));
 put('stroke',mode===1?'Exploded':m.state);$('marker').classList.toggle('delivery',mode!==1&&m.down);
 if(mode===1){put('timelabel','Separation');put('time',Math.round(amount*100)+'%')}
 else{put('timelabel','Cycle '+(Math.floor(cycles)+1));put('time',vals(m.phase*settings.period,2)+' / '+vals(settings.period,1)+' s')}
 const p=$('progress');p.setAttribute('aria-valuetext',$('time').textContent);p.value=Math.round(1000*(mode===1?amount:m.phase));rangeFill(p);
 if(mode===2){
 for(const [id,opened] of [['ivalve',m.up],['ovalve',m.down]]){put(id,opened?'Open':'Closed');$(id).classList.toggle('hot',opened)}
 put('completed',Math.floor(cycles));put('currentFlow',vals(m.flow,2)+' mL/s');put('waterTotal',vals(m.collected,1)+' mL');
 }
 if(mode===3){
 put('strokeText',m.up?'Buoyancy lifts the float. The chamber expands and water enters through the inlet.':m.down?'The float’s weight pushes the piston down. The inlet closes, the outlet opens and water rises to the cup.':'The forces balance, so the piston waits. Both valves are closed until the wave changes the force enough.');
 const dir=f=>Math.abs(f)<.005?'':f>0?' ↑':' ↓';
 [m.buoyancy,-m.weight,m.water,m.friction].forEach((f,i)=>{put('f'+i,vals(Math.abs(f),2)+' N'+dir(f));$('b'+i).style.width=Math.min(100,Math.abs(f)/7.7*100)+'%';$('b'+i).className=f>0?'':'low'});
 put('fnet',vals(Math.abs(m.net),2)+' N'+dir(m.net));put('need',vals(m.load+settings.friction,2)+' N');put('fbmax',vals(RHO*GRAV*FLOAT_AREA*FLOAT_HEIGHT,2)+' N');
 put('xp',vals(m.x*1000,1)+' mm');put('vp',vals(m.v*1000,1)+' mm/s');put('qp',vals(m.flow,1)+' mL/s');put('dp',vals(m.pressure/1000,3)+' kPa');put('force',vals(m.load,2)+' N');
 const c=motion(settings);put('liftWork',vals(c.work*1000,1)+' mJ');put('lost',vals(c.lost*1000,1)+' mJ');put('check',vals(m.pressure*c.ideal/1000,1)+' mJ')
 }
 if(mode===4){
 put('xChart',chartKind==='vol'?vals(solve(settings,m.phase).collected,2)+' mL':chartKind==='v'?vals(m.v*1000,2)+' mm/s':vals(m.x*1000,2)+' mm');$('cx').setAttribute('aria-label',$('kind').selectedOptions[0].textContent+' over one wave period');put('qChart',vals(m.flow,2)+' mL/s');chart(false,m);chart(true,m);put('st',vals(m.stroke*1000,1)+' mm');put('sv',vals(m.swept,2)+' mL');put('dv',vals(m.dose,2)+' mL');put('mf',vals(m.mean,2)+' mL/s');put('hp',vals(m.power,2)+' mW')
 }
}
let separating=false;
function syncPlay(){
 action($('play'),mode===1?separating:playing,mode===1?'separation':'simulation');
 if(mode===1&&!separating)accessible($('play'),amount>.5?'Reassemble model':'Explode model');
 accessible($('zero'),mode===1?'Reassemble model':'Restart run');$('clockSet').hidden=mode===1;
}
function restart(){cycles=0;dirty=true;syncPlay()}
function seek(u){
 if(mode===1){separating=false;amount=targetAmount=u;if(focus>=0)fit(true)}
 else{playing=false;cycles=Math.min(Math.floor(cycles)+Math.min(.999999,u),fullAt(settings))}
 syncPlay();dirty=true
}
function play(){
 if(mode===1){if(separating)separating=false;else{separating=true;targetAmount=amount>.5?0:1;if(focus<0)resetCam()}}
 else{if(!playing&&solve(settings,cycles).collected>=499.99)cycles=0;playing=!playing}
 syncPlay();dirty=true
}
function setMode(i){
 const prev=mode;mode=i;solo=false;selected=-1;focus=-1;separating=false;
 $('labels').hidden=i===4;$('hint').hidden=i===3;
 if(i===1){playing=false;amount=reduced?1:0;targetAmount=1;separating=!reduced}
 else{amount=targetAmount=0;if(i===2&&prev!==2)playing=!reduced}
 $('progress').setAttribute('aria-label',mode===1?'Separation':'Cycle position');
 document.querySelectorAll('[data-mode]').forEach(o=>o.setAttribute('aria-pressed',i===+o.dataset.mode));
 resetCam();highlight();buildPanel();metrics();syncPlay();dirty=true;
}
$('modes').innerHTML=modes.map((n,i)=>'<button data-mode="'+i+'">'+icon(mi[i],17)+'<span>'+n+'</span></button>').join('');
document.querySelectorAll('[data-mode]').forEach(o=>o.onclick=()=>setMode(+o.dataset.mode));
on('play',play);on('zero',()=>mode===1?seek(0):restart());on('home',()=>{solo=false;highlight();resetCam();if(mode<2)details()});
on('help',modelNote);on('dismiss',()=>$('notes').close());
on('labels',()=>{labels=!labels;$('labels').setAttribute('aria-pressed',labels);dirty=true});
on('theme',()=>{lightMode=!lightMode;theme();highlight()});
on('in',()=>zoom(.84));on('out',()=>zoom(1/.84));
on('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{status('Use the browser fullscreen command on this device.')}});
document.onfullscreenchange=()=>{$('full').innerHTML=icon(document.fullscreenElement?'Minimize':'Maximize');accessible($('full'),document.fullscreenElement?'Exit fullscreen':'Fullscreen')};
$('progress').oninput=e=>seek(+e.target.value/1000);
$('view').onchange=()=>{solo=false;highlight();if(mode<2)details();focus=-1;fit()};
document.onkeydown=e=>{
 if($('notes').open||e.altKey||e.metaKey||e.ctrlKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();play()}
 if(/^[1-5]$/.test(e.key))setMode(+e.key-1);
 if(e.key==='Escape'&&selected>=0)choose(selected)
};
function animate(now){
 const dt=Math.min(.12,Math.max(0,(now-last)/1000));last=now;
 if(playing&&!document.hidden){
 cycles+=dt*Number($('rate').value)/settings.period;
 const limit=fullAt(settings);
 if(cycles>=limit){cycles=limit;playing=false;syncPlay();status('500 mL collected. Press play for a new run.')}
 dirty=true
 }
 if(separating){
 const d=targetAmount-amount;amount+=Math.sign(d)*Math.min(Math.abs(d),dt*.68);dirty=true;
 if(Math.abs(targetAmount-amount)<.0001){amount=targetAmount;separating=false;syncPlay()}
 if(focus>=0)fit(true)
 }
 if(camAnim){
 camAnim=false;for(let i=0;i<6;i++){cam[i]+=(goal[i]-cam[i])*(1-Math.exp(-dt*10));if(Math.abs(goal[i]-cam[i])>.012)camAnim=true;else cam[i]=goal[i]}dirty=true
 }
 if(dirty&&width>1){
 const m=solve(settings,cycles);
 parts.forEach((p,i)=>{groups[i].position.set(...p[3]).multiplyScalar(amount);const l=guideLines[i];l.visible=mode===1&&amount>.01&&!solo;l.geometry.setDrawRange(0,2);if(l.visible){const q=V(...p[4]).add(groups[i].position);l.geometry.attributes.position.setXYZ(1,q.x,q.y,q.z);l.geometry.attributes.position.needsUpdate=true}});
 dynamics(cycles,m,mode===1||solo);setCamera();renderer.render(scene,camera);overlay(m);update(m);dirty=false
 }
 requestAnimationFrame(animate)
}
fillIcons();theme();pins();setMode(0);new ResizeObserver(resize).observe(stage);resize();requestAnimationFrame(animate);
