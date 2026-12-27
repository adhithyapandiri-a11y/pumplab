const {solve,fullAt}=require('./equations.js'),assert=require('node:assert/strict');
function near(a,b,tol=1e-8){assert.ok(Math.abs(a-b)<tol,a+' != '+b)}
let cases=0;
for (const height of [6,24,36]) for (const period of [1.5,4,8]) for(const bore of [16,32.4,36]) for(const eff of [50,90,100]){
 const p={height,period,bore,eff}, m=solve(p,0);
 near(m.swept,Math.PI*(bore/2)**2*height/1000);
 near(m.dose,m.swept*eff/100);near(m.pressure,1355.742);
 near(solve(p,.5).x,m.A);near(solve(p,1).x,-m.A);
 near(solve(p,.25).flow,0);near(solve(p,.75).flow,m.mean*Math.PI);
 near(solve(p,1).collected,m.dose);
 near(solve(p,fullAt(m.dose)).collected,500);
 near(m.load,m.pressure*m.area);
 let area=0,last=0;
 for(let i=0;i<=1000;i++){const step=solve(p,i/1000);
 assert(!(step.up&&step.down));assert(step.collected>=last-1e-9);last=step.collected;area+=step.flow*period/1000}
 near(area,m.dose,.001);cases++;
}
console.log('Passed',cases,'parameter sets including numerical integration, load and collection stop.');
