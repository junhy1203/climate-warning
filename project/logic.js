const config=[
 ['year','예측 연도',2026,2100,1,2050,'년'],
 ['rate','1년간 CO₂ 농도 변화량',-1,5,.001,base,' ppm'],
 ['start','CO₂ 설정 적용 연도',2026,2049,1,2026,'년'],
 ['enso','태평양 수온 (평년 대비)',-1.9,2.4,.1,0,'°C'],
 ['limit','기온 상승 기준',1.2,4,.1,2,'°C'],['takeoff','갈매기 이륙 기준',1.2,3.2,.1,2.5,'°C'],['melt','빙하 녹는 정도',-100,100,1,0,'%'],['dark','구름 어둡기',-100,100,1,0,'%'],['red','하늘 붉기',-100,100,1,0,'%']]
for(const [i,label,min,max,step,value,u] of config){
 const visual=u==='%'||i==='takeoff'
 $(visual?'visuals':i==='rate'||i==='year'?'primary':'advanced').insertAdjacentHTML('beforeend','<div class="field"><div class="flex"><label for="'+i+'">'+label+'</label><output for="'+i+'" id="'+i+'Out"></output></div><div class="rail"><input id="'+i+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><span class="track"></span></div><div class="flex ends"><span>'+min+u+'</span><span id="'+i+'Max">'+max+u+'</span></div></div>')
}
let state,rows,focusYear
// Native ranges retain each destination, including ongoing touch and keyboard input.
const position=Object.fromEntries(config.map(([i])=>[i,Number($(i).value)]))
const speed={year:21,rate:1.65,start:22,enso:1.5,limit:1,takeoff:1.5,melt:95,dark:95,red:95}
const n=i=>Number((Math.round(position[i]/Number($(i).step))*Number($(i).step)).toFixed(3))
const signed=x=>(x>=0?'+':'')+x.toFixed(2),fmt=x=>signed(x)+'°C',num=x=>Number(x.toFixed(3))
function draft(){return Object.fromEntries(config.map(([i])=>[i,n(i)]))}
function syncRail(el){
 const range=el.max-el.min||1,rail=el.parentElement
 rail.style.setProperty('--pct',100*(el.value-el.min)/range+'%')
 rail.style.setProperty('--progress',100*(position[el.id]-el.min)/range+'%')
}
function update(){
 const fixed=n('year')===2026
 $('start').max=Math.max(2026,n('year')-1)
 position.start=Math.min(position.start,+$('start').max)
 $('startMax').textContent=$('start').max+'년'
 for(const [i,,,,,,u] of config){
 const el=$(i),v=n(i)
 el.disabled=fixed&&['rate','enso','start'].includes(i)
 syncRail(el)
 $(i+'Out').textContent=el.disabled?'관측값 사용':(i==='rate'&&v>0?'+':'')+v+u
 }


}
const dayModels={hot:'maximum',morning:'morning',evening:'evening',night:'night'}
function predict(key,c,e){
 const [intercept,co2,nino]=weights[key]
 return intercept+co2*c+nino*e
}
function run(s){
 const arr=obs.map((v,i)=>({year:1980+i,obs:v}))
 let ppm=model.co2_ppm

 for(let y=2026;y<=s.year;y++){
 if(y>2026)ppm+=y-1>=s.start?s.rate:base
 const e=y===2026?model.nino_ond:y===s.year?s.enso:0
 const c=num(ppm),days={}
 for(const key in dayModels)days[key]=predict(dayModels[key],c,e)
 arr.push({year:y,ppm:c,enso:e,days,mine:predict('global',c,e),normal:predict('global',model.co2_ppm+(y-2026)*base,y===2026?model.nino_ond:0)})
 }
 return arr
}
// Animate the displayed reading while the forecast always uses exact input values.
let instant=false
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function counter(ids,places,unsigned=false){
 const targets=ids.map($),scale=10**places
 const format=v=>places?(unsigned?(v/scale).toFixed(places):signed(v/scale)):String(v)
 let current,goal,frame=0,previous=0,wheels=[]
 function paint(){
   const whole=Math.floor(current),part=current-whole
   for(const [cells,power] of wheels){
     const base=Math.floor(whole/power)
     const frac=whole%power===power-1?part:0
     for(const w of cells){
       const [a,b]=w.children
       const d=String(base%10)
       if(a.textContent!==d){a.textContent=d;b.textContent=(base+1)%10}
       a.style.transform='translateY('+(-frac*100)+'%)'
       b.style.transform='translateY('+(100-frac*100)+'%)'
     }
   }
 }
 function tick(time){
   const dt=Math.min(36,Math.max(1,time-previous))
   previous=time
   current+=(goal-current)*(1-Math.exp(-dt/43))
   if(Math.abs(current-goal)<.015||reduced.matches)current=goal
   paint()
   frame=current===goal?0:requestAnimationFrame(tick)
 }
 return value=>{
   const dest=Math.round(value*scale)
   if(dest===goal)return
   goal=dest
   const label=ids[0]==='distance'?format(goal).padStart(2,'0'):ids[0].endsWith('Days')?format(goal).padStart(5,'0'):format(goal)
   for(const t of targets){t.setAttribute('aria-label',format(goal));t.dataset.value=format(goal)}
   if(current===undefined){
     current=goal
     for(const t of targets)t.innerHTML=label.replace(/[0-9]/g,'<span class="wheel" aria-hidden="true"><i></i><i></i></span>')
     const groups=targets.map(t=>Array.from(t.querySelectorAll('.wheel')).reverse())
     wheels=groups[0].map((_,i)=>[groups.map(g=>g[i]),10**i])
     paint()
   }else if(reduced.matches||instant){current=goal;paint()}
   else if(!frame){previous=performance.now();frame=requestAnimationFrame(tick)}
 }
}
const distanceRoll=counter(['distance'],0),yearRoll=counter(['when','miniYear'],0),tempRoll=counter(['temp','miniTemp'],2)
const diffRoll=counter(['difference'],2,true)
function shiftText(id,next){
 const el=$(id)
 if(el.textContent===next)return
 const animate=el.textContent&&!reduced.matches
 el.textContent=next
 if(animate){
   el.getAnimations().forEach(a=>a.cancel())
   el.animate([{transform:'translateY(5px)',opacity:.5},{transform:'none',opacity:1}],{duration:155,easing:'ease-out'})
 }
}
const credit=$('credit')
new ResizeObserver(()=>{document.documentElement.style.setProperty('--credit-height',credit.offsetHeight+'px');plot()}).observe(credit)
function pin(){
 $('mini').classList.toggle('visible',$('temp').getBoundingClientRect().bottom<credit.offsetHeight&&$('controls').getBoundingClientRect().bottom>100)
}
window.addEventListener('scroll',pin,{passive:true})
const dayRolls=Object.fromEntries(Object.keys(dayModels).map(key=>[key,counter([key+'Days'],1,true)]))
POLAR_JS
function commit(){
 update();state=draft();rows=run(state);focusYear=state.year
 const {year:y}=state,r=rows.at(-1),years=y-2026
 scene(r.mine);yearRoll(y);tempRoll(r.mine)
 distanceRoll(years)
 $('distance').classList.toggle('single',years<10)
 $('distance').classList.toggle('zero',years===0)
 $('behind').textContent=years?'년 뒤':'올해'

 const delta=r.mine-obs.at(-1)
 diffRoll(Math.abs(delta))
 for(const key in dayModels){
   const count=Math.round(r.days[key]*10)/10
   dayRolls[key](count)
   const el=$(key+'Days')
   el.classList.toggle('short',count<100)
   el.classList.toggle('single',count<10)
 }
 $('basis').textContent=Math.abs(delta)<.005?'2025년과의 차이':'2025년보다'
 shiftText('direction',Math.abs(delta)<.005?'':delta>0?'높음':'낮음')
 $('enso').labels[0].textContent=(y-1)+'년 태평양 수온 (평년 대비)'
 $('period').textContent='1980 – '+y+'　/　1951~1980년 평균 대비'

 plot()
}
REPORT_JS
function dismiss(){
 if(modal.classList.contains('closing'))return
 if(reduced.matches){modal.close();return}
 modal.classList.add('closing')
 Promise.allSettled(modal.getAnimations().map(a=>a.finished)).then(()=>{
   modal.close();modal.classList.remove('closing')
 })
}
document.querySelector('.close').onclick=dismiss
modal.oncancel=e=>{e.preventDefault();dismiss()}
modal.onclick=e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()}}
const details=document.querySelector('details'),extra=$('extra')
for(const tab of ['settingsTab','graphicTab']){
 $(tab).onclick=()=>{
  const graphics=tab==='graphicTab'
  $('advanced').hidden=graphics
  $('visuals').hidden=!graphics
  $('settingsTab').setAttribute('aria-pressed',String(!graphics))
  $('graphicTab').setAttribute('aria-pressed',String(graphics))
  if(graphics&&$('sample').offsetWidth)$('visuals').scrollIntoView({block:'start'})
 }
}
let expanding=false,slide
details.querySelector('summary').onclick=e=>{
 e.preventDefault()
 expanding=slide?!expanding:!details.open
 const from=details.open?extra.getBoundingClientRect().height:0
 slide?.cancel();slide=null
 if(reduced.matches){details.open=expanding;return}
 details.open=true
 const to=expanding?extra.scrollHeight:0
 extra.style.overflow='hidden'
 slide=extra.animate([{height:from+'px',opacity:from?1:0},{height:to+'px',opacity:expanding?1:0}],{duration:270,easing:'cubic-bezier(.22,.78,.27,1)'})
 slide.onfinish=()=>{details.open=expanding;extra.style.overflow='';slide=null}
}
let moving=0,lastTime=0
function advance(now){
 const dt=Math.min(0.04,Math.max(0,(now-lastTime)/1000))
 lastTime=now
 let more=false
 for(const [i] of config){
   const el=$(i),goal=+el.value,delta=goal-position[i]
   // Constant maximum travel speed with a short easing zone near the destination.
   const travel=Math.min(speed[i]*dt,Math.abs(delta)*(1-Math.exp(-dt/.055)))
   const tolerance=Math.min(+el.step*.04,speed[i]*.002)
   if(reduced.matches||Math.abs(delta)-travel<=tolerance)position[i]=goal
   else {position[i]+=Math.sign(delta)*travel;more=true}
 }
 commit()
 $('save').disabled=more
 moving=more?requestAnimationFrame(advance):0
}
function follow(){
 if(moving)return
 lastTime=performance.now()
 if(reduced.matches)advance(lastTime)
 else moving=requestAnimationFrame(advance)
}
const play=document.createElement('button')
play.type='button';play.id='play'
const yearGroup=document.createElement('span')
const yearOut=$('yearOut')
yearOut.replaceWith(yearGroup)
yearGroup.append(yearOut,play)
let timer=0
function playback(on){
 clearInterval(timer);timer=0
 const label=on?'일시정지':+$('year').value===2100?'2026년부터 다시 재생':'자동 재생 · 초당 5년'
 play.title=label;play.setAttribute('aria-label',label);play.setAttribute('aria-pressed',String(on))
 play.innerHTML='<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d="'+(on?'M5 3h4v14H5zM12 3h4v14h-4z':'M6 3L17 10 6 17Z')+'"/></svg>'
 if(!on)return
 if(n('year')===2100){position.year=2026;$('year').value=2026;instant=true;commit();instant=false}
 timer=setInterval(()=>{
   const next=Math.min(2100,n('year')+1)
   $('year').value=next;position.year=next
   commit()
   if(next===2100)playback(false)
 },200)
}
play.onclick=()=>{
 $('year').value=n('year');position.year=n('year')
 playback(!timer)
}
playback(false)
$('year').addEventListener('pointerdown',()=>{if(timer)playback(false)})
$('controls').oninput=e=>{syncRail(e.target);if(e.target===$('year'))playback(false);follow()};$('controls').onsubmit=e=>e.preventDefault()

