const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({reducedMotion:'reduce'})
await p.goto(require('url').pathToFileURL(process.cwd()+'/Climate-Warning.html').href)
await p.evaluate(()=>document.fonts.ready.then(()=>true))
for(const width of [320,390,430,740]){
 await p.setViewportSize({width,height:844})
 await p.fill('#year','2026')
 await p.evaluate(()=>window.scrollTo(0,0))
 await p.waitForTimeout(150)
 const sizes=await p.evaluate(()=>[getComputedStyle(document.querySelector('.big')).fontSize,getComputedStyle(document.querySelector('#hotDays')).fontSize,document.querySelector('#insights').getBoundingClientRect().right,perch(0,0)[0]*innerWidth,perch(1,0)[0]*innerWidth])
 console.log(width,sizes)
 assert(sizes[2]<sizes[3]&&sizes[4]<width)
 await p.screenshot({path:'mobilefit'+width+'.png',clip:{x:0,y:0,width,height:460}})
}
await p.click('summary span')
assert(await p.isVisible('#advanced'))
}finally{await b.close()}})()
