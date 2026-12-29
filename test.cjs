const {solve,moments,fullAt,motion,integrate,explain}=require('./equations.js'),assert=require('node:assert/strict');
function near(a,b,tol=1e-8,name=''){assert.ok(Math.abs(a-b)<=tol,name+' '+a+' != '+b)}
const base={height:50,period:1.1,bore:32.4,eff:80,mass:350,friction:.5,lift:140};
let cases=0;
for(const height of [10,30,50])for(const period of [.8,1.1,2,4])for(const bore of [20,32.4,45])for(const mass of [100,350,600]){
 const p={...base,height,period,bore,mass},c=motion(p),m=solve(p,0);
 near(m.load,1000*9.81*.14*Math.PI*(bore/2000)**2);near(m.weight,mass/1000*9.81);
 // Conservation of volume and energy over one settled cycle.
 near(c.ideal,c.area*c.stroke*1e6,Math.max(.06,c.ideal*.002),'volume');
 near(c.work,1000*9.81*.14*c.ideal*1e-6,1e-9,'energy');
 near(c.rows[0][0],c.rows.at(-1)[0],2e-4,'repeats');
 assert(c.stroke<=height/1000*1.25+1e-6);
 let sum=0,last=0;
 for(let i=0;i<=1200;i++){const s=solve(p,i/1200);assert(!(s.up&&s.down));assert(s.collected>=last-1e-9);last=s.collected;if(i<1200)sum+=s.flow*period/1200}
 near(sum,m.dose,Math.max(.02,m.dose*.01),'flow integral');near(solve(p,1).collected,m.dose,1e-6);
 // The five forces on the float add up to the net force, which is zero at top speed unless a stop is hit.
 for(let i=0;i<20;i++){const s=solve(p,i/20);near(s.net,s.buoyancy-s.weight+s.water+s.friction+s.drag,1e-9,'net force')}
 const at=moments(p);assert(at.every((v,i)=>!i||v>=at[i-1])&&at[3]<at[0]+1+1e-9,'moments in order');
 const full=fullAt(p);if(full<Infinity)near(solve(p,full).collected,500,1e-3);
 cases++;
}
// Reference values from the separate Python model of the same pump (tabletop_pump_simulation.py).
for(const [mass,height,period,stroke,flow] of [[350,50,60/55,38.4,1393],[100,50,60/55,5.2,189],[350,30,60/55,20.1,731],[350,50,2,43.4,859]]){
 const m=solve({...base,mass,height,period},0);near(m.stroke*1000,stroke,.5,'stroke');near(m.mean*60,flow,flow*.02+3,'flow');
}
// With almost no load, slow waves carry the piston the full wave height.
near(integrate({...base,height:30,period:6,bore:5,friction:0}).stroke,.03,.0008,'follows wave');
assert.equal(fullAt({...base,height:5}),Infinity);assert.match(explain({...base,mass:60}),/cannot beat/);
console.log('Passed',cases,'parameter sets: volume, energy, valves, flow integral, collection stop and Python reference.');
