"""Local, dependency-free forecast function for the future app."""
import json,math,argparse
from pathlib import Path
def forecast(start_year,end_year,*,annual_ppm=None,co2_by_year=None,nino_by_year=None,model=None):
    if model is None:
        model=json.loads(Path(__file__).with_name('model.json').read_text(encoding='utf8'))
    base=model['origin']
    if type(start_year)!=int or type(end_year)!=int or not base<start_year<=end_year:
        raise ValueError('Choose integer years after the last observation, start <= end')
    def value(x):
        if isinstance(x,bool) or not math.isfinite(float(x)):raise ValueError('Expected finite number')
        return float(x)
    def path(series):
        if series is None:return {}
        return {int(k):value(v) for k,v in series.items()}
    ppm,enso=path(co2_by_year),path(nino_by_year)
    if any(k<=base or k>=end_year for k in ppm.keys()|enso.keys()):
        raise ValueError('Scenario inputs apply to years after origin through end_year - 1')
    rate=value(model['default_ppm_per_year'] if annual_ppm is None else annual_ppm)
    c=model['co2_ppm']
    rows=[]
    for t in range(base,end_year):
        if t>base:c=ppm.get(t,c+rate)
        n=model['nino_ond'] if t==base else enso.get(t,0.)
        if not math.isfinite(c) or c<=0:raise ValueError('CO2 must be positive and finite')
        if t+1<start_year:continue
        anomaly=model['intercept']+c*model['CO2']+n*model['Nino_OND']
        if not math.isfinite(anomaly):raise ValueError('Invalid forecast')
        rows.append(dict(year=t+1,input_year=t,co2_ppm=round(c,5),nino_ond=n,
            anomaly_c=round(anomaly,5),input_source='observed' if t==base else 'scenario',
            outside_training_range=not(model['co2_min']<=c<=model['training_co2_max'] and model['nino_min']<=n<=model['nino_max']),
            beyond_backtest=t+1-base>model['tested_horizon']))
    return dict(baseline='1951-1980',origin=base,annual_ppm=rate,rows=rows)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('start',type=int);p.add_argument('end',type=int)
    p.add_argument('--annual-ppm',type=float)
    p.add_argument('--orange-tab',help='Write an Orange input table for the requested years')
    a=p.parse_args()
    result=forecast(a.start,a.end,annual_ppm=a.annual_ppm)
    if a.orange_tab:
        import csv
        with open(a.orange_tab,'x',newline='',encoding='utf8') as fp:
            w=csv.writer(fp,delimiter='\t')
            w.writerow(['CO2_ppm','Nino_OND','Anomaly_C','ForecastYear','InputSource'])
            w.writerow(['c','c','c','c','s'])
            w.writerow(['','','class','meta','meta'])
            for r in result['rows']:
                w.writerow([r['co2_ppm'],r['nino_ond'],'?',r['year'],r['input_source']])
    else:
        print(json.dumps(result,allow_nan=False))

