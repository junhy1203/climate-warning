# Climate Warning: first 20-year-average threshold crossing by SSP
# Input: Future IPCC scenario table (Year, Scenario, Temperature_Mean)
# Output: Orange Data Table (16 rows: 4 SSP x 4 thresholds)
import Orange
import numpy as np

if in_data is None or len(in_data) == 0:
    out_data = None
else:
    years = in_data.get_column('Year')
    temps = in_data.get_column('Temperature_Mean')
    var = in_data.domain['Scenario']
    values = in_data.get_column(var)
    if var.is_discrete:
        scenarios = [var.values[int(v)] if not np.isnan(v) else '' for v in values]
    else:
        scenarios = [str(v) for v in values]

    thresholds = [1.5, 2.0, 2.5, 3.0]
    rows, labels = [], []
    for scenario in sorted(set(scenarios)):
        if not scenario:
            continue
        for limit in thresholds:
            crossing = [int(y) for y,t,s in zip(years, temps, scenarios)
                        if s == scenario and np.isfinite(t) and t >= limit]
            year = min(crossing) if crossing else np.nan
            rows.append([float(limit), year])
            labels.append([scenario, '도달' if crossing else '2099년까지 미도달'])

    domain = Orange.data.Domain(
        [Orange.data.ContinuousVariable('Threshold_C'),
         Orange.data.ContinuousVariable('First_Year')],
        metas=[Orange.data.StringVariable('Scenario'),
               Orange.data.StringVariable('Status')])
    out_data = Orange.data.Table.from_numpy(
        domain,
        X=np.asarray(rows, dtype=float),
        metas=np.asarray(labels, dtype=object))
