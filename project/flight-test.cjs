const {chromium}=require('playwright')
;(async()=>{const b=await chromium.launch({channel:'chrome'});try{
for(const width of [1380,390]){
const p=await b.newPage({viewport:{width,height:844},deviceScaleFactor:1})
p.on('pageerror',e=>console.log(e.message.slice(0,180)))
await p.goto(require('url').pathToFileURL(process.cwd()+'/Climate-Warning.html').href)
const shot=name=>p.screenshot({path:name+width+'.png'})
await p.waitForTimeout(400)
await shot('rest')
console.log(await p.evaluate(()=>[!!gl,state.takeoff,launch,rendered]))
await p.fill('#year','2076')
await p.waitForFunction(()=>launch!==null,null,{timeout:7000})
for(const t of [.2,.7,1.3,1.8,2.35]){
await p.waitForFunction(t=>seconds-launch>=t,t,{timeout:4000})
console.log(await p.evaluate(()=>[state.year,seconds-launch,flock.filter(b=>b.age>0).length]))
if(t===.7)await shot('air')
}
await p.waitForFunction(()=>seconds-launch>4.5)
await p.fill('#year','2026')
await p.waitForFunction(()=>launch===null,null,{timeout:4000})
for(const t of [1.6,3.4,4.4,5.6]){
 await p.waitForFunction(t=>seconds-flock[0].start>t,t)
 console.log('return',t,await p.evaluate(()=>flock.filter(b=>!b.returning&&!b.away).length))
 if(t===1.6||t===5.6)await shot(t===1.6?'approach':'land')
}
await p.close()
}
}finally{await b.close()}})()
