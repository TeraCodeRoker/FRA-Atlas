import { useMemo, useState } from 'react';
import { Panel, PanelHeader, PanelBody } from '../components/layout/Panel';
import '../components/layout/Panel.css';
import './ScenarioPlanning.css';
import { DISTRICTS, STATES, PRESETS } from '../data/scenarioDistricts';
import { computeMetrics, computeDeltas, generateInsights, rankDistricts } from '../utils/scenarioModel';

const SLIDERS = [
  { key: 'forestCover', label: 'Forest Cover (%)', desc: 'Proportion of district area under forest', inverse: false },
  { key: 'tribalDensity', label: 'Tribal Population Density (%)', desc: 'ST population as % of district total', inverse: false },
  { key: 'claimsPending', label: 'Claims Pending (%)', desc: 'Unresolved claims as % of total filed', inverse: true },
  { key: 'encroachmentRate', label: 'Encroachment Rate (%)', desc: 'Disputed / encroached forest area', inverse: true },
  { key: 'gramSabhaActivity', label: 'Gram Sabha Activity (%)', desc: 'Active Gram Sabha participation rate', inverse: false },
];

const WEIGHT_BARS = [
  { key: 'forestCover', label: 'Forest Cover', pct: 35, color: 'var(--risk-excellent)' },
  { key: 'tribalDensity', label: 'Tribal Density', pct: 20, color: 'var(--navy)' },
  { key: 'claimsPending', label: 'Claims Backlog', pct: 15, color: 'var(--risk-moderate)' },
  { key: 'encroachmentRate', label: 'Encroachment', pct: 15, color: 'var(--risk-critical)' },
  { key: 'gramSabhaActivity', label: 'Gram Sabha', pct: 15, color: 'var(--saffron)' },
];

const TABS = [
  { id: 'heatmap', label: 'District Risk Ranking', icon: '🗺️' },
  { id: 'insights', label: 'Scenario Insights', icon: '💡' },
  { id: 'compare', label: 'Compare', icon: '⚖️' },
];

function pct(v) { return `${v}%`; }
function deltaClass(v) { return v > 0 ? 'positive' : v < 0 ? 'negative' : 'neutral'; }
function deltaSign(v) { return v > 0 ? '+' : v < 0 ? '' : '±'; }

