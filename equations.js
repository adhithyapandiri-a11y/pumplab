// SI units internally. Interface inputs in mm, s, g, N, percent. A single-acting pump.
// The float's motion is solved from its forces (Newton's second law) with small time steps.
// After a few waves the motion repeats, so one settled cycle is stored and replayed.
const RHO=1000,GRAV=9.81,FLOAT_AREA=Math.PI*.068**2,FLOAT_HEIGHT=.054;
const HOSE_BORE=.012,HOSE_AREA=Math.PI*.006**2,VALVE_AREA=1.13e-4,INLET_LENGTH=.1;
const WATER_DRAG=8,ADDED_MASS=.4,TRAVEL_LIMIT=.025,SAMPLES=600;
const pistonArea=p=>Math.PI*(p.bore/2000)**2,staticLoad=p=>RHO*GRAV*p.lift/1000*pistonArea(p);
// Force needed to push water through a hose, its bends and one valve at piston speed v.
function hoseForce(v,length,bends,area){
 const u=Math.abs(v)*area/HOSE_AREA,w=Math.abs(v)*area/VALVE_AREA,re=u*HOSE_BORE/1e-6+1;
 const f=re<2300?64/re:.316/re**.25;
 return (RHO*u*u/2*(f*length/HOSE_BORE+bends)+.75*RHO*w*w)*area;
}
function integrate(p,quick=false){
 const area=pistonArea(p),mass=p.mass/1000,weight=mass*GRAV,A=p.height/2000,omega=2*Math.PI/p.period;
 const outlet=.36+p.lift/1000,load=staticLoad(p),ratio=(area/HOSE_AREA)**2;
 const mUp=mass+ADDED_MASS+RHO*INLET_LENGTH*HOSE_AREA*ratio,mDown=mass+ADDED_MASS+RHO*outlet*HOSE_AREA*ratio;
 const n=Math.ceil(p.period/(quick?.0008:.0003)/SAMPLES)*SAMPLES,dt=p.period/n,every=n/SAMPLES,most=60;
 let x=0,v=0,start=1,final=false,vol=0,stop=false,under=false,work=0,lost=0;const rows=[];
 // Repeat waves until the float returns to the same place, then record one more.
 for(let k=0;k<most&&!final;k++){final=k===most-1||(k>3&&Math.abs(x-start)<5e-6);start=x;if(final){vol=work=lost=0;stop=under=false}
 for(let i=0;i<=(final?n:n-1);i++){
  const a=2*Math.PI*i/n,wave=-A*Math.cos(a),waveV=A*omega*Math.sin(a);
  const draft=Math.min(FLOAT_HEIGHT,Math.max(0,mass/(RHO*FLOAT_AREA)+wave-x)),buoyancy=RHO*GRAV*FLOAT_AREA*draft;
  const push=buoyancy-weight-WATER_DRAG*(v-waveV);if(draft>=FLOAT_HEIGHT)under=true;
  let water=0,rub=0,acc=0;
  if(v>0||(v===0&&push>p.friction)){water=-hoseForce(v,INLET_LENGTH,1.5,area);rub=-p.friction;acc=(push+water+rub)/mUp}
  else if(v<0||(v===0&&push<-p.friction-load)){water=load+hoseForce(v,outlet,3,area);rub=p.friction;acc=(push+water+rub)/mDown}
  else{water=Math.min(Math.max(-push,0),load);rub=-push-water}
  if(final&&i%every===0)rows.push([x,v,vol,buoyancy,water,rub,wave,-WATER_DRAG*(v-waveV)]);
  if(i===n)break;
  let next=v+acc*dt;if(v*next<0)next=0;v=next;x+=v*dt;
  if(Math.abs(x)>TRAVEL_LIMIT){x=Math.sign(x)*TRAVEL_LIMIT;v=0;stop=true}
  if(v<0){vol-=v*area*dt*1e6;work-=load*v*dt}
  lost+=p.friction*Math.abs(v)*dt;
 }}
 const xs=rows.map(r=>r[0]),vs=rows.map(r=>r[1]);
 return {rows,area,load,weight,stop,under,work,lost,ideal:vol,top:Math.max(...xs),bottom:Math.min(...xs),stroke:Math.max(...xs)-Math.min(...xs),speed:Math.max(...vs.map(Math.abs)),down:Math.max(0,...vs.map(q=>-q))};
}
const solved=new Map();
function motion(p,quick=false){
 const key=[p.height,p.period,p.bore,p.mass,p.friction,p.lift,quick].join('|');
 if(!solved.has(key)){if(solved.size>300)solved.clear();solved.set(key,integrate(p,quick))}
 return solved.get(key);
}
function solve(p,n){
 const c=motion(p),eta=p.eff/100,phase=n-Math.floor(n),s=phase*SAMPLES,i=Math.min(SAMPLES-1,Math.floor(s)),k=s-i;
 const [x,v,vol,buoyancy,water,rub,wave,drag]=c.rows[i].map((q,j)=>q+(c.rows[i+1][j]-q)*k);
 const moving=Math.abs(v)>2e-4,up=moving&&v>0,down=moving&&v<0,dose=eta*c.ideal,mean=dose/p.period;
 return {A:p.height/2000,area:c.area,phase,x,v:moving?v:0,wave,swept:c.area*c.stroke*1e6,dose,mean,stroke:c.stroke,
  head:p.lift/1000,pressure:RHO*GRAV*p.lift/1000,load:c.load,weight:c.weight,buoyancy,water,friction:rub,drag,
  net:buoyancy-c.weight+water+rub+drag,part:c.ideal>0?vol/c.ideal:0,collected:(Math.floor(n)+(c.ideal>0?vol/c.ideal:0))*dose,
  flow:down?-v*c.area*eta*1e6:0,up,down,stop:c.stop,under:c.under,
  power:RHO*GRAV*p.lift/1000*mean/1000,peak:c.down*c.area*eta*1e6,velocity:c.speed,
  state:up?'Suction':down?'Delivery':'Paused'};
}
// Number of cycles at which the 500 mL cup is full.
function fullAt(p){
 const {dose}=solve(p,0);if(dose<.01)return Infinity;
 let lo=Math.floor(500/dose),hi=lo+1;
 for(let i=0;i<50;i++){const mid=(lo+hi)/2;if(solve(p,mid).collected<500)lo=mid;else hi=mid}
 return hi;
}
// Four moments that explain one wave: fastest rise, top, fastest fall, bottom. Returned in time order.
function moments(p){
 const r=motion(p).rows,most=f=>{let k=0;for(let i=1;i<SAMPLES;i++)if(f(r[i])>f(r[k]))k=i;return k/SAMPLES};
 const at=[most(q=>q[1]),most(q=>q[0]),most(q=>-q[1]),most(q=>-q[0])];
 for(let i=1;i<4;i++)while(at[i]<at[i-1])at[i]++;
 return at;
}
const meanFlow=p=>{const c=motion(p,true);return c.ideal*p.eff/100/p.period*.06};
// One plain sentence on what limits the pump.
function explain(p){
 const m=solve(p,0),need=m.load+p.friction;
 if(m.stop)return 'The float hits its travel stop. Use smaller or slower waves.';
 if(m.mean*.06<.025)return m.weight<need?'The weight ('+m.weight.toFixed(1)+' N) cannot beat water pressure plus friction ('+need.toFixed(1)+' N).':'These waves are too small to move the piston against the load.';
 if(m.under)return 'It pumps, but the float goes fully underwater at times. Try a lighter one.';
 return 'The piston moves '+(m.stroke*1000).toFixed(0)+' mm for a '+p.height+' mm wave.';
}
if(typeof module!=='undefined')module.exports={solve,moments,fullAt,motion,integrate,meanFlow,explain,staticLoad};
