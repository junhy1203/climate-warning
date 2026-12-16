from pathlib import Path
import csv,numpy as np
# Data sources: NASA GISTEMP v4, NOAA GML global annual CO2, NOAA PSL ERSST v6.
T={int(r['Year']):float(r['J-D']) for r in csv.DictReader(Path('nasa.csv').read_text().splitlines()[1:]) if r['Year'].isdigit() and int(r['Year'])<=2025}
C={int(r[0]):float(r[1]) for line in Path('noaa.txt').read_text().splitlines() if (r:=line.split()) and r[0].isdigit() and int(r[0])<=2025}
N={int(r[0]):np.mean(list(map(float,r[-3:]))) for line in Path('enso.txt').read_text().splitlines() if len(r:=line.split())==13 and r[0].isdigit() and int(r[0])<=2025}
assert all(abs(N[t])<5 for t in range(1979,2026))
def features(t,h):
    return dict(CO2=C[t],Temp=T[t],Mean5=round(np.mean([T[t-k] for k in range(5)]),4),Nino_OND=round(N[t],5) if h==1 else 0,Lead=h)
def train(end,H):
    return [(t,h) for t in range(1979,end) for h in range(1,H+1) if t+h<=end]
def ahead(t,H):return [(t,h) for h in range(1,H+1)]
def y(rows):return np.array([T[t+h] for t,h in rows])
def fit(cols,rows,test):
    def X(p):return [[1]+[features(t,h)[k] for k in cols] for t,h in p]
    return np.array(X(test))@np.linalg.lstsq(X(rows),y(rows),rcond=None)[0]
def mae(e):return np.mean(np.abs(e))
def choose(H):
    scores=[]
    for spec in ['CO2','Mean5','CO2 Temp Mean5','CO2 Nino_OND','CO2 Temp Nino_OND','CO2 Mean5 Nino_OND','Mean5 Nino_OND','CO2 Temp Mean5 Nino_OND']:
        cols=spec.split()+(['Lead'] if H>1 else [])
        errors=[]
        for end in range(1995,2016-H):
            test=ahead(end,H)
            errors.extend(fit(cols,train(end,H),test)-y(test))
        scores.append((mae(errors),cols))
    print(H,sorted(scores)[:3])
    return min(scores)[1]
one=choose(1)
assert one==['CO2','Nino_OND']

import json,base64,pickle,xml.etree.ElementTree as E
from Orange.data import Table
from Orange.regression import LinearRegressionLearner
from Orange.widgets.utils.filedialogs import RecentPath
from climate_api import forecast
root=E.fromstring('<scheme version="2.0" title="Climate Warning | Forecast" description="NASA 1951–1980 baseline. Scenario inputs after 2025."><nodes/><links/><annotations/><node_properties/><session_state><window_groups><group name="Forecast" default="true"><window_state node_id="8"/></group></window_groups></session_state></scheme>')
def node(i,typ,title,x,y,**settings):
    name,mod,cls={'r':('Select Rows','data.owselectrows','OWSelectRows'),'f':('File','data.owfile','OWFile'),'l':('Linear Regression','model.owlinearregression','OWLinearRegression'),'s':('Test and Score','evaluate.owtestandscore','OWTestAndScore'),'p':('Predictions','evaluate.owpredictions','OWPredictions')}[typ]
    E.SubElement(root.find('nodes'),'node',id=str(i),name=name,qualified_name='Orange.widgets.'+mod+'.'+cls,project_name='Orange3',version='',title=title,position=str((x,y)))
    E.SubElement(root.find('node_properties'),'properties',node_id=str(i),format='pickle').text=base64.b64encode(pickle.dumps(settings)).decode()
def link(a,b,out='Data',inp='Data'):
    links=root.find('links')
    E.SubElement(links,'link',id=str(len(links)),source_node_id=str(a),sink_node_id=str(b),source_channel=out,sink_channel=inp,enabled='true')

def table(i,name,title,x,ypos,rows):
    p=Path(name+'.tab').resolve()
    with p.open('w',encoding='utf8',newline='') as f:
        w=csv.writer(f,delimiter='\t')
        w.writerow(['CO2_ppm','Nino_OND','Anomaly_C','ForecastYear','InputSource'])
        w.writerow(['c','c','c','c','s'])
        w.writerow(['','','class','meta','meta'])
        w.writerows(rows)
    node(i,'f',title,x,ypos,recent_paths=[RecentPath(p.name,'basedir',p.name)],source=0)
    return Table(str(p))
