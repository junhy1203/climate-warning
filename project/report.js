const records=VALIDATION_DATA
const modal=$('modal'),metric=$('metric')
const labels=Array.from(metric.options,o=>o.text)
const groups=Array.from(new Set(records.map(r=>r[0]))).map(name=>records.filter(r=>r[0]===name))
const errorText=(v,i)=>v.toFixed(i?1:3)+(i?'일':'°C')
const tableBody=$('accuracyRows')
groups.forEach((group,i)=>{
 const errors=['매년 갱신','2015년 고정'].map(mode=>{
 const entries=group.filter(r=>r[1]===mode)
 return errorText(entries.reduce((sum,r)=>sum+r[5],0)/entries.length,i)
 })
 tableBody.insertAdjacentHTML('beforeend','<tr><th scope="row">'+labels[i]+'</th><td>'+errors.join('</td><td>')+'</td></tr>')
})
function drawValidation(){
 if(!modal.open)return
 const chart=$('accuracy'),index=metric.selectedIndex,points=groups[index].filter(r=>r[1]==='매년 갱신')
 const W=chart.clientWidth,H=213,top=16,bottom=181,step=(W-74)/9,x=i=>48+i*step
 const max=Math.max(...points.flatMap(r=>[r[3],r[4]]))
 const interval=index?Math.ceil(max/4):Math.ceil(max*10/4)/10
 const y=v=>bottom-(bottom-top)*v/(interval*4)
 let svg=''
 for(let i=0;i<=4;i++){
 const v=i*interval,u=index?v+'일':v.toFixed(1)+'°'
 svg+='<path stroke="#ffffff22" d="M46 '+y(v)+'H'+(W-19)+'"/><text x="39" y="'+(y(v)+4)+'" text-anchor="end">'+u+'</text>'
 }
 points.forEach((r,i)=>{if(W>490||[0,3,6,9].includes(i))svg+='<text x="'+x(i)+'" y="202" text-anchor="middle">'+r[2]+'</text>'})
 for(const k of [3,4]){
 const c=k===3?'#8de5ec':'#ff9867'
 svg+='<polyline points="'+points.map((r,i)=>[x(i),y(r[k])].join(',')).join(' ')+'" stroke="'+c+'" fill="none" stroke-width="2.5" stroke-linejoin="round"/>'
 svg+=points.map((r,i)=>'<circle cx="'+x(i)+'" cy="'+y(r[k])+'" r="3" fill="'+c+'"><title>'+r[2]+'년 '+(k===3?'기록 ':'예측 ')+errorText(r[k],index)+'</title></circle>').join('')
 }
 chart.innerHTML='<g fill="#b5cad8" font-size="12">'+svg+'</g>'
 const biggest=points.reduce((a,b)=>a[5]>b[5]?a:b)
 $('largest').textContent='오차가 가장 컸던 '+biggest[2]+'년  ·  기록 '+errorText(biggest[3],index)+'  /  예측 '+errorText(biggest[4],index)
 Array.from(tableBody.rows).forEach((row,i)=>row.classList.toggle('chosen',index===i))
}
metric.onchange=drawValidation
new ResizeObserver(drawValidation).observe($('accuracy'))
let held=0
function openReport(){
 if(modal.open)return
 if(timer)playback(false)
 if(moving){
   cancelAnimationFrame(moving);moving=0
   for(const [id] of config){position[id]=state[id];$(id).value=state[id]}
   commit();$('save').disabled=false
 }
 const r=rows.at(-1)
 $('reportYear').textContent=r.year+'년 예측'
 $('metrics').innerHTML=[fmt(r.mine),...['hot','morning','evening','night'].map(k=>r.days[k].toFixed(1)+'일')].map((v,i)=>'<div><span>'+labels[i]+'</span><strong>'+v+'</strong></div>').join('')
 $('assumptions').textContent=(r.year-1)+'년 입력값  ·  CO₂ '+r.ppm.toFixed(3)+' ppm  ·  열대 태평양 수온 편차 '+fmt(r.enso)
 held=window.scrollY
 document.documentElement.style.setProperty('--hold',-held+'px')
 document.documentElement.classList.add('report-open')
 modal.showModal()
 modal.scrollTop=0
 metric.selectedIndex=0
 drawValidation()
}
$('credit').onclick=$('about').onclick=openReport
modal.querySelectorAll('a').forEach(a=>{a.target='_blank';a.rel='noopener'})
modal.onclose=()=>{
 document.documentElement.classList.remove('report-open')
 document.documentElement.style.removeProperty('--hold')
 window.scrollTo({top:held,behavior:'instant'})
 pin()
}
