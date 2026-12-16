from masan_build import *
types={'r':('Select Rows','data.owselectrows','OWSelectRows'),'f':('File','data.owfile','OWFile'),'l':('Linear Regression','model.owlinearregression','OWLinearRegression'),'s':('Test and Score','evaluate.owtestandscore','OWTestAndScore'),'p':('Predictions','evaluate.owpredictions','OWPredictions'),'t':('Data Table','data.owtable','OWTable'),'x':('Python Script','data.owpythonscript','OWPythonScript')}
def init(title,default):
 global root
 root=E.fromstring(f'<scheme version="2.0" title="{title}" description="1980–2025 NASA / NOAA / ERA5-Land"><nodes/><links/><annotations/><node_properties/><session_state><window_groups><group name="Results" default="true"><window_state node_id="{default}"/></group></window_groups></session_state></scheme>')
def node(i,typ,title,x,y,**settings):
 name,mod,cls=types[typ]
 E.SubElement(root.find('nodes'),'node',id=str(i),name=name,qualified_name='Orange.widgets.'+mod+'.'+cls,project_name='Orange3',version='',title=title,position=str((x,y)))
 E.SubElement(root.find('node_properties'),'properties',node_id=str(i),format='pickle').text=base64.b64encode(pickle.dumps(settings)).decode()
def link(a,b,out='Data',inp='Data'):
 links=root.find('links')
 E.SubElement(links,'link',id=str(len(links)),source_node_id=str(a),sink_node_id=str(b),source_channel=out,sink_channel=inp,enabled='true')
def file(i,name,title,x,y):
 p=(P/(name+'.tab')).resolve()
 node(i,'f',title,x,y,recent_paths=[RecentPath(p.name,'basedir',p.name)],source=0)
def finish(name):
 E.indent(root)
 E.ElementTree(root).write(P/(name+'.ows'),encoding='utf-8',xml_declaration=True)
titles=['지구 기온 편차','최고 33°C 이상','08시 25°C 이상','18시 30°C 이상','23시 25°C 이상']
init('기온과 마산의 더위 일수',14)
file(10,'future','미래 CO₂와 수온',130,660)
node(11,'r','예측 연도 선택',390,660)
node(12,'p','5개 회귀 예측',620,345,show_scores=False)
link(10,11);link(11,12,'Matching Data')
for j,k in enumerate(keys):
 file(j,k,titles[j],130,85+j*115)
 node(j+5,'l',labels[j]+' 회귀',390,85+j*115,reg_type=0,learner_name=labels[j])
 link(j,j+5);link(j+5,12,'Model','Predictors')
# Store only the empirical frequency distribution for the original app.
freq=[]
for i in range(4):
 v,cnt=np.unique(recent[:,i],return_counts=True)
 freq.append([v.tolist(),cnt.tolist()])
script="""# 입력은 Orange Predictions의 출력 표입니다.
import numpy as np
from Orange.data import Table,Domain,ContinuousVariable
out_data=None
names="""+repr(labels)+"""
ref="""+repr(freq)+"""
if in_data is not None and all(k in in_data.domain for k in names):
    get=in_data.get_column
    t=get(names[0])
    yr=get('예측연도')
    cols=[yr,t,t-1.19]
    headers=['연도','기온차 °C','2025년 대비']
    for name,limit,(v,c) in zip(names[1:],[33,25,30,25],ref):
        vals=np.array(v)
        app=np.array([np.sum(np.array(c)[vals+(z-1.015)>=limit])/10 for z in t])
        cols.extend([get(name),app])
        headers.extend([name+' 회귀',name+' 앱'])
    variables=[ContinuousVariable(k,number_of_decimals=(0 if i==0 else 2 if i<3 else 1)) for i,k in enumerate(headers)]
    out_data=Table.from_numpy(Domain(variables),np.column_stack(cols))
    out_data.name='기온과 더위 일수'
"""
node(13,'x','앱 방식과 비교',840,345,scriptText=script,scriptLibrary=[dict(name='마산 비교',script=script,filename=None)],__version__=2)
node(14,'t','연도별 통합표',1040,345)
link(12,13,'Predictions')
root.find('links')[-1].set('source_channel_id','annotated')
link(13,14)
for n in root.find('nodes'):
 x,y=map(int,n.get('position').strip('()').split(','))
 n.set('position',str((round(x*.72),round(y*.90))))
finish('01_Masan_All')
init('2016–2025 검증',4)
for j,k in enumerate(keys):
 i=10*j;y0=80+145*j
 file(i,k+'_train',titles[j]+' 학습',110,y0)
 file(i+1,k+'_test','검증 '+labels[j],540,y0)
 node(i+2,'l',labels[j]+' 회귀',330,y0-22,reg_type=0,learner_name=labels[j])
 node(i+4,'s',labels[j]+' 검증',790,y0,resampling=5,__version__=4)
 link(i,i+2);link(i,i+4);link(i+1,i+4,'Data','Test Data');link(i+2,i+4,'Learner','Learner')
finish('02_Validation')
# Validate the derived columns on the original 75 inputs, without any GUI dependencies.
dom=Table(str((P/'future.tab').resolve())).domain
from Orange.data import Domain,ContinuousVariable
in_data=Table.from_numpy(Domain([ContinuousVariable(n) for n in ['예측연도']+labels]),np.column_stack([future[:,3],*forecasts]))
expected=app.copy()
exec(script)
np.testing.assert_allclose(out_data.X[:,4::2],expected)
print(out_data.X[24])