def observed(rows):return [[C[t],round(N[t],5),T[t+1],t+1,'Observed'] for t,h in rows]
def export(end):
    x=train(end,1)
    p=np.linalg.lstsq([[1,C[t],round(N[t],5)] for t,h in x],y(x),rcond=None)[0]
    return dict(origin=end,co2_ppm=C[end],nino_ond=round(N[end],5),default_ppm_per_year=round((C[end]-C[end-5])/5,5),intercept=p[0],CO2=p[1],Nino_OND=p[2],co2_min=C[1979],nino_min=min(N[t] for t,h in x),nino_max=max(N[t] for t,h in x),tested_horizon=10,baseline='1951-1980',training_co2_max=C[end-1])
def scenario(end,last):
    return [[r['co2_ppm'],r['nino_ond'],T.get(r['year'],'?'),r['year'],r['input_source']] for r in forecast(end+1,last,model=export(end))['rows']]
short=[(t,1) for t in range(2015,2025)]
a=table(0,'cw_train','학습 1980–2015',130,90,observed(train(2015,1)))
b=table(1,'cw_yearly','매년 관측값 갱신',130,245,observed(short))
f=table(2,'cw_fixed','2015년 기준 전망',130,390,scenario(2015,2025))
c=table(3,'cw_full','학습 1980–2025',130,550,observed(train(2025,1)))
d=table(4,'cw_future','미래 입력 가정',130,710,scenario(2025,2100))
node(5,'l','CO₂ + 엘니뇨',390,80,reg_type=0,learner_name='CO2 + ENSO')
node(6,'s','1년씩 검증',700,180,resampling=5,__version__=4)
node(7,'s','10년 일괄 검증',700,365,resampling=5,__version__=4)
node(9,'l','전체 재학습',390,520,reg_type=0,learner_name='Forecast °C')
node(10,'r','ForecastYear 범위 선택',390,710)
node(8,'p','미래 기온 편차',700,620)
for j,k in [(6,1),(7,2)]:
    link(0,j);link(k,j,'Data','Test Data');link(5,j,'Learner','Learner')
link(0,5);link(3,9);link(9,8,'Model','Predictors');link(4,10);link(10,8,'Matching Data')
E.indent(root)
E.ElementTree(root).write('Climate_App.ows',encoding='utf-8',xml_declaration=True)
Path('model.json').write_text(json.dumps(export(2025),indent=2),encoding='utf8')
lr=LinearRegressionLearner()
m=lr(a)
old=fit(['CO2','Temp','Mean5'],train(2015,1),short)
trend=np.polyval(np.polyfit(range(1980,2016),a.Y,1),range(2016,2026))
assert np.isnan(d.Y).all() and len(d)==75
out=forecast(2026,2100)['rows']
np.testing.assert_allclose(lr(c)(d),[r['anomaly_c'] for r in out],atol=0.00001)
for name,pred in [('previous',old),('persistence',b.X[:,0]*0+[T[t] for t,h in short]),('yearly',m(b)),('fixed',m(f)),('trend',trend)]:
    print(name,'MAE',mae(pred-b.Y),'RMSE',np.sqrt(np.mean((pred-b.Y)**2)))
with open('validation.csv','w',newline='') as fp:
    w=csv.writer(fp);w.writerow(['Year','Observed','Previous','Yearly','Fixed2015','Trend'])
    w.writerows(zip(range(2016,2026),b.Y,old,m(b),m(f),trend))
with open('forecast.csv','w',newline='') as fp:
    w=csv.DictWriter(fp,fieldnames=list(out[0]));w.writeheader();w.writerows(out)
print([r['anomaly_c'] for r in out if r['year'] in (2026,2030,2050,2100)])
assert forecast(2050,2050)['rows']==out[24:25]
assert forecast(2026,2030,annual_ppm=0)['rows'][0]==out[0]
assert forecast(2026,2030,co2_by_year={2027:430})['rows'][2]['co2_ppm']==430
assert forecast(2026,2030,nino_by_year={2028:1})['rows'][3]['nino_ond']==1

