const {chromium}=require('playwright'),assert=require('assert');(async()=>{const b=await chromium.launch({channel:'chrome'});try{let p=await b.newPage({reducedMotion:'reduce'});p.on('pageerror',e=>console.log(e.message));for(let width of [1380,390,320]){await p.setViewportSize({width,height:844});await p.goto(require('url').pathToFileURL(process.cwd()+'/Climate-Warning.html').href);await p.evaluate(()=>document.fonts.ready.then(()=>true));await p.locator('#year').fill('2042');assert.equal(await p.getAttribute('#distance','data-value'),'16');await p.locator('.copy').screenshot({path:'copy'+width+'.png'});assert.equal(await p.locator('#see').count(),0);await p.click('#play');await p.waitForTimeout(650);await p.click('#play');console.log(width,await p.getAttribute('#distance','data-value'));await p.locator('#year').fill('2100');await p.emulateMedia({reducedMotion:'no-preference'});await p.locator('#rate').fill('4');await p.waitForTimeout(1600);console.log('hot',await p.getAttribute('#hotDays','data-value'));await p.emulateMedia({reducedMotion:'reduce'});await p.click('#reset');assert.equal(await p.getAttribute('#distance','data-value'),'24');console.log(await p.evaluate(()=>[document.querySelector('#insights').scrollWidth,document.querySelector('#insights').clientWidth,document.getElementById('plot').getBoundingClientRect().bottom]));await p.evaluate(()=>window.scrollTo(0,0));assert.deepEqual(await p.locator('.days').evaluateAll(els=>els.map(e=>e.dataset.value)),['7.5','66.0','19.8','63.6']);assert.equal(await p.getAttribute('#hotDays','data-value'),'7.5');if(width===1380){
const ref=require('fs').readFileSync('Masan_Orange/comparison.csv','utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(',').map(Number))
const predictions=await p.evaluate(()=>run({...draft(),year:2100}).slice(46).map(r=>[r.mine,r.days.hot,r.days.morning,r.days.evening,r.days.night]))
assert.equal(predictions.length,75)
predictions.forEach((r,i)=>r.forEach((v,j)=>assert(Math.abs(v-ref[i][[1,3,4,5,6][j]])<1e-8)))
const waiting=p.waitForEvent('download');await p.click('#save')
const download=await waiting
const csv=require('fs').readFileSync(await download.path(),'utf8').trim().split(/\r?\n/)
assert.deepEqual(csv.at(-1).split(',').slice(-4),['7.5','66.0','19.8','63.6'])
console.log('375 matched, CSV OK')
await p.evaluate(()=>window.scrollTo(0,0))
}
await p.screenshot({path:'summary'+width+'.png'})}}finally{await b.close()}})()
