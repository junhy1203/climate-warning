"""Build a standalone Korean reference and check the 75 forecasts with stdlib."""
from pathlib import Path
import csv,json,math
D=Path(__file__).resolve().parent
M=D.parent/'project'/'Masan_Orange'
def read(name):
    with (M/name).open(encoding='utf-8-sig',newline='') as f:
        return list(csv.reader(f))
coeff=json.loads((M/'coefficients.json').read_text())
keys=['global','maximum','morning','evening','night']
labels=['지구 기온 편차(°C)','최고 33°C 이상(일)','08시 25°C 이상(일)','18시 30°C 이상(일)','23시 25°C 이상(일)']
def predict(c,e):
    return [a+b*c+d*e for a,b,d in (coeff[k] for k in keys)]
rows=[['연도','전년 CO₂(ppm)','전년 수온 편차(°C)',*labels]]
expected=read('comparison.csv')[1:]
assert len(expected)==75
for year,r in enumerate(expected,2026):
    c=round(425.63+(year-2026)*2.638,3)
    e=-0.58333 if year==2026 else 0
    result=predict(c,e)
    assert int(r[0])==year and all(math.isclose(a,float(b),abs_tol=1e-8) for a,b in zip(result,[r[1],*r[3:7]]))
    rows.append([year,c,e,*[round(v,9) for v in result]])
with (D/'forecast.csv').open('w',encoding='utf-8-sig',newline='') as f:
    csv.writer(f).writerows(rows)
def table(title,data):
    def line(r):return '| '+' | '.join(map(str,r))+' |'
    return '\n\n## '+title+'\n\n'+'\n'.join([line(data[0]),line(['---']*len(data[0])),*map(line,data[1:])])
s=(D/'guide.md').read_text(encoding='utf8')
s+=table('계수 원본',[['목표','절편','CO₂ 계수','수온 계수']]+[[l,*coeff[k]] for l,k in zip(labels,keys)])
s+=table('검증 요약 · Masan_Orange/scores.csv',read('scores.csv'))
s+=table('2050년 조건 비교 · 2026년부터 적용, 수온 편차 0°C',[['연간 ppm','2049년 농도',*labels]]+[[v,round(425.63+24*v,3),*[round(a,3) for a in predict(425.63+24*v,0)]] for v in [0,1,2.638,4]])
s+=table('학습 자료 · Masan_Orange/annual.csv',read('annual.csv'))
s+=table('기본 조건 시뮬레이션 · docs/forecast.csv',rows)
s+=table('검증 연도별 오차 · Masan_Orange/validation.csv',read('validation.csv'))
(D.parent/'GPT_CONTEXT.md').write_text(s+'\n',encoding='utf8')
