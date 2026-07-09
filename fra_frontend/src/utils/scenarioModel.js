/**
 * Scenario Planning what-if model.
 * Weights calibrated to FRA implementation literature.
 */

const WEIGHTS = {
  forestCover: 0.35,
  tribalDensity: 0.20,
  claimsPending: 0.15,    // inverse — high pending = bad
  encroachmentRate: 0.15, // inverse — high encroachment = bad
  gramSabhaActivity: 0.15,
};

function norm(val, invert = false) {
  const n = Math.min(100, Math.max(0, val)) / 100;
  return invert ? 1 - n : n;
}

/** Composite approval score for a scenario: approvalRate, riskIndex, priority, projectedAnnual. */
export function computeMetrics(scenario, baselineTotalClaims = 6000) {
  const score =
    norm(scenario.forestCover) * WEIGHTS.forestCover +
    norm(scenario.tribalDensity) * WEIGHTS.tribalDensity +
    norm(scenario.claimsPending, true) * WEIGHTS.claimsPending +
    norm(scenario.encroachmentRate, true) * WEIGHTS.encroachmentRate +
    norm(scenario.gramSabhaActivity) * WEIGHTS.gramSabhaActivity;

  const approvalRate = Math.round(15 + score * 75);

  const riskRaw =
    norm(scenario.encroachmentRate) * 0.35 +
    norm(scenario.forestCover, true) * 0.30 +
    norm(scenario.claimsPending) * 0.20 +
    norm(scenario.gramSabhaActivity, true) * 0.15;
  const riskIndex = Math.round(riskRaw * 100);

  let priority;
  if (approvalRate < 40 || riskIndex > 65) priority = 'High';
  else if (approvalRate < 60 || riskIndex > 45) priority = 'Medium';
  else priority = 'Low';

  const projectedAnnual = Math.round(baselineTotalClaims * (approvalRate / 100));

  return { approvalRate, riskIndex, priority, projectedAnnual };
}

export function computeDeltas(whatIfMetrics, baselineMetrics) {
  return {
    approvalRate: whatIfMetrics.approvalRate - baselineMetrics.approvalRate,
    riskIndex: whatIfMetrics.riskIndex - baselineMetrics.riskIndex,
    projectedAnnual: whatIfMetrics.projectedAnnual - baselineMetrics.projectedAnnual,
  };
}

/** Contextual insights for a scenario vs baseline. */
export function generateInsights(baseline, whatIf, baselineMetrics, whatIfMetrics) {
  const insights = [];
  const delta = computeDeltas(whatIfMetrics, baselineMetrics);

  if (whatIf.encroachmentRate > 35) {
    const gain = computeMetrics({ ...whatIf, encroachmentRate: 20 }, baseline.totalClaims).approvalRate - whatIfMetrics.approvalRate;
    insights.push({
      type: 'warning', icon: '⚠️',
      text: `Encroachment at ${whatIf.encroachmentRate}% is a primary suppressor. Reducing to 20% could gain ~${gain}% approval rate.`,
    });
  }

  if (whatIf.forestCover < 50) {
    insights.push({
      type: 'critical', icon: '🌲',
      text: 'Forest cover below 50% critically reduces claimable forest area. FRA Section 3 eligibility may be challenged for many claimants.',
    });
  }

  if (whatIf.gramSabhaActivity < 50) {
    const gain = computeMetrics({ ...whatIf, gramSabhaActivity: 80 }, baseline.totalClaims).approvalRate - whatIfMetrics.approvalRate;
    insights.push({
      type: 'opportunity', icon: '🏘️',
      text: `Low Gram Sabha activity (${whatIf.gramSabhaActivity}%) is limiting verification throughput. Mobilising to 80% could add ~${gain}% approval rate.`,
    });
  }

  if (whatIf.claimsPending > 60) {
    insights.push({
      type: 'warning', icon: '📋',
      text: `${whatIf.claimsPending}% claims pending signals administrative bottleneck. Dedicated SDLCs could clear backlog in 2-3 quarters.`,
    });
  }

  if (delta.approvalRate > 0) {
    insights.push({
      type: 'positive', icon: '📈',
      text: `Your scenario improves approval rate by ${delta.approvalRate}pp (+${delta.projectedAnnual.toLocaleString()} approvals/year vs baseline).`,
    });
  } else if (delta.approvalRate < 0) {
    insights.push({
      type: 'negative', icon: '📉',
      text: `Your scenario reduces approval rate by ${Math.abs(delta.approvalRate)}pp (${delta.projectedAnnual.toLocaleString()} fewer approvals/year).`,
    });
  } else {
    insights.push({
      type: 'neutral', icon: '➡️',
      text: 'Approval rate unchanged from baseline. Adjust key drivers (forest cover, encroachment, Gram Sabha) for meaningful impact.',
    });
  }

  if (whatIf.tribalDensity > 80) {
    insights.push({
      type: 'opportunity', icon: '👥',
      text: `High tribal density (${whatIf.tribalDensity}%) is a strong eligibility multiplier under FRA. Ensure documentation and legal support is scaled to match demand.`,
    });
  }

  return insights;
}

/** All districts ranked by risk index (descending), each annotated with its computed metrics. */
export function rankDistricts(districts) {
  return districts
    .map((d) => ({ ...d, metrics: computeMetrics(d, d.totalClaims) }))
    .sort((a, b) => b.metrics.riskIndex - a.metrics.riskIndex);
}
