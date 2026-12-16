const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try {
 const p=await browser.newPage({reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const response=await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/Climate-Warning.html').href)
 assert.equal(response.status(),200)
 await p.evaluate(()=>document.fonts.ready.then(()=>true))
 assert.equal(await p.locator('#credit span').innerText(),'이 사이트는 마산중앙고등학교 2026 1학년 프로젝트봉사활동입니다.')
 for(const width of [390,740,1380]){
  await p.setViewportSize({width,height:844})
  const blur=await p.evaluate(()=>['.forecast','#insights','.copy .note','#controls'].map(s=>getComputedStyle(document.querySelector(s),'::before').backdropFilter))
  console.log(width,blur)
  assert.deepEqual(blur,[...Array(3).fill(width<=740?'none':'blur(10px)'),'blur(18px)'])
  await p.fill('#year',width===740?'2076':'2026')
  await p.waitForFunction(()=>document.querySelector('#when').dataset.value===document.querySelector('#year').value,null,{timeout:3000})
 }
 await p.click('#credit')
 assert(await p.locator('#modal').isVisible())
 assert.deepEqual(errors,[])
 console.log('credit, forecast, modal OK')
 }finally{await browser.close()}
})()
