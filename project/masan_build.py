import csv,json,base64,pickle,xml.etree.ElementTree as E
from pathlib import Path
import numpy as np
from Orange.data import Table
from Orange.regression import LinearRegressionLearner
from Orange.widgets.utils.filedialogs import RecentPath
P=Path('Masan_Orange')
P.mkdir(exist_ok=True)
def read(name):return json.loads(Path(name+'.json').read_text('utf8'))
def tab(name):return np.genfromtxt(name+'.tab',skip_header=3,usecols=(0,1,2,3))
def save(name,headers,rows):
 with (P/name).open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(headers);w.writerows(rows)
past=read('masanHistory')
hist=tab('cw_full')
future=tab('cw_future')
fixed=tab('cw_fixed')
assert np.array_equal(hist[:,3],np.arange(1980,2026))
labels=['기온차°C','최고33일','08시25일','18시30일','23시25일']
keys=['global','maximum','morning','evening','night']
cuts=np.array([33,25,30,25])
def weather(h,d,start,end):
 assert h['utc_offset_seconds']==d['utc_offset_seconds']==32400
 assert h['latitude']==d['latitude']==past['latitude'] and h['longitude']==d['longitude']==past['longitude']
 a,b=h['hourly'],d['daily']
 dates=np.arange(np.datetime64(str(start)+'-01-01'),np.datetime64(str(end+1)+'-01-01')).astype(str)
 assert b['time']==dates.tolist() and len(a['time'])==len(dates)*24
 assert all(a['time'][i*24+k]==day+f'T{k:02}:00' for i,day in enumerate(dates) for k in [8,18,23])
 vals=np.column_stack([b['temperature_2m_max'],np.array(a['temperature_2m'],dtype=float).reshape(-1,24)[:,[8,18,23]]])
 assert np.isfinite(vals).all()
 return vals,np.array([np.sum(vals[np.char.startswith(dates,str(y))]>=cuts,axis=0) for y in range(start,end+1)])
_,a=weather(past,past,1980,2015)
recent,b=weather(read('masanHours'),read('masan10'),2016,2025)
Y=np.column_stack([hist[:,2],np.vstack([a,b])])
assert np.allclose(b.mean(0),[4.4,44.3,11,39.9])
years=hist[:,3].astype(int)
save('annual.csv',['연도','전년 CO2 ppm','전년 10~12월 수온편차']+labels,zip(years,*hist[:,:2].T,*Y.T))
def table(name,x,yr,y=None,label=None):
 file=P/(name+'.tab')
 with file.open('w',encoding='utf8',newline='') as f:
  w=csv.writer(f,delimiter='\t')
  w.writerow(['예측연도','CO2_ppm','Nino_OND']+([label] if label else []))
  w.writerow(['c']*(4 if label else 3))
  w.writerow(['meta','','']+(['class'] if label else []))
  for i,row in enumerate(x):w.writerow([int(yr[i]),*row]+([y[i]] if label else []))
 return Table(str(file.resolve()))
q=table('future',future[:,:2],future[:,3])
lr=LinearRegressionLearner()
scores=[];forecasts=[];details=[];coeffs={}
for j,key in enumerate(keys):
 full=table(key,hist[:,:2],years,Y[:,j],labels[j])
 train=table(key+'_train',hist[:36,:2],years[:36],Y[:36,j],labels[j])
 test=table(key+'_test',hist[36:,:2],years[36:],Y[36:,j],labels[j])
 ten=table(key+'_fixed',fixed[:,:2],years[36:],Y[36:,j],labels[j])
 m=lr(full);p=m(q);forecasts.append(p)
 coeffs[key]=[float(m.intercept),*m.coefficients.tolist()]
 assert np.isfinite(p).all() and (j==0 or np.all((p>=0)&(p<=365)))
 pred=lr(train)
 for mode,v in [('매년 갱신',test),('2015년 고정',ten)]:
  out=pred(v);err=out-v.Y
  baseline=np.mean(abs(v.Y-train.Y[-10:].mean()))
  scores.append([labels[j],mode,np.mean(abs(err)),np.sqrt(np.mean(err**2)),baseline])
  details.extend(zip([labels[j]]*10,[mode]*10,years[36:],v.Y,out,abs(err)))
 print(key,np.round([scores[-2][2],scores[-1][2],baseline,p[0],p[24],p[-1]],3))
save('scores.csv',['지표','검증 방식','평균 절대오차','제곱평균제곱근오차','2006~2015 평균 고정 오차'],scores)
save('validation.csv',['지표','검증 방식','연도','실제','예측','절대오차'],details)
(P/'coefficients.json').write_text(json.dumps(coeffs,indent=2))
app=np.array([np.sum(recent+(v-Y[-10:,0].mean())>=cuts,axis=0)/10 for v in forecasts[0]])
np.testing.assert_allclose(app[24],[10.3,54.2,19.2,51.7])
save('comparison.csv',['예측연도','기온 편차','2025년 대비']+['회귀 '+s for s in labels[1:]]+['앱 '+s for s in labels[1:]],zip(future[:,3].astype(int),forecasts[0],forecasts[0]-Y[-1,0],*forecasts[1:],*app.T))

