const fs=require('fs')
const fonts=__dirname+'/fonts/'
const read=p=>fs.readFileSync(p,'utf8').replace('FONTDATA',()=>fs.readFileSync(fonts+'PretendardVariable.woff2').toString('base64')).replace('OFLTEXT',()=>fs.readFileSync(fonts+'Pretendard-OFL.txt','utf8'))
const series=read('cw_full.tab').trim().split(/\r?\n/).slice(3).map(l=>+l.split('\t')[2])
const weights=JSON.parse(read('Masan_Orange/coefficients.json'))
for(const id of ['global','maximum','morning','evening','night']){
 if(weights[id]?.length!==3||!weights[id].every(Number.isFinite))throw Error('Invalid Orange coefficients: '+id)
}
const checked=read('Masan_Orange/validation.csv').trim().split(/\r?\n/).slice(1).map(l=>l.split(',').map((v,i)=>i<2?v:+v))
if(checked.length!==100)throw Error('Invalid backtest')
const report=read('report.html').replace('WORKFLOW_IMAGE',read('workflow.b64').trim())
const logic=read('logic.js').replace('POLAR_JS',()=>read('polar.js')).replace('REPORT_JS',()=>read('report.js').replace('VALIDATION_DATA',JSON.stringify(checked)))
fs.writeFileSync('Climate-Warning.html',read('climate.html').replace('REPORT_CSS',()=>read('report.css')).replace('REPORT_HTML',()=>report).replace('ORANGE_WEIGHTS',JSON.stringify(weights)).replace('PARAMS',read('model.json')).replace('SERIES',JSON.stringify(series)).replace('</script>',()=>logic+'</script>'))
