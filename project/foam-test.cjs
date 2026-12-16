const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{const b=await chromium.launch({channel:'chrome'});try{
for(const width of [1380,390]){
const p=await b.newPage({viewport:{width,height:844},deviceScaleFactor:1})
p.on('pageerror',e=>console.log(e.message.slice(0,400)))
await p.goto(require('url').pathToFileURL(process.cwd()+'/Climate-Warning.html').href)
await p.waitForTimeout(300)
const move=year=>p.evaluate(year=>{
 const el=document.querySelector('#year');el.value=year;el.dispatchEvent(new Event('input',{bubbles:true}))
 return [el.parentElement.style.getPropertyValue('--pct'),el.parentElement.style.getPropertyValue('--progress')]
},year)
console.log(await move(2100))
await p.waitForTimeout(310)
await p.screenshot({path:'dot'+width+'.png',clip:width>500?{x:890,y:120,width:420,height:170}:{x:0,y:420,width:390,height:140}})
console.log(await move(2026))
await p.waitForFunction(()=>state.year===2026&&rendered[2]===desired[2],null,{timeout:7000})
const clip={x:width>500?280:0,y:width>500?370:320,width:width>500?880:width,height:width>500?180:110}
for(let i=0;i<2;i++){await p.screenshot({path:'surf'+width+i+'.png',clip});await p.waitForTimeout(700)}
console.log(await p.evaluate(()=>[gl.getError(),document.querySelector('#year').parentElement.style.cssText]))
await p.close()
}
}finally{await b.close()}})()
