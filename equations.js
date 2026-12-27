// SI units internally. Interface inputs in mm, s, mm, percent. A single-acting pump.
function solve(p,n){
 const {height,period,bore,eff}=p, A=height/2000, area=Math.PI*(bore/2000)**2, eta=eff/100;
 const phase=n-Math.floor(n), a=2*Math.PI*phase, x=-A*Math.cos(a), v=2*Math.PI/period*A*Math.sin(a);
 const swept=area*2*A*1e6, dose=eta*swept, mean=dose/period;
 const reversing=Math.abs(Math.sin(a))<1e-8, up=!reversing&&phase<.5, down=!reversing&&!up;
 const flow=down?-v*area*eta*1e6:0;
 const head=.1382, pressure=1000*9.81*head, load=pressure*area;
 const collected=(Math.floor(n)+(phase<=.5?0:(1+Math.cos(a))/2))*dose;
 return {A,area,phase,x,v:reversing?0:v,swept,dose,mean,head,pressure,load,collected,flow,up,down,
   power:pressure*mean/1000,peak:Math.PI*mean,velocity:2*Math.PI*A/period,
   state:reversing?'Reversal':up?'Suction':'Delivery'};
}
function fullAt(dose){
 const n=500/dose,rest=n%1;
 return rest===0?n:Math.floor(n)+1-Math.acos(2*rest-1)/(2*Math.PI);
}
if(typeof module!=='undefined')module.exports={solve,fullAt};
