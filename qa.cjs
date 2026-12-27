const pup=require('puppeteer-core'),assert=require('node:assert'),url=require('url');
(async()=>{
const browser=await pup.launch({executablePath:process.env.CHROME32,args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});page.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 const wait=t=>new Promise(r=>setTimeout(r,t)),snap=async (s,t=450)=>{await wait(t);await page.screenshot({path:'/tmp/lab-'+s+'.jpg',quality:93})};
 await page.setViewport({width:1440,height:900});await page.goto(url.pathToFileURL(process.cwd()+'/index.html').href);
 await snap('first',1000);
 console.log(await page.evaluate(()=>[document.body.innerText.slice(0,550),document.body.innerHTML.includes('undefined</svg>')]));
 if(errors.length)throw Error(errors[0]);
 const click=async s=>{await page.click(s)},mode=async i=>click('[data-mode="'+i+'"]'),slide=async(sel,n)=>page.$eval(sel,(e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))},n);
 await mode(1);await snap('explode',2800);
 await mode(2);await snap('sim',1600);await click('#play');await slide('#period',2.5);await slide('#bore',22);await slide('#height',25);await slide('#progress',720);
 await mode(3);await snap('physics',1500);
 await mode(4);await snap('analysis',1500);
 await page.type('#vol','42');await click('#trial button');await wait(200);console.log(await page.$eval('#trials',b=>b.innerText));
 await mode(0);await click('#theme');await click('[data-part="2"]');await click('#solo');await snap('solo',1400);
 await click('#clear');await click('#theme');
 for(let w of [1024,768,390,320]){await page.setViewport({width:w,height:810});await snap(w,800);console.log(w,await page.evaluate(()=>[document.body.scrollWidth,document.querySelector('nav').scrollWidth,document.querySelector('main').getBoundingClientRect().width]))}
 console.log('errors',errors);
}finally{await browser.close()}
})()