$('reset').onclick=()=>{playback(false);HTMLFormElement.prototype.reset.call($('controls'));for(const [i] of config)syncRail($(i));follow()}
function plot(){
 const p=$('plot'),W=p.clientWidth,H=W<600?182:Math.min(290,Math.max(142,window.innerHeight-$('results').offsetTop-112)),L=52,R=W-21,B=H-33,last=state.year,top=Math.ceil(Math.max(state.limit,...rows.map(r=>r.obs??Math.max(r.mine,r.normal)))*2+.2)/2
 const x=y=>L+(y-1980)/(last-1980)*(R-L),y=t=>B-t/top*(B-15)
 let html=''
 const line=(x1,y1,x2,y2,col,dash='')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+col+'" stroke-dasharray="'+dash+'"/>'
 const text=(a,b,t,anchor='middle')=>'<text x="'+a+'" y="'+b+'" fill="#bdcbd7" font-size="12" text-anchor="'+anchor+'">'+t+'</text>'
 for(let j=0;j<=top;j+=top>3?1:.5)html+=line(L,y(j),R,y(j),'#ffffff22')+text(L-9,y(j)+4,j.toFixed(1)+'°','end')
 let prev=-99
 for(const year of [1980,2000,2025,2050,2075,last])if(year<=last&&x(year)-prev>53&&(year===last||R-x(year)>53)){html+=text(x(year),H-8,year);prev=x(year)}
 html+=line(x(2025),15,x(2025),B,'#c2dfef77','4 5')+line(L,y(state.limit),R,y(state.limit),'#ffcb8e99','4 6')+text(L+3,y(state.limit)-6,'기준 '+fmt(state.limit),'start')
 function path(arr,col,dash,width){return '<polyline fill="none" stroke="'+col+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-dasharray="'+dash+'" points="'+arr.map(([t,v])=>x(t)+','+y(v)).join(' ')+'"/>'}
 html+=path(rows.slice(0,46).map(r=>[r.year,r.obs]),'#8de5ec','',2.5)
 for(const k of ['mine','normal'])html+=path([[2025,obs.at(-1)],...rows.slice(46).map(r=>[r.year,r[k]])],k==='mine'?'#ff9867':'#dde7f2',k==='mine'?'':'6 5',k==='mine'?4:2)
 const r=rows[focusYear-1980];html+=line(x(focusYear),14,x(focusYear),B,'#ffffff7a')
 for(const v of [r.obs,r.mine,r.normal])if(v!==undefined)html+='<circle cx="'+x(focusYear)+'" cy="'+y(v)+'" r="4" fill="white"/>'
 p.innerHTML=html;p.setAttribute('viewBox','0 0 '+W+' '+H)
 $('readout').textContent=r.year+'년　'+(r.obs!==undefined?'실제 관측 '+fmt(r.obs):'내 설정 '+fmt(r.mine)+'　기본값 '+fmt(r.normal))
}
$('plot').onpointerdown=()=>$('plot').classList.add('pointerFocus')
$('plot').onblur=()=>$('plot').classList.remove('pointerFocus')
$('plot').addEventListener('keydown',()=>$('plot').classList.remove('pointerFocus'))
$('plot').onpointermove=e=>{const b=$('plot').getBoundingClientRect();focusYear=Math.max(1980,Math.min(state.year,1980+Math.round((e.clientX-b.left-52)/(b.width-73)*(state.year-1980))));plot()}
$('plot').onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();focusYear=Math.min(state.year,Math.max(1980,focusYear+(e.key==='ArrowLeft'?-1:1)));plot()}}
$('save').onclick=()=>{
 const csv=['연도,관측 기온편차(°C),기본값(°C),내 설정(°C),입력 연도,내 CO2(ppm),내 수온 지수(°C),기준 기간,기온 상승 기준(°C),마산 최고 33°C 이상(일),마산 08시 25°C 이상(일),마산 18시 30°C 이상(일),마산 23시 25°C 이상(일)',...rows.map(r=>[r.year,r.obs,r.normal?.toFixed(5),r.mine?.toFixed(5),r.mine===undefined?'':r.year-1,r.ppm,r.enso,'1951~1980',state.limit,...Object.keys(dayModels).map(k=>r.days?.[k].toFixed(1))].join(','))].join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='Climate-'+state.year+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
commit();window.addEventListener('resize',plot);new ResizeObserver(plot).observe($('controls'));document.fonts.ready.then(plot)
