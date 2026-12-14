import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  ReferenceLine,
  Cell
} from 'recharts';
import {
  Cpu,
  BarChart2,
  Database,
  Layers,
  Award,
  CheckCircle2,
  Info,
  Activity,
  ArrowUpRight
} from 'lucide-react';
import { researchAPI } from '../services/api';

export const ResearchPage = () => {
  const [metricsData, setMetricsData] = useState(null);
  const [featureData, setFeatureData] = useState(null);
  const [datasetInfo, setDatasetInfo] = useState(null);
  const [selectedModel, setSelectedModel] = useState('Random Forest');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchResearchData = async () => {
      try {
        const [perf, feat, ds] = await Promise.all([
          researchAPI.getModelPerformance(),
          researchAPI.getFeatureImportance(),
          researchAPI.getDatasetInfo()
        ]);
        setMetricsData(perf);
        setFeatureData(feat);
        setDatasetInfo(ds);
        if (perf?.champion_model_name) {
          setSelectedModel(perf.champion_model_name);
        }
      } catch (err) {
        console.error('Failed to load research data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchResearchData();
  }, []);

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-500">Loading empirical evaluation metrics...</p>
      </div>
    );
  }

  const models = metricsData?.models || {};
  const currentModelInfo = models[selectedModel] || null;

  // Format model comparison data for Recharts BarChart
  const comparisonData = Object.keys(models).map((name) => {
    const m = models[name];
    return {
      name,
      accuracy: m.test_metrics.accuracy * 100,
      f1_score: m.test_metrics.f1_score * 100,
      roc_auc: m.test_metrics.roc_auc * 100,
      isChampion: name === metricsData?.champion_model_name
    };
  });

  const cm = currentModelInfo?.confusion_matrix || [[0, 0], [0, 0]];
  const tn = cm[0][0];
  const fp = cm[0][1];
  const fn = cm[1][0];
  const tp = cm[1][1];

  const sensitivity = tp + fn > 0 ? ((tp / (tp + fn)) * 100).toFixed(1) : 0;
  const specificity = tn + fp > 0 ? ((tn / (tn + fp)) * 100).toFixed(1) : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-semibold mb-2 border border-teal-200">
          <Award className="w-3.5 h-3.5 text-teal-600" />
          <span>Empirical Evaluation & Provenance</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Research & Model Benchmarks
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Comparative analysis of ML algorithms trained with 5-fold cross-validation and tested on the 184-patient held-out split.
        </p>
      </div>

      {/* Dataset & Split Summary Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Dataset Source</p>
          <p className="text-sm font-bold text-slate-900 mt-1 truncate">UCI Heart Federation</p>
          <p className="text-[10px] text-slate-400 mt-0.5">5 Combined Clinical Cohorts</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Total Cohort Records</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{metricsData?.total_records || 918}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">11 clinical features</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Training Split</p>
          <p className="text-2xl font-black text-brand-600 mt-1">{metricsData?.train_records || 734}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">80% Stratified Split</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Test Split (Held-Out)</p>
          <p className="text-2xl font-black text-teal-600 mt-1">{metricsData?.test_records || 184}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">20% Blind Evaluation</p>
        </div>
      </div>

      {/* Comparative Model Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Algorithm Comparison & Selection</h2>
            <p className="text-xs text-slate-500">Evaluation on identical held-out test split (184 samples)</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-50 text-brand-800 border border-brand-200 self-start sm:self-auto">
            Champion: {metricsData?.champion_model_name}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Algorithm</th>
                <th className="py-3 px-4">Test Accuracy</th>
                <th className="py-3 px-4">Precision</th>
                <th className="py-3 px-4">Recall</th>
                <th className="py-3 px-4">F1-Score</th>
                <th className="py-3 px-4">ROC-AUC</th>
                <th className="py-3 px-4">CV Mean Accuracy</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.keys(models).map((name) => {
                const m = models[name];
                const isChamp = name === metricsData?.champion_model_name;
                const isSelected = name === selectedModel;
                return (
                  <tr
                    key={name}
                    onClick={() => setSelectedModel(name)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-brand-50/60 font-semibold' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3.5 px-4 flex items-center gap-2">
                      <span className="font-bold text-slate-800">{name}</span>
                      {isChamp && (
                        <span className="text-[9px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-bold uppercase">
                          Champion
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {(m.test_metrics.accuracy * 100).toFixed(2)}%
                    </td>
                    <td className="py-3.5 px-4 font-mono">{(m.test_metrics.precision * 100).toFixed(2)}%</td>
                    <td className="py-3.5 px-4 font-mono">{(m.test_metrics.recall * 100).toFixed(2)}%</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-brand-700">
                      {(m.test_metrics.f1_score * 100).toFixed(2)}%
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-teal-700">
                      {m.test_metrics.roc_auc.toFixed(4)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {(m.cv_metrics.accuracy_mean * 100).toFixed(2)}%
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isChamp ? (
                        <span className="text-xs font-bold text-purple-700">Active Engine</span>
                      ) : (
                        <span className="text-xs text-slate-400">Benchmarked</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Model Deep Dive: Confusion Matrix & ROC Curve */}
      {currentModelInfo && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Confusion Matrix Heatmap */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Confusion Matrix: {selectedModel}</h3>
                <p className="text-xs text-slate-500">Evaluated on N = 184 test patients</p>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-bold text-slate-700 block">Sensitivity: {sensitivity}%</span>
                <span className="text-[11px] font-bold text-slate-500 block">Specificity: {specificity}%</span>
              </div>
            </div>

            {/* Matrix Visual */}
            <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto pt-2">
              {/* True Negative */}
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-center">
                <span className="text-[10px] uppercase font-bold text-teal-700">True Negatives (TN)</span>
                <p className="text-2xl font-black text-teal-900 mt-1">{tn}</p>
                <span className="text-[10px] text-teal-600">Correctly Normal</span>
              </div>

              {/* False Positive */}
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-center">
                <span className="text-[10px] uppercase font-bold text-rose-700">False Positives (FP)</span>
                <p className="text-2xl font-black text-rose-900 mt-1">{fp}</p>
                <span className="text-[10px] text-rose-600">Type I Error</span>
              </div>

              {/* False Negative */}
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-center">
                <span className="text-[10px] uppercase font-bold text-rose-700">False Negatives (FN)</span>
                <p className="text-2xl font-black text-rose-900 mt-1">{fn}</p>
                <span className="text-[10px] text-rose-600">Type II Error</span>
              </div>

              {/* True Positive */}
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-center">
                <span className="text-[10px] uppercase font-bold text-teal-700">True Positives (TP)</span>
                <p className="text-2xl font-black text-teal-900 mt-1">{tp}</p>
                <span className="text-[10px] text-teal-600">Correctly Detected</span>
              </div>
            </div>
          </div>

          {/* Receiver Operating Characteristic (ROC) Curve */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">ROC Curve: {selectedModel}</h3>
                <p className="text-xs text-slate-500">
                  Area Under Curve (AUC) = {currentModelInfo.test_metrics.roc_auc.toFixed(4)}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-teal-700 px-2 py-0.5 rounded bg-teal-50 border border-teal-200">
                AUC: {currentModelInfo.test_metrics.roc_auc.toFixed(4)}
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={currentModelInfo.roc_curve}
                  margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
                >
                  <XAxis
                    type="number"
                    dataKey="fpr"
                    domain={[0, 1]}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    label={{ value: 'False Positive Rate (1 - Specificity)', position: 'insideBottom', offset: -10, fontSize: 10, fill: '#475569' }}
                  />
                  <YAxis
                    type="number"
                    dataKey="tpr"
                    domain={[0, 1]}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    label={{ value: 'True Positive Rate (Sensitivity)', angle: -90, position: 'insideLeft', fontSize: 10, fill: '#475569' }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-2.5 rounded-xl shadow text-xs">
                            <p className="text-slate-300">FPR: {d.fpr}</p>
                            <p className="text-teal-300 font-bold">TPR: {d.tpr}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine stroke="#cbd5e1" strokeDasharray="3 3" />
                  <Line
                    type="monotone"
                    dataKey="tpr"
                    stroke="#0284c7"
                    strokeWidth={2.5}
                    dot={{ r: 2, fill: '#0284c7' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Global SHAP Feature Importance Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Global Feature Importance (SHAP Analysis)</h2>
          <p className="text-xs text-slate-500">
            Average absolute Shapley attribution across all test cohort samples computed via TreeExplainer
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Bar Chart */}
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={featureData?.aggregated || []}
                margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
              >
                <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="feature"
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                  width={90}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs">
                          <p className="font-bold">{d.feature}</p>
                          <p className="text-teal-300 font-mono">Mean |SHAP|: {d.mean_abs_shap}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="mean_abs_shap" fill="#0d9488" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Feature Ranking Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Rank</th>
                  <th className="py-2.5 px-3">Feature Key</th>
                  <th className="py-2.5 px-3">Mean |SHAP|</th>
                  <th className="py-2.5 px-3">Clinical Interpretation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(featureData?.aggregated || []).map((f, idx) => (
                  <tr key={f.feature} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-bold text-slate-400">#{idx + 1}</td>
                    <td className="py-2 px-3 font-semibold text-slate-800">{f.feature}</td>
                    <td className="py-2 px-3 font-mono font-bold text-teal-700">{f.mean_abs_shap}</td>
                    <td className="py-2 px-3 text-slate-500 text-[11px]">
                      {f.feature === 'ST_Slope' && 'Peak exercise ECG ST slope'}
                      {f.feature === 'ChestPainType' && 'Subjective angina classification'}
                      {f.feature === 'ExerciseAngina' && 'Ischemic pain triggered during stress'}
                      {f.feature === 'Oldpeak' && 'ST depression relative to baseline'}
                      {f.feature === 'Sex' && 'Biological sex baseline difference'}
                      {f.feature === 'Age' && 'Chronological patient age'}
                      {f.feature === 'MaxHR' && 'Peak chronotropic response'}
                      {f.feature === 'RestingBP' && 'Resting systemic blood pressure'}
                      {f.feature === 'Cholesterol' && 'Serum lipid panel'}
                      {f.feature === 'FastingBS' && 'Glycemic marker (>120 mg/dL)'}
                      {f.feature === 'RestingECG' && 'Baseline electrical conduction'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
