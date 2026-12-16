const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{const b=await chromium.launch({channel:'chrome'});try{
for(const width of [1380,390]){
const p=await b.newPage({viewport:{width,height:844},deviceScaleFactor:.58,reducedMotion:'reduce'})
p.on('pageerror',e=>console.log(e.message))
p.on("console",m=>{if(m.type()==="error")console.log(m.text().slice(0,250))});await p.goto(require('url').pathToFileURL(process.cwd()+'/Climate-Warning.html').href)
await p.evaluate(()=>document.fonts.ready.then(()=>true))
const shot=async name=>p.screenshot({path:name+width+'.png'})
let prev=1.1
for(const year of [2026,2050,2070,2100]){
await p.fill('#year',String(year));await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(100)
const ice=await p.evaluate(()=>1-rendered[2]/1.7)
console.log(year,ice);assert(ice<prev);prev=ice;await shot('year'+year)
}
assert(prev<0.16)
await p.click('#plot')
assert.equal(await p.evaluate(()=>getComputedStyle($('plot')).outlineStyle),'none')
await p.keyboard.press('ArrowLeft')
assert.equal(await p.evaluate(()=>getComputedStyle($('plot')).outlineStyle),'solid')
await p.fill('#rate','0');await p.evaluate(()=>window.scrollTo(0,0))
assert(await p.evaluate(()=>1-rendered[2]/1.7>.98))
await p.emulateMedia({reducedMotion:'no-preference'})
await p.fill('#rate','4');await p.waitForTimeout(1150)
let mid=await p.evaluate(()=>1-rendered[2]/1.7)
console.log('mid',mid);assert(mid>0&&mid<1)
await p.close()
}
}finally{await b.close()}})()
