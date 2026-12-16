import csv,base64,pickle,xml.etree.ElementTree as E
from pathlib import Path
import numpy as np
from Orange.data import Table
from Orange.regression import LinearRegressionLearner
from Orange.widgets.utils.filedialogs import RecentPath
# https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv
# https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_gl.txt
temp={int(r['Year']):float(r['J-D']) for r in csv.DictReader(Path('nasa.csv').read_text().splitlines()[1:]) if r['Year'].isdigit() and int(r['Year'])<=2025}
co2={int(a[0]):float(a[1]) for line in Path('noaa.txt').read_text().splitlines() if (a:=line.split()) and a[0].isdigit() and int(a[0])<=2025}
root=E.parse('ClimateWarning_SSP.ows').getroot()
root.set('title','Climate Warning | Observations')
root.set('description','NASA GISTEMP v4 (1951–1980 baseline), NOAA global CO2. Predict next year using previous observations only.')
for k in ['nodes','links','node_properties']:root.find(k).clear()
root.find('session_state/window_groups/group/window_state').set('node_id','6')
def node(i,typ,title,x,y,**settings):
    name,mod,cls={'f':('File','data.owfile','OWFile'),'l':('Linear Regression','model.owlinearregression','OWLinearRegression'),'s':('Test and Score','evaluate.owtestandscore','OWTestAndScore'),'p':('Predictions','evaluate.owpredictions','OWPredictions')}[typ]
    E.SubElement(root.find('nodes'),'node',id=str(i),name=name,qualified_name='Orange.widgets.'+mod+'.'+cls,project_name='Orange3',version='',title=title,position=str((x,y)))
    E.SubElement(root.find('node_properties'),'properties',node_id=str(i),format='pickle').text=base64.b64encode(pickle.dumps(settings)).decode()
def link(a,b,out='Data',inp='Data'):
    links=root.find('links')
    E.SubElement(links,'link',id=str(len(links)),source_node_id=str(a),sink_node_id=str(b),source_channel=out,sink_channel=inp,enabled='true')
def data(i,name,title,x,y,first,last):
    p=Path(name+'.tab').resolve()
    with p.open('w',encoding='utf8',newline='') as f:
        w=csv.writer(f,delimiter='\t')
        w.writerow(['CO2_ppm','Temp_C','Mean5_C','NextTemp_C','InputYear','ForecastYear'])
        w.writerow(['c']*6)
        w.writerow(['','','','class','meta','meta'])
        for t in range(first,last+1):
            w.writerow([co2[t-1],temp[t-1],round(sum(temp[j] for j in range(t-5,t))/5,4),temp[t] if t<2026 else '?',t-1,t])
    node(i,'f',title,x,y,recent_paths=[RecentPath(p.name,'basedir',p.name)],source=0)
    return Table(str(p))
a=data(0,'obs_train','학습 1980–2015',140,100,1980,2015)
b=data(1,'obs_test','검증 2016–2025',140,260,2016,2025)
c=data(2,'obs_all','전체 학습 1980–2025',140,440,1980,2025)
d=data(3,'obs_input','2025 관측값',140,600,2026,2026)
node(4,'l','다중 선형회귀',400,70,reg_type=0,learner_name='Linear')
node(5,'s','과거 10년 검증',680,195,resampling=5,__version__=4)
node(7,'l','전체 자료로 재학습',400,440,reg_type=0,learner_name='Forecast 2026')
node(6,'p','2026 기온 편차 예측',680,535)
link(0,4);link(0,5);link(1,5,'Data','Test Data');link(4,5,'Learner','Learner')
link(2,7);link(7,6,'Model','Predictors');link(3,6)
E.indent(root)
E.ElementTree(root).write('Climate_Observed.ows',encoding='utf-8',xml_declaration=True)
lr=LinearRegressionLearner()
assert len(c)==46 and np.isnan(d.Y).all() and len(b)==10
print('MAE, persistence MAE, 2026',np.mean(abs(lr(a)(b)-b.Y)),np.mean(abs(b.X[:,1]-b.Y)),lr(c)(d),d.X)
