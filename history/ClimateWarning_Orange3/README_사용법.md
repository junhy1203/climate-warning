# Climate Warning — Orange3 project

이 ZIP을 다운로드하여 **모두 압축 해제**하고, `ClimateWarning_Orange3/ClimateWarning.ows` 파일을 Orange3의 File > Open 메뉴에서 여세요.

## 프로젝트 구성

- A 영역: File(train.tab) → Select Columns → Linear Regression / Random Forest → Test & Score (test.tab, Test on test data), Predictions / Save Model.
- B 영역: File(future.tab) → Python Script(+1.5 / +2 / +2.5 / +3°C 첫 도달 연도) → Data Table → Save Data.
- C 영역: File(co2.csv) → Scatter Plot → Data Table.
- D 영역: File(historical.csv) → Scatter Plot → Data Table.

학습·검증 데이터는 이미 Orange3 형식으로 Feature(Year, Scenario), Target(Temperature_Mean), Meta(P05,P95)가 정해져 있습니다.

## 중요: 데이터 파일 불러오기

`.ows` 파일과 `data` 폴더의 상대 경로를 사용하도록 저장했습니다. 압축을 모두 풀어 폴더 구조를 보존하세요.
Orange3 버전/운영체제에 따라 File 위젯이 파일을 자동으로 못 찾으면 해당 File 위젯을 더블클릭하고 `data/` 폴더의 파일을 한 번 선택하면 됩니다.

- 훈련 파일: `data/train.tab` (2015~2079, 260행)
- 검증 파일: `data/test.tab` (2080~2099, 80행)
- 미래 전체: `data/future.tab` (2015~2099, 340행)
- CO2 관측: `data/co2.csv` (1979~2025, 47행)
- 과거 시뮬레이션 기온: `data/historical.csv` (1950~2014, 65행)

`Test & Score`의 설정은 2080~2099년 별도 검증(Test on test data)으로 지정했습니다.
`Predictions`는 두 모델의 예측값을 같이 보여줍니다. Save Model과 Save Data는 원하는 위치를 지정하고 Save 버튼을 눌러 결과를 저장하세요.

### 주의 사항

- IPCC 기온 자료는 산업화 이전(1850~1900년) 대비 20년 평균 전망이며 연간 실측 데이터가 아닙니다.
- AI 학습 정확도는 IPCC 기후전망값을 따라가는 정확도이지, 미래 관측값에 대한 검증이 아닙니다.
- 2080~2099년은 훈련 연도보다 뒤이므로 Random Forest 외삽 예측에 불리합니다.
- 과거 NOAA CO2 데이터는 미래 SSP 농도 자료와 결합하지 않았습니다.
- 위험 기준을 넘는 한 해를 멸망 날짜로 해석하면 안 됩니다.

출처: IPCC AR6 WGI SPM figure 8 panel a, NOAA Global CO2 observations.
이 작업물은 XML, 연결 포트, 데이터 경로, 코드 및 입력 자료 검사를 완료했으나 Orange3 GUI가 현재 작업환경에 설치되어 있지 않아 실제 프로그램에서 열어 보는 최종 UI 테스트는 수행하지 못했습니다.
