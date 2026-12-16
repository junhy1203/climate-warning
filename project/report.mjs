import {Workbook,SpreadsheetFile} from '@oai/artifact-tool'
import fs from 'node:fs/promises'
const csv=async f=>(await fs.readFile(f+'.csv','utf8')).trim().split(/\r?\n/).slice(1).map(l=>l.split(','))
const data=await csv('forecast'),test=await csv('validation'),wb=Workbook.create()
const navy='#16334A',teal='#006E69',pale='#E4F4F0',blue='#EFF5FA',ink='#213C50',warm='#FFF1D9',font='Malgun Gothic'
const R=(s,a)=>s.getRange(a),val=(s,a,v)=>R(s,a).values=[[v]],fx=(s,a,v)=>R(s,a).formulas=[['='+v]],num=(s,a,v)=>R(s,a).setNumberFormat(v)
const deg='0.00"°C"',err='0.000"°C"'
function band(s,a,v,bg=blue,color=ink,size=10,bold=false){
let r=R(s,a);r.merge();val(s,a.split(':')[0],v);r.format.fill=bg;r.format.font={name:font,size,bold,color};r.format.wrapText=true;r.format.horizontalAlignment='left'}
function sheet(n,widths,last,title,sub){
let s=wb.worksheets.add(n),end=String.fromCharCode(65+widths.length)
s.showGridLines=false
let r=R(s,'A1:'+end+last);r.format.font={name:font,size:10,color:ink};r.format.rowHeight=22;r.format.verticalAlignment='center'
R(s,'A1').format.columnWidth=3
widths.forEach((w,i)=>R(s,String.fromCharCode(66+i)+'1').format.columnWidth=w)
R(s,'A1').format.rowHeight=8;R(s,'A2').format.rowHeight=33;R(s,'A3').format.rowHeight=31
band(s,'B2:'+end+'2',title,navy,'#FFFFFF',14,true);band(s,'B3:'+end+'3',sub,pale,teal)
return s}
function head(s,a,v){let r=R(s,a);r.values=[v];r.format.fill=teal;r.format.font={name:font,size:10,bold:true,color:'#FFFFFF'};r.format.horizontalAlignment='center';r.format.rowHeight=27}
function chart(s,src,range,start,end,title,legend){
let c=s.charts.add(legend?'line':'bar',R(src,range));c.setPosition(start,end);c.title=title;c.titleTextStyle.fontSize=12;c.titleTextStyle.typeface=font;c.hasLegend=legend;if(legend)c.legend={position:'bottom',textStyle:{typeface:font,fontSize:9}}
c.xAxis={axisType:'textAxis',textStyle:{typeface:font,fontSize:9}};c.yAxis={numberFormatCode:'0.0"°C"',numberFormatSourceLinked:false,textStyle:{typeface:font,fontSize:9}}}
const m=sheet('한눈에 보기',[15,18,5,17,17,17,18],26,'기후 변화  |  지구의 평균기온은 얼마나 높아질까?','숫자는 1951~1980년 지구 평균기온과의 차이입니다. 예를 들어 1.11°C는 그 시기보다 1.11°C 더 따뜻하다는 뜻입니다.')
const f=sheet('연도별 전망',[15,19,16,19,22,27],81,'01   원하는 연도의 기온 찾아보기','왼쪽에서 연도를 찾고 바로 옆의 예상 기온 차이를 읽으세요. 오른쪽에는 계산에 사용한 전년도 조건을 표시했습니다.')
const v=sheet('과거 검증',[12,14,15,15,15,15,15,15,15],36,'02   이미 답을 아는 과거로 시험해 보기','2015년까지의 자료로 학습한 뒤 2016~2025년 기온을 예측했습니다. 오차는 실제와 예측이 얼마나 떨어져 있는지 나타냅니다.')
const g=sheet('쉬운 설명',[22,24,24,24,25],27,'03   이 숫자는 어디서 왔을까?','예측에 쓰인 자료와 계산 방법을 순서대로 읽어 보세요. 아래에는 직접 확인할 수 있는 원자료 주소가 있습니다.')
head(f,'B5:G5',['예측 연도','예상 기온 차이','입력 연도','CO₂ 농도 (ppm)','열대 태평양 지수 (°C)','입력값의 성격'])
R(f,'B6:G80').values=data.map(([yr,t,c,n,p,src,o,b])=>[+yr,+p,+t,+c,+n,src==='observed'?'관측값 사용':b==='True'?'가정 사용 · 10년 초과':'가정 사용'])
for(let i=6;i<=80;i+=2)R(f,'B'+i+':G'+i).format.fill=blue
R(f,'C6:C80').format.fill=pale;R(f,'C6:C80').format.font={name:font,size:10,bold:true,color:teal}
num(f,'C6:C80',deg);num(f,'E6:F80','0.000');R(f,'G16:G80').format.fill=warm;f.freezePanes.freezeRows(5)
head(v,'B5:J5',['연도','실제 관측','개선 모델','기존 모델','10년 일괄','단순 추세','개선 오차','기존 오차','일괄 오차'])
R(v,'B6:G15').values=test.map(r=>[0,1,3,2,4,5].map(i=>+r[i]))
for(let i=6;i<=15;i++){if(i%2===0)R(v,'B'+i+':J'+i).format.fill=blue;['D','E','F'].forEach((c,j)=>fx(v,'HIJ'[j]+i,'ABS('+c+i+'-C'+i+')'))}
num(v,'C6:G15',deg);num(v,'H6:J16',err)
band(v,'B16:G16','10년 평균 오차  |  값이 작을수록 실제 기온에 더 가까웠습니다.',pale,teal,10,true)
for(let c of 'HIJ')fx(v,c+16,'AVERAGE('+c+'6:'+c+'15)')
R(v,'H16:J16').format.fill=pale;fx(v,'J17','1-H16/I16');num(v,'J17','0.0%');band(v,'B17:I17','기존 모델에 비해 개선 모델의 평균 오차가 줄어든 비율')
chart(v,v,'B5:E15','B19','J29','실제 기온과 1년 앞 예측 비교',true)
;['개선 모델과 기존 모델은 매년 직전 해의 관측값을 받아 다음 해를 예측했습니다. 두 모델 모두 학습은 2015년에 멈췄습니다.','10년 일괄 예측은 2015년 이후의 관측값을 보지 않고 10년을 한 번에 계산했습니다. 단순 추세는 과거 기온 변화가 직선으로 이어진다고 봅니다.','개선 모델도 2023~2025년에는 실제 기온보다 낮게 예측했습니다. 10년 동안 얻은 평균 오차를 2100년 예측에 그대로 적용할 수 없습니다.'].forEach((t,i)=>{band(v,'B'+(31+i)+':J'+(31+i),t,i===2?warm:blue);R(v,'B'+(31+i)).format.rowHeight=34})
head(m,'B5:C5',['연도','예상 기온 차이'])
;[2026,2030,2035,2040,2050,2075,2100].forEach((y,i)=>{for(let c of 'BC')fx(m,c+(6+i),"'연도별 전망'!"+c+(y-2020))})
num(m,'C6:C12',deg);R(m,'B6:C12').format.fill=pale;R(m,'B6:C12').format.font={name:font,size:10,color:teal,bold:true}
chart(m,m,'B5:C12','E5','H14','주요 연도의 예상 기온 차이',false)
band(m,'B16:H16','어떤 조건을 가정했나요?',navy,'#FFFFFF',10,true)
band(m,'B17:H17','2026년은 2025년 관측값으로 계산했습니다. 이후에는 대기 중 CO₂ 농도가 매년 2.638 ppm씩 늘고 열대 태평양이 평년과 비슷하다고 가정했습니다.')
R(m,'B17').format.rowHeight=38
band(m,'B19:H19','과거 10년 동안 예측은 실제와 평균 얼마나 달랐나요?',navy,'#FFFFFF',10,true)
;[['기존 모델','I16','전년도 기온, 최근 5년 평균기온, CO₂ 농도를 사용했습니다.'],['개선 모델','H16','CO₂ 농도와 열대 태평양 바닷물의 온도 변화를 사용했습니다.'],['10년 일괄','J16','2015년 이후 새 관측값을 받지 않고 10년을 예측했습니다.']].forEach(([label,ref,t],i)=>{let n=i+20;val(m,'B'+n,label);fx(m,'C'+n,"'과거 검증'!"+ref);band(m,'D'+n+':H'+n,t,i===1?pale:blue);R(m,'B'+n+':C'+n).format.fill=i===1?pale:blue})
num(m,'C20:C22',err);band(m,'B24:H24','주의  |  2036년부터는 과거에 시험한 10년보다 먼 미래입니다. 특히 2100년 수치는 지금의 가정이 계속될 때 나오는 예시입니다.',warm);R(m,'B24').format.rowHeight=36
band(m,'B25:H25','다음 시트에서 연도별 전망, 실제와 예측의 비교, 용어와 출처를 차례로 확인할 수 있습니다.')
let notes=[['기온 차이','지구 전체의 연평균 기온에서 1951~1980년 평균을 뺀 값입니다. 산업화 이전을 기준으로 한 1.5°C와는 기준이 다릅니다.'],['이산화탄소(CO₂)','대기 중 열을 붙잡는 온실가스입니다. ppm은 공기 분자 100만 개 중 몇 개가 CO₂인지 나타냅니다.'],['열대 태평양 지수','열대 태평양 중부의 바닷물 표면이 평년보다 얼마나 따뜻한지 나타냅니다. 전년도 10~12월 평균을 사용합니다.'],['모델 학습','과거 자료에서 CO₂ 농도와 바닷물 온도가 다음 해 기온과 어떤 관계를 보였는지 찾습니다. 이 관계를 식으로 나타내는 방법을 선형회귀라고 합니다.'],['모델 선택','2015년까지의 자료에서 8가지 입력 조합을 비교했습니다. 1996~2015년을 한 해씩 예측해 평균 오차가 가장 작은 조합을 골랐습니다.'],['미래 예측','과거 검증을 마친 뒤 1980~2025년 기온 46개로 다시 학습했습니다. 2025년 CO₂ 농도 425.63 ppm과 열대 태평양 지수 약 −0.58°C로 2026년을 예측했습니다.'],['미래 조건','2020~2025년 CO₂ 농도 증가량을 5로 나누면 연평균 2.638 ppm입니다. 이후에도 같은 속도로 늘고 바닷물 온도 지수는 0이라고 가정했습니다.'],['평균 오차','예측이 실제보다 높든 낮든 차이의 크기만 계산해 평균을 냅니다. 예를 들어 0.10°C 높고 0.20°C 낮았다면 평균 오차는 0.15°C입니다.'],['해석할 때 주의할 점','2025년 CO₂ 농도부터 학습에 쓴 농도 범위를 넘습니다. 이 모델은 과거 관계를 미래에 연장한 것으로, 배출량 감축이 기온에 미치는 물리적 과정을 계산하지 않습니다.']]
notes.forEach(([k,t],i)=>{let n=5+i;val(g,'B'+n,k);R(g,'B'+n).format.fill=pale;R(g,'B'+n).format.rowHeight=47;band(g,'C'+n+':F'+n,t,i===8?warm:blue)})
band(g,'B15:F15','원자료와 결과 파일',navy,'#FFFFFF',10,true)
;[['NASA 지구 기온','https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv'],['NOAA 이산화탄소','https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_gl.txt'],['NOAA 바닷물 온도','https://psl.noaa.gov/data/correlation/nina34.anom.data'],['연도별 전망','forecast.csv  |  2026~2100년 기본 조건으로 계산한 결과'],['과거 검증','validation.csv  |  2016~2025년 실제 기온과 모델별 예측값']].forEach(([k,t],i)=>{val(g,'B'+(16+i),k);band(g,'C'+(16+i)+':F'+(16+i),t)})
R(m,'C20:C22').format.horizontalAlignment='center'
band(m,'B23:B23','오차 감소',pale,teal,10,true)
fx(m,'C23',"'과거 검증'!J17");num(m,'C23','0.0%');R(m,'C23').format.horizontalAlignment='center'
band(m,'D23:H23','매년 새 관측값을 받아 다음 해를 예측할 때의 개선 폭입니다.',pale,teal)
await (await SpreadsheetFile.exportXlsx(wb)).save('기후예측_쉽게보기.xlsx')
for(let [s,n,range] of [[m,'main','A1:H25'],[v,'check','A1:J33']])await fs.writeFile(n+'.png',new Uint8Array(await (await wb.render({sheetName:s.name,range,scale:0.82,format:'png'})).arrayBuffer()))