export default function ScenarioPlanning() {
  const [stateFilter, setStateFilter] = useState('');
  const [districtId, setDistrictId] = useState(DISTRICTS[0].id);
  const [whatIf, setWhatIf] = useState({ ...DISTRICTS[0] });
  const [tab, setTab] = useState('heatmap');
  const [sortKey, setSortKey] = useState('riskIndex');
  const [sortDir, setSortDir] = useState(-1);

  const districtOptions = stateFilter ? DISTRICTS.filter((d) => d.state === stateFilter) : DISTRICTS;
  const baseline = DISTRICTS.find((d) => d.id === districtId) || DISTRICTS[0];

  function selectDistrict(id) {
    const d = DISTRICTS.find((x) => x.id === id);
    if (!d) return;
    setDistrictId(id);
    setWhatIf({ ...d });
  }

  function updateSlider(key, value) {
    setWhatIf((w) => ({ ...w, [key]: Number(value) }));
  }

  function applyPreset(key) {
    const preset = PRESETS[key];
    if (!preset) return;
    setWhatIf({ ...baseline, ...preset.overrides });
  }

  function resetScenario() {
    setWhatIf({ ...baseline });
  }

  function toggleSort(key) {
    if (sortKey === key) setSortDir((d) => -d);
    else { setSortKey(key); setSortDir(-1); }
  }

  const baselineMetrics = useMemo(() => computeMetrics(baseline, baseline.totalClaims), [baseline]);
  const whatIfMetrics = useMemo(() => computeMetrics(whatIf, baseline.totalClaims), [whatIf, baseline]);
  const delta = useMemo(() => computeDeltas(whatIfMetrics, baselineMetrics), [whatIfMetrics, baselineMetrics]);
  const insights = useMemo(
    () => generateInsights(baseline, whatIf, baselineMetrics, whatIfMetrics),
    [baseline, whatIf, baselineMetrics, whatIfMetrics]
  );
  const ranked = useMemo(() => rankDistricts(DISTRICTS), []);
  const sortedRanked = useMemo(() => {
    return [...ranked].sort((a, b) => sortDir * (a.metrics[sortKey] - b.metrics[sortKey]));
  }, [ranked, sortKey, sortDir]);

  const metricCards = [
    { label: 'FRA Approval Rate', value: `${whatIfMetrics.approvalRate}%`, delta: delta.approvalRate, unit: 'pp vs baseline' },
    { label: 'Risk Index', value: whatIfMetrics.riskIndex, delta: -delta.riskIndex, unit: 'vs baseline' },
    { label: 'District Priority', value: whatIfMetrics.priority, priority: true },
    { label: 'Projected Approvals/yr', value: whatIfMetrics.projectedAnnual.toLocaleString(), delta: delta.projectedAnnual, unit: 'vs baseline' },
  ];

  return (
    <div className="sp-page">
      <div className="sp-inner">
        <div className="sp-header-row">
          <div>
            <h2 className="page-title">Scenario Planning</h2>
            <p className="sp-subtitle">
              Model how forest cover, tribal density, claims backlog, encroachment, and Gram Sabha
              activity drive FRA approval outcomes — adjust a district's conditions and see the
              projected impact instantly.
            </p>
          </div>
        </div>

        <div className="sp-grid">
          {/* Left: controls */}
          <div className="sp-left">
            <Panel>
              <PanelHeader icon="📍" title="Baseline District" />
              <PanelBody>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <select
                    className="form-control"
                    value={stateFilter}
                    onChange={(e) => { setStateFilter(e.target.value); }}
                  >
                    <option value="">All Priority States</option>
                    {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">District</label>
                  <select className="form-control" value={districtId} onChange={(e) => selectDistrict(e.target.value)}>
                    {districtOptions.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} ({d.stateCode})</option>
                    ))}
                  </select>
                </div>
              </PanelBody>
            </Panel>

            <Panel>
              <PanelHeader icon="🎛️" title="Scenario Presets" />
              <PanelBody>
                <div className="sp-presets">
                  {Object.entries(PRESETS).map(([key, p]) => (
                    <button key={key} type="button" className="sp-preset-btn" onClick={() => applyPreset(key)} title={p.description}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </PanelBody>
            </Panel>

            <Panel>
              <PanelHeader
                icon="🔧"
                title="Adjust Scenario"
                actions={<button type="button" className="sp-reset-btn" onClick={resetScenario}>↺ Reset</button>}
              />
              <PanelBody>
                {SLIDERS.map((cfg) => (
                  <div className="sp-slider-row" key={cfg.key}>
                    <div className="sp-slider-label">
                      <span>{cfg.label}</span>
                      <span className={`sp-slider-value ${cfg.inverse ? 'inverse' : ''}`}>{pct(whatIf[cfg.key])}</span>
                    </div>
                    <input
                      type="range" min="0" max="100" value={whatIf[cfg.key]}
                      className="sp-range"
                      onChange={(e) => updateSlider(cfg.key, e.target.value)}
                    />
                    <span className="sp-slider-desc">{cfg.desc}</span>
                  </div>
                ))}
              </PanelBody>
            </Panel>
          </div>

          {/* Right: metrics + tabs */}
          <div className="sp-right">
            <div className="sp-metrics-grid">
              {metricCards.map((m) => (
                <div className="sp-metric-card" key={m.label}>
                  <div className="sp-metric-label">{m.label}</div>
                  {m.priority ? (
                    <span className={`sp-priority-badge sp-priority-badge--lg ${m.value}`}>{m.value} Priority</span>
                  ) : (
                    <div className="sp-metric-value">{m.value}</div>
                  )}
                  {m.delta != null && (
                    <div className={`sp-metric-delta ${deltaClass(m.delta)}`}>
                      {deltaSign(m.delta)}{m.delta} {m.unit}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <Panel>
              <div className="sp-tabs">
                {TABS.map((t) => (
                  <button
                    key={t.id} type="button"
                    className={`sp-tab-btn ${tab === t.id ? 'active' : ''}`}
                    onClick={() => setTab(t.id)}
                  >
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>

              <PanelBody>
                {tab === 'heatmap' && (
                  <div className="sp-table-wrap">
                    <table className="sp-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>District</th>
                          <th>State</th>
                          {[
                            ['riskIndex', 'Risk Index'],
                            ['approvalRate', 'Approval Rate'],
                          ].map(([key, label]) => (
                            <th key={key} className="sp-sortable" onClick={() => toggleSort(key)}>
                              {label} <span className={sortKey === key ? 'sp-sort-active' : ''}>{sortKey === key ? (sortDir === -1 ? '▼' : '▲') : '⇅'}</span>
                            </th>
                          ))}
                          <th>Forest Cover</th>
                          <th>Tribal Density</th>
                          <th>Encroachment</th>
                          <th>Priority</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedRanked.map((d, i) => (
                          <tr key={d.id} className={d.id === districtId ? 'sp-row-active' : ''}>
                            <td className="sp-rank">#{i + 1}</td>
                            <td className="sp-district-name">{d.name}</td>
                            <td><span className="sp-state-chip">{d.stateCode}</span></td>
                            <td>
                              <div className="sp-bar-cell">
                                <div className="sp-bar-bg"><div className={`sp-bar-fill risk-${d.metrics.priority.toLowerCase()}`} style={{ width: `${d.metrics.riskIndex}%` }} /></div>
                                <span>{d.metrics.riskIndex}</span>
                              </div>
                            </td>
                            <td>
                              <div className="sp-bar-cell">
                                <div className="sp-bar-bg"><div className="sp-bar-fill approval" style={{ width: `${d.metrics.approvalRate}%` }} /></div>
                                <span>{d.metrics.approvalRate}%</span>
                              </div>
                            </td>
                            <td>{d.forestCover}%</td>
                            <td>{d.tribalDensity}%</td>
                            <td>{d.encroachmentRate}%</td>
                            <td><span className={`sp-priority-badge ${d.metrics.priority}`}>{d.metrics.priority}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {tab === 'insights' && (
                  <div className="sp-insights-grid">
                    <div>
                      <div className="sp-insights-title">Scenario Insights — {baseline.name}</div>
                      <div className="sp-insights-list">
                        {insights.map((ins, i) => (
                          <div key={i} className={`sp-insight-item ${ins.type}`}>
                            <span className="sp-insight-icon">{ins.icon}</span>
                            <span>{ins.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="sp-insights-title">Model Weight Structure</div>
                      <p className="sp-weight-note">
                        Calibrated weights represent each driver's relative contribution to FRA
                        approval outcomes, based on implementation literature from central Indian
                        forest districts.
                      </p>
                      {WEIGHT_BARS.map((w) => (
                        <div className="sp-weight-row" key={w.key}>
                          <div className="sp-weight-label">
                            <span>{w.label}</span>
                            <span style={{ color: w.color }}>{w.pct}%</span>
                          </div>
                          <div className="sp-weight-bg"><div className="sp-weight-fill" style={{ width: `${w.pct * (100 / 35)}%`, background: w.color }} /></div>
                        </div>
                      ))}
                      <div className="sp-formula-box">
                        <div className="sp-formula-label">Model Formula</div>
                        <code>
                          Score = FC×0.35 + TD×0.20 + (1−CP)×0.15 + (1−ER)×0.15 + GS×0.15<br />
                          ApprovalRate = 15% + Score × 75%<br />
                          RiskIndex = ER×0.35 + (1−FC)×0.30 + CP×0.20 + (1−GS)×0.15
                        </code>
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'compare' && (
                  <div className="sp-compare-grid">
                    <div>
                      <div className="sp-insights-title">🔢 Input Variables</div>
                      <table className="sp-table sp-table--compact">
                        <thead>
                          <tr><th>Variable</th><th>Baseline</th><th>What-If</th><th>Change</th><th>Impact</th></tr>
                        </thead>
                        <tbody>
                          {SLIDERS.map((v) => {
                            const diff = whatIf[v.key] - baseline[v.key];
                            const impact = v.inverse ? -diff : diff;
                            return (
                              <tr key={v.key}>
                                <td>{v.label}</td>
                                <td>{baseline[v.key]}%</td>
                                <td>{whatIf[v.key]}%</td>
                                <td className={`sp-delta-cell ${deltaClass(impact)}`}>{diff >= 0 ? '+' : ''}{diff}pp</td>
                                <td className={`sp-delta-cell ${deltaClass(impact)}`}>{impact > 0 ? '▲ Positive' : impact < 0 ? '▼ Negative' : '— No change'}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div>
                      <div className="sp-insights-title">📊 Output Outcomes</div>
                      <table className="sp-table sp-table--compact">
                        <thead>
                          <tr><th>Metric</th><th>Baseline</th><th>What-If</th><th>Delta</th></tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>Approval Rate</td><td>{baselineMetrics.approvalRate}%</td><td>{whatIfMetrics.approvalRate}%</td>
                            <td className={`sp-delta-cell ${deltaClass(delta.approvalRate)}`}>{delta.approvalRate >= 0 ? '+' : ''}{delta.approvalRate}pp</td>
                          </tr>
                          <tr>
                            <td>Risk Index</td><td>{baselineMetrics.riskIndex}</td><td>{whatIfMetrics.riskIndex}</td>
                            <td className={`sp-delta-cell ${deltaClass(-delta.riskIndex)}`}>{delta.riskIndex >= 0 ? '+' : ''}{delta.riskIndex}</td>
                          </tr>
                          <tr>
                            <td>Priority</td><td>{baselineMetrics.priority}</td><td>{whatIfMetrics.priority}</td><td>—</td>
                          </tr>
                          <tr>
                            <td>Projected Approvals/yr</td><td>{baselineMetrics.projectedAnnual.toLocaleString()}</td><td>{whatIfMetrics.projectedAnnual.toLocaleString()}</td>
                            <td className={`sp-delta-cell ${deltaClass(delta.projectedAnnual)}`}>{delta.projectedAnnual >= 0 ? '+' : ''}{delta.projectedAnnual.toLocaleString()}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </PanelBody>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
