const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({reducedMotion:'reduce'})
 await p.goto(require('url').pathToFileURL(__dirname+'/Climate-Warning.html').href)
 const expected=fs.readFileSync(__dirname+'/../docs/forecast.csv','utf8').trim().split(/\r?\n/).slice(1)
 const result=await p.evaluate(()=>run({year:2100,start:2026,rate:2.638,enso:0}).slice(-75).map(r=>[r.year,r.ppm,r.enso,r.mine,r.days.hot,r.days.morning,r.days.evening,r.days.night]))
 assert.equal(expected.length,75)
 assert.equal(result.length,75)
 expected.forEach((line,i)=>line.split(',').forEach((n,j)=>assert(Math.abs(result[i][j]-Number(n))<1e-7,line)))
 console.log('75 years x 5 predictions and all inputs OK')
 }finally{await browser.close()}
})()
