const pup=require('puppeteer-core'),url=require('url'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await pup.launch({executablePath:process.env.CHROME32,args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewport({width:1440,height:900});await page.goto(url.pathToFileURL(path.resolve('index.html')).href);
 const wait=t=>new Promise(r=>setTimeout(r,t));
 await wait(2300);await page.screenshot({path:'preview.jpg',quality:96});
 await page.click('[data-mode="1"]');await wait(2450);
 await page.screenshot({path:'/tmp/lab-exfinal.jpg',quality:90});
 await page.click('[data-mode="2"]');await page.click('#play');await page.click('#zero');await page.select('#rate','2');await page.click('#play');
 await wait(1200);assert.notEqual(await page.$eval('#time',e=>e.textContent),'0.00 / 1.1 s');
 await page.click('#play');
 for (const [v,inv,outv] of [[350,'Open','Closed'],[608,'Closed','Closed'],[850,'Closed','Open']]){
 await page.$eval('#progress',(e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},v);
 await wait(300);assert.equal(await page.$eval('#ivalve',e=>e.textContent),inv);assert.equal(await page.$eval('#ovalve',e=>e.textContent),outv);
 }
 assert.deepEqual(errors,[]);console.log('Playback and valve phases pass.');
 }finally{await browser.close()}
})()
