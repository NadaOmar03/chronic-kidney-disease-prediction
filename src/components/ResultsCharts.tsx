import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  getDisplayFeatureLabel,
  getPatientFeatureInsights,
  type PredictionResult,
} from '../utils/ckdPredictor';

interface ResultsChartsProps {
  results: PredictionResult[];
}

type RiskLevel = PredictionResult['riskLevel'];

type PatientRecordWithId = PredictionResult & {
  id: string;
};

const RISK_ORDER: RiskLevel[] = ['High', 'Moderate', 'Low'];

const riskColors: Record<RiskLevel, string> = {
  High: 'bg-rose-500',
  Moderate: 'bg-amber-500',
  Low: 'bg-emerald-500',
};

const riskTextColors: Record<RiskLevel, string> = {
  High: 'text-rose-600 dark:text-rose-300',
  Moderate: 'text-amber-600 dark:text-amber-300',
  Low: 'text-emerald-600 dark:text-emerald-300',
};

const strokeColors: Record<RiskLevel, string> = {
  High: '#f43f5e',
  Moderate: '#f59e0b',
  Low: '#10b981',
};

function polarToCartesian(cx: number, cy: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  };
}

function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

  return ['M', start.x, start.y, 'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y].join(' ');
}

function toNumericValue(value: string | number): number | null {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function normalizeFeatureKey(value: string) {
  return value.toLowerCase().replace(/[\s_-]/g, '');
}

function findFeatureValue(patient: PredictionResult, featureName: string): string | number | undefined {
  const normalizedTarget = normalizeFeatureKey(featureName);
  return Object.entries(patient.features).find(([key]) => normalizeFeatureKey(key) === normalizedTarget)?.[1];
}

function getPatientRank(results: PredictionResult[], patient: PredictionResult) {
  const sorted = [...results].sort((a, b) => b.confidence - a.confidence);
  const rank = sorted.findIndex(
    (candidate) =>
      candidate.name === patient.name &&
      candidate.confidence === patient.confidence &&
      candidate.prediction === patient.prediction,
  );
  return rank >= 0 ? rank + 1 : sorted.length;
}

function getRiskBarClass(riskLevel: RiskLevel) {
  if (riskLevel === 'High') return 'bg-linear-to-r from-rose-500 to-red-500';
  if (riskLevel === 'Moderate') return 'bg-linear-to-r from-amber-400 to-orange-500';
  return 'bg-linear-to-r from-emerald-500 to-teal-500';
}

export default function ResultsCharts({ results }: ResultsChartsProps) {
  const patients = useMemo<PatientRecordWithId[]>(
    () => results.map((patient, index) => ({ ...patient, id: `${index}-${patient.name}` })),
    [results],
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(patients[0]?.id ?? null);

  const filteredPatients = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return patients;
    return patients.filter((patient) => patient.name.toLowerCase().includes(query));
  }, [patients, searchTerm]);

  useEffect(() => {
    if (!patients.length) {
      setSelectedPatientId(null);
      return;
    }

    const hasSelected = patients.some((patient) => patient.id === selectedPatientId);
    if (!hasSelected) {
      setSelectedPatientId(patients[0].id);
    }
  }, [patients, selectedPatientId]);

  useEffect(() => {
    if (!filteredPatients.length) return;
    const hasSelected = filteredPatients.some((patient) => patient.id === selectedPatientId);
    if (!hasSelected) {
      setSelectedPatientId(filteredPatients[0].id);
    }
  }, [filteredPatients, selectedPatientId]);

  const selectedPatient =
    filteredPatients.find((patient) => patient.id === selectedPatientId) ??
    patients.find((patient) => patient.id === selectedPatientId) ??
    filteredPatients[0] ??
    patients[0];

  const totalPatients = patients.length;
  const ckdCount = patients.filter((result) => result.prediction === 'CKD').length;
  const nonCkdCount = totalPatients - ckdCount;
  const averageConfidence =
    totalPatients > 0
      ? Math.round((patients.reduce((sum, result) => sum + result.confidence, 0) / totalPatients) * 10) / 10
      : 0;

  const riskDistribution = RISK_ORDER.map((riskLevel) => ({
    riskLevel,
    count: patients.filter((result) => result.riskLevel === riskLevel).length,
  }));

  const confidenceBuckets = useMemo(
    () => [
      { label: '50-60', count: patients.filter((patient) => patient.confidence >= 50 && patient.confidence < 60).length },
      { label: '60-70', count: patients.filter((patient) => patient.confidence >= 60 && patient.confidence < 70).length },
      { label: '70-80', count: patients.filter((patient) => patient.confidence >= 70 && patient.confidence < 80).length },
      { label: '80-90', count: patients.filter((patient) => patient.confidence >= 80 && patient.confidence < 90).length },
      { label: '90-100', count: patients.filter((patient) => patient.confidence >= 90).length },
    ],
    [patients],
  );

  const maxBucketCount = Math.max(...confidenceBuckets.map((bucket) => bucket.count), 1);

  let currentAngle = 0;
  const donutSegments = riskDistribution.map(({ riskLevel, count }) => {
    const percentage = totalPatients > 0 ? count / totalPatients : 0;
    const startAngle = currentAngle;
    const endAngle = currentAngle + percentage * 360;
    currentAngle = endAngle;

    return {
      riskLevel,
      count,
      path: percentage > 0 ? describeArc(60, 60, 42, startAngle, endAngle) : null,
    };
  });

  const patientInsights = selectedPatient ? getPatientFeatureInsights(selectedPatient) : [];
  const hasContributionData = Boolean(selectedPatient?.modelContributions?.features?.length);
  const supportingDrivers = patientInsights.filter((insight) => insight.direction === 'supporting').slice(0, 5);
  const opposingSignals = patientInsights.filter((insight) => insight.direction === 'opposing').slice(0, 4);
  const maxInsightImpact = Math.max(...patientInsights.map((insight) => insight.impact), 1);

  const patientRank = selectedPatient ? getPatientRank(patients, selectedPatient) : 0;
  const percentile =
    selectedPatient && totalPatients > 0
      ? Math.round(((totalPatients - patientRank + 1) / totalPatients) * 100)
      : 0;

  const comparisonMetrics = useMemo(() => {
    if (!selectedPatient) return [];
    return supportingDrivers
      .map((insight) => {
        const contributionValue = selectedPatient.modelContributions?.features.find(
          (feature) => normalizeFeatureKey(feature.feature) === normalizeFeatureKey(insight.key),
        )?.value;
        const rawValue = contributionValue ?? findFeatureValue(selectedPatient, insight.key);
        const numericValue = rawValue === undefined ? null : toNumericValue(rawValue);
        if (numericValue === null) return null;

        const cohortValues = patients
          .map((patient) => {
            const candidateValue =
              patient.modelContributions?.features.find(
                (feature) => normalizeFeatureKey(feature.feature) === normalizeFeatureKey(insight.key),
              )?.value ?? findFeatureValue(patient, insight.key);
            return candidateValue === undefined ? null : toNumericValue(candidateValue);
          })
          .filter((value): value is number => value !== null);

        if (!cohortValues.length) return null;

        const averageValue = cohortValues.reduce((sum, value) => sum + value, 0) / cohortValues.length;
        return {
          label: getDisplayFeatureLabel(insight.key),
          patientValue: numericValue,
          averageValue,
          difference: numericValue - averageValue,
          impact: insight.impact,
        };
      })
      .filter((metric): metric is NonNullable<typeof metric> => metric !== null)
      .slice(0, 4);
  }, [patients, selectedPatient, supportingDrivers]);

  const maxComparisonDelta = Math.max(...comparisonMetrics.map((metric) => Math.abs(metric.difference)), 1);

  return (
    <section className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.9fr_0.9fr]">
        <div className="bg-white dark:bg-slate-900/70 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Outcome Overview</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Population-level view of the uploaded screening results.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 px-4 py-3 text-right">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                Avg Confidence
              </p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{averageConfidence}%</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                  CKD Cases
                </span>
                <span className="text-sm font-semibold text-rose-600 dark:text-rose-300">
                  {totalPatients > 0 ? Math.round((ckdCount / totalPatients) * 100) : 0}%
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-linear-to-r from-rose-500 to-red-500"
                  style={{ width: `${totalPatients > 0 ? (ckdCount / totalPatients) * 100 : 0}%` }}
                />
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                {ckdCount} predicted CKD and {nonCkdCount} predicted not CKD.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                  High Risk Load
                </span>
                <span className="text-sm font-semibold text-amber-600 dark:text-amber-300">
                  {totalPatients > 0 ? Math.round((riskDistribution[0].count / totalPatients) * 100) : 0}%
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-linear-to-r from-amber-400 to-orange-500"
                  style={{ width: `${totalPatients > 0 ? (riskDistribution[0].count / totalPatients) * 100 : 0}%` }}
                />
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                {riskDistribution[0].count} patients landed in the high-risk screening band.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/70 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">Risk Distribution</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            Share of low, moderate, and high-risk patients.
          </p>

          <div className="flex flex-col items-center gap-5">
            <div className="relative shrink-0">
              <svg viewBox="0 0 120 120" className="w-44 h-44 -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="42"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="16"
                  className="text-slate-100 dark:text-slate-800"
                />
                {donutSegments.map(
                  (segment) =>
                    segment.path && (
                      <path
                        key={segment.riskLevel}
                        d={segment.path}
                        fill="none"
                        stroke={strokeColors[segment.riskLevel]}
                        strokeWidth="16"
                        strokeLinecap="round"
                      />
                    ),
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-slate-800 dark:text-slate-100">{totalPatients}</span>
                <span className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                  Patients
                </span>
              </div>
            </div>

            <div className="w-full space-y-4">
              {riskDistribution.map(({ riskLevel, count }) => {
                const width = totalPatients > 0 ? (count / totalPatients) * 100 : 0;
                return (
                  <div key={riskLevel}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-3 h-3 rounded-full ${riskColors[riskLevel]}`} />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                          {riskLevel} Risk
                        </span>
                      </div>
                      <span className="text-sm text-slate-500 dark:text-slate-400">
                        {count} ({Math.round(width)}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${riskColors[riskLevel]}`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/70 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">Confidence Spread</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            How strongly the model is leaning across the cohort.
          </p>

          <div className="flex items-end gap-3 h-48">
            {confidenceBuckets.map((bucket) => (
              <div key={bucket.label} className="flex-1 flex flex-col items-center gap-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">{bucket.count}</div>
                <div className="w-full rounded-t-2xl bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="w-full rounded-t-2xl bg-linear-to-t from-teal-500 via-cyan-500 to-blue-500"
                    style={{ height: `${Math.max((bucket.count / maxBucketCount) * 140, bucket.count > 0 ? 18 : 4)}px` }}
                  />
                </div>
                <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500">{bucket.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900/70 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-5">
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Patient Explorer</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Search a patient to see individual charts and the features that most likely shaped the screening result.
            </p>
          </div>
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search patient name..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900/70 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:focus:ring-teal-400/30 focus:border-teal-400 dark:focus:border-teal-500 transition-all"
            />
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="space-y-3">
            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 max-h-[28rem] overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Matching Patients</h4>
                <span className="text-xs text-slate-400 dark:text-slate-500">{filteredPatients.length}</span>
              </div>

              <div className="space-y-2">
                {filteredPatients.length > 0 ? (
                  filteredPatients.map((patient) => (
                    <button
                      key={patient.id}
                      type="button"
                      onClick={() => setSelectedPatientId(patient.id)}
                      className={`w-full text-left rounded-xl border px-3 py-3 transition-all ${
                        patient.id === selectedPatient?.id
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/30 shadow-sm'
                          : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-200 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{patient.name}</p>
                        <span className={`text-xs font-semibold ${riskTextColors[patient.riskLevel]}`}>
                          {patient.riskLevel}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                        <span>{patient.prediction}</span>
                        <span>{patient.confidence}%</span>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 px-3 py-8 text-center text-sm text-slate-400 dark:text-slate-500">
                    No patients match this search.
                  </div>
                )}
              </div>
            </div>
          </aside>

          <div className="space-y-6">
            {selectedPatient ? (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-2">
                      Selected Patient
                    </p>
                    <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{selectedPatient.name}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Prediction: {selectedPatient.prediction}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-2">
                      Risk and Confidence
                    </p>
                    <p className={`text-xl font-bold ${riskTextColors[selectedPatient.riskLevel]}`}>
                      {selectedPatient.riskLevel} Risk
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      {selectedPatient.confidence}% confidence
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-2">
                      Cohort Position
                    </p>
                    <p className="text-xl font-bold text-slate-800 dark:text-slate-100">
                      #{patientRank} of {totalPatients}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Higher confidence than about {percentile}% of this upload
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
                  <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Diagnosis Confidence
                      </h4>
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {selectedPatient.confidence}%
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${getRiskBarClass(selectedPatient.riskLevel)}`}
                        style={{ width: `${selectedPatient.confidence}%` }}
                      />
                    </div>
                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                      This bar shows how strongly the current model output leans toward the selected result.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4">
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">
                      {selectedPatient.prediction === 'CKD' ? 'Strongest Drivers Toward CKD' : 'Strongest Drivers Toward Not CKD'}
                    </h4>
                    <div className="space-y-3">
                      {hasContributionData && supportingDrivers.length > 0 ? (
                        supportingDrivers.map((insight) => (
                          <div key={`${selectedPatient.id}-${insight.key}-${insight.value}`}>
                            <div className="flex items-center justify-between gap-3 mb-1">
                              <div>
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                  {insight.label}
                                </p>
                                <p className="text-xs text-slate-400 dark:text-slate-500">{insight.reason}</p>
                              </div>
                              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                {insight.value}
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${selectedPatient.prediction === 'CKD' ? 'bg-linear-to-r from-rose-500 to-amber-500' : 'bg-linear-to-r from-emerald-500 to-teal-500'}`}
                                style={{ width: `${(insight.impact / maxInsightImpact) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))
                      ) : hasContributionData ? (
                        <p className="text-sm text-slate-400 dark:text-slate-500">
                          This patient has contribution data, but none of the top features had a meaningful directional effect.
                        </p>
                      ) : (
                        <div className="rounded-xl border border-amber-200/60 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-900/20 px-3 py-3 text-sm text-amber-800 dark:text-amber-200">
                          Contribution data was not returned by the API for this patient. Restart the Python backend so the UI can receive real model driver values.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
                  <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4">
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">
                      {selectedPatient.prediction === 'CKD' ? 'Signals That Pulled Away From CKD' : 'Signals That Pulled Against Not CKD'}
                    </h4>
                    <div className="space-y-3">
                      {hasContributionData && opposingSignals.length > 0 ? (
                        opposingSignals.map((insight) => (
                          <div key={`${selectedPatient.id}-protective-${insight.key}-${insight.value}`}>
                            <div className="flex items-center justify-between gap-3 mb-1">
                              <div>
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                  {insight.label}
                                </p>
                                <p className="text-xs text-slate-400 dark:text-slate-500">{insight.reason}</p>
                              </div>
                              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                {insight.value}
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${selectedPatient.prediction === 'CKD' ? 'bg-linear-to-r from-emerald-500 to-teal-500' : 'bg-linear-to-r from-rose-500 to-orange-500'}`}
                                style={{ width: `${(insight.impact / maxInsightImpact) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))
                      ) : hasContributionData ? (
                        <p className="text-sm text-slate-400 dark:text-slate-500">
                          The model did not expose many strong counter-signals for this prediction.
                        </p>
                      ) : (
                        <div className="rounded-xl border border-amber-200/60 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-900/20 px-3 py-3 text-sm text-amber-800 dark:text-amber-200">
                          Counter-signal bars need the backend contribution payload, which is currently missing from this result set.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4">
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">
                      Key Driver Values vs Cohort Average
                    </h4>
                    <div className="space-y-4">
                      {hasContributionData && comparisonMetrics.length > 0 ? (
                        comparisonMetrics.map((metric) => {
                          const width = (Math.abs(metric.difference) / maxComparisonDelta) * 100;
                          const isAbove = metric.difference >= 0;
                          return (
                            <div key={`${selectedPatient.id}-${metric.label}`}>
                              <div className="flex items-center justify-between gap-3 mb-1">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                  {metric.label}
                                </p>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  {formatNumber(metric.patientValue)} vs avg {formatNumber(metric.averageValue)}
                                </span>
                              </div>
                              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${isAbove ? 'bg-cyan-500' : 'bg-violet-500'}`}
                                  style={{ width: `${Math.max(width, 8)}%` }}
                                />
                              </div>
                              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                                {isAbove ? 'Above' : 'Below'} cohort average by {formatNumber(Math.abs(metric.difference))}
                              </p>
                            </div>
                          );
                        })
                      ) : hasContributionData ? (
                        <p className="text-sm text-slate-400 dark:text-slate-500">
                          The top driver features for this patient are not numeric, so there is no cohort-average comparison chart to draw.
                        </p>
                      ) : (
                        <div className="rounded-xl border border-amber-200/60 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-900/20 px-3 py-3 text-sm text-amber-800 dark:text-amber-200">
                          Cohort comparison needs the model contribution features from the backend response.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-2">
                    Interpretation Note
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    These bars now come from the saved XGBoost model&apos;s per-patient contribution values.
                    Positive or negative direction is interpreted relative to the final class shown for this patient.
                  </p>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                Search for a patient to load individual charts.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
