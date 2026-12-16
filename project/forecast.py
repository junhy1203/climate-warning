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
ten=choose(10)
short=[(t,1) for t in range(2015,2025)]
long=ahead(2015,10)
future=ahead(2025,10)
for H,cols,test in [(1,one,short),(10,ten,long)]:
    pred=fit(cols,train(2015,H),test)
    print(H,mae(pred-y(test)),np.sqrt(np.mean((pred-y(test))**2)),fit(cols,train(2025,H),ahead(2025,H)))

