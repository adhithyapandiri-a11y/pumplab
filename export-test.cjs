const pup=require('puppeteer-core'),assert=require('node:assert/strict'),url=require('url'),fs=require('fs'),os=require('os'),path=require('path');
(async()=>{
const browser=await pup.launch({executablePath:process.env.CHROME32,args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const wait=t=>new Promise(r=>setTimeout(r,t)),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pump32-'));
 const client=await page.createCDPSession();await client.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
 await page.setViewport({width:1260,height:788});await page.goto(url.pathToFileURL(path.resolve('index.html')).href);
 const click=async s=>page.click(s);
 await click('[data-mode="4"]');await click('#export');await page.type('#vol','125');await click('#trial button');await click('#trialsCSV');await wait(600);
 const read=name=>fs.readFileSync(path.join(dir,'Project-32-'+name+'.csv'),'utf8').split('\r\n');
 const data=read('model-cycle'),trials=read('trials');assert.equal(data.length,202);assert.equal(trials.length,2);
 assert.equal(data[51].split(',')[2],'Suction');assert.equal(data[151].split(',')[2],'Delivery');assert.equal(+trials[1].split(',')[5],125);
 console.log('Exports verified',data.length-1,'samples and',trials.length-1,'trial');
 await click('[data-drop]');assert.equal(await page.$('#trialsCSV'),null);
 for(let kind of ['v','vol']){await page.select('#kind',kind);await wait(350);console.log(kind,await page.$eval('#xChart',o=>o.textContent))}
 await click('[data-mode="0"]');await click('#labels');await click('#theme');await page.select('#view','top');await click('#home');
 await click('#help');assert(await page.$eval('dialog',e=>e.open));await click('#dismiss');
 for(let w of [1280,1152,1024,820,390,320]){
 await page.setViewport({width:w,height:800});await wait(220);
 console.log(w,await page.evaluate(()=>[document.body.scrollWidth,document.querySelector('header').offsetHeight,document.querySelector('nav').offsetHeight]));assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
 }
 assert.deepEqual(errors,[]);console.log('Passed');
}finally{await browser.close()}})()
