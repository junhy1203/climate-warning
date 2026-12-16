from pathlib import Path
import csv,sys,pickle,base64,xml.etree.ElementTree as E
from Orange.data import Table
from Orange.widgets.utils.filedialogs import RecentPath
from Orange.regression import LinearRegressionLearner,RandomForestRegressionLearner
import numpy as np
src=Path(sys.argv[1])
root=E.Element('scheme',version='2.0',title='Climate Warning | SSP',description='IPCC AR6 scenario approximation, 20-year mean, °C above 1850–1900')
nodes=E.SubElement(root,'nodes')
links=E.SubElement(root,'links')
E.SubElement(root,'annotations')
props=E.SubElement(root,'node_properties')
old=E.parse(src/'ClimateWarning.ows')
def node(i,title,x,y,**settings):
    n=old.find(f"./nodes/node[@id='{i}']")
    n.set('title',title)
    n.set('position',str((x,y)))
    nodes.append(n)
    E.SubElement(props,'properties',node_id=str(i),format='pickle').text=base64.b64encode(pickle.dumps(settings)).decode()
tables=[]
for i,name,title,y in [(0,'train','학습 2015–2079',175),(4,'test','검증 2080–2099',425)]:
    path=Path('SSP_'+name+'.tab').resolve()
    rows=list(csv.reader((src/'data'/(name+'.tab')).read_text(encoding='utf-8-sig').splitlines(),delimiter='\t'))[3:]
    ssps=sorted(set(r[1] for r in rows))
    assert len(ssps)==4
    with path.open('w',encoding='utf8',newline='') as f:
        w=csv.writer(f,delimiter='\t')
        w.writerow(['Scenario']+['Years_'+s for s in ssps]+['Warming_C','Year','P05','P95'])
        w.writerow(['d']+['c']*8)
        w.writerow(['']*5+['class']+['meta']*3)
        for year,s,t,a,b in rows:
            w.writerow([s]+[(int(year)-2015 if k==s else 0) for k in ssps]+[t,year,a,b])
    tables.append(Table(str(path)))
    node(i,title,130,y,recent_paths=[RecentPath(path.name,'basedir',path.name)],source=0)
node(2,'SSP별 선형회귀',370,85,reg_type=0,learner_name='SSP Linear')
node(3,'랜덤 포레스트',370,270,n_estimators=100,use_random_state=True,learner_name='Random Forest')
node(5,'성능 비교',650,340,resampling=5,__version__=4)
node(6,'IPCC 전망과 예측 비교',650,125)
node(7,'예측 결과표',890,125)
for link in old.findall('./links/link')[1:11]:
    if link.get('source_node_id')=='1':link.set('source_node_id','0')
    links.append(link)
g=E.SubElement(E.SubElement(E.SubElement(root,'session_state'),'window_groups'),'group',name='Results',default='true')
E.SubElement(g,'window_state',node_id='5')
E.indent(root)
E.ElementTree(root).write('ClimateWarning_SSP.ows',encoding='utf-8',xml_declaration=True)
train,test=tables
print(len(train),len(test))
for l in [LinearRegressionLearner(),RandomForestRegressionLearner(n_estimators=100,random_state=0,min_samples_split=5)]:
    err=l(train)(test)-test.Y
    print(l.name,np.sqrt(np.mean(err**2)),np.mean(abs(err)))
