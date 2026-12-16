# Climate Warning 관측 기반 기온 예측

압축을 한 폴더에 풀고 Orange3에서 Climate_App.ows를 연다. Orange 3.40.0으로 확인했다.

## 기간 변경

- 아래쪽 ‘ForecastYear 범위 선택’을 더블클릭한다. 조건에서 ForecastYear를 고르고 원하는 연도 하나 또는 두 연도 사이를 지정한다. ‘미래 기온 편차’의 Forecast °C가 예측값이다. 기본 표는 2026~2100년이다.
- Anomaly_C의 ?는 아직 모르는 관측값이며 이 때문에 예측 창 점수는 NA이다. InputSource는 전년도 입력의 출처다. observed 행도 결과는 예측이다.
- 기본 기간 밖의 예시를 만들려면 압축을 푼 폴더에서 아래 명령을 실행하고 ‘미래 입력 가정’에서 새 파일을 선택한다. 기존 파일을 덮어쓰지 않으므로 새 이름을 사용한다.

```
python climate_api.py 2040 2110 --annual-ppm 1.5 --orange-tab scenario.tab
```

## 앱 연동

Python 3 표준 라이브러리와 climate_api.py, model.json만 필요하다. 시작과 끝을 포함한다. 같은 연도를 두 번 지정하면 한 해만 반환한다.

```python
from climate_api import forecast
a = forecast(2030, 2050)
b = forecast(2030, 2050, annual_ppm=1.5, co2_by_year={2035: 445}, nino_by_year={2035: -0.6})
```

입력 연도 t의 연평균 CO₂ 농도(ppm)와 10~12월 Niño 3.4 평균(°C)으로 t+1년 기온 편차를 계산한다. 농도를 지정하면 이후 그 농도부터 연간 증가량을 더한다. 미래 Niño 지수의 미지정 연도는 중립인 0으로 가정한다. 기본 증가량은 2020~2025년 관측 농도 차를 5로 나눈 연 2.638 ppm이다. 농도 증가량은 온실가스 배출량과 다르다.

앱은 rows의 year와 anomaly_c를 그리고 input_source, outside_training_range(훈련 입력 범위 이탈), beyond_backtest(10년 초과)를 함께 표시한다. 2025년 CO₂부터 이미 학습 입력 범위를 넘는다. 모든 기온은 1951~1980년 지구 평균 대비 편차다. 산업화 이전 대비 온난화 기준에 직접 대입하지 않는다. 장기 결과는 입력 가정에 따른 선형 외삽이다. 탄소 순환이나 해양 열 흡수 등을 계산하지 않는다.

## 검증

train_app.py를 Orange Python에서 실행하면 같은 폴더의 자료로 다시 학습하고 기본 산출물을 다시 쓴다. 소스 CSV와 텍스트는 2026년 일부 값을 포함하나 학습·검증·예측 입력은 모두 2025년까지로 제한했다. 현재 배포된 관측 자료로 과거를 재구성했으며 당시 발표 시점의 자료와 차이가 있을 수 있다.

1995~2014년을 각각 마지막 학습 연도로 두고 다음 해 평균 절대오차가 가장 낮은 조합을 8개 후보에서 골랐다. 이후 1980~2015년 목표값으로 회귀계수를 고정해 2016~2025년을 평가했다. 매년 직전 관측을 갱신하면 MAE 0.085°C, RMSE 0.107°C다. 이전 모델 MAE는 0.110°C다. 2015년 이후 관측 입력 없이 2010~2015년 CO₂ 추세와 중립 ENSO를 쓰면 MAE 0.115°C, RMSE 0.138°C다. 같은 기간 단순 연도별 선형 추세의 MAE는 0.164°C다. validation.csv에 연도별 오차 비교용 값이 있다. 단일 10년 구간 결과로 장기 정확도를 보장할 수 없다. 2023~2025년에는 연속으로 실제보다 낮게 예측했다.

최종 모델은 1980~2025년 기온 46건으로 다시 학습했다. forecast.csv는 기본 가정에서 계산한 예시다.

## 자료

- [NASA GISTEMP v4 전 지구 J-D](https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv)
- [NOAA GML 전 지구 연평균 CO₂](https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_gl.txt)
- [NOAA PSL Niño 3.4, 파일 표기 ERSST v6](https://psl.noaa.gov/data/correlation/nina34.anom.data)
