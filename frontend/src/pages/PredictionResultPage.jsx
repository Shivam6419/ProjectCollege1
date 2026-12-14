import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  HeartPulse,
  Activity,
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Printer,
  Sparkles,
  Info,
  Calendar,
  Layers
} from 'lucide-react';
import { SHAPWaterfallChart } from '../components/SHAPWaterfallChart';
import { predictionAPI } from '../services/api';

export const PredictionResultPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const [prediction, setPrediction] = useState(location.state?.prediction || null);
  const [isLoading, setIsLoading] = useState(!prediction);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!prediction && id) {
      const fetchRecord = async () => {
        try {
          const data = await predictionAPI.getPredictionById(id);
          setPrediction(data);
        } catch (err) {
          setError('Failed to load prediction record.');
        } finally {
          setIsLoading(false);
        }
      };
      fetchRecord();
    }
  }, [id, prediction]);

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-500">Retrieving SHAP explanation vectors...</p>
      </div>
    );
  }

  if (error || !prediction) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Record Not Available</h2>
        <p className="text-xs text-slate-500">{error || 'Could not find the requested prediction.'}</p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    );
  }

  const isHighRisk = prediction.risk_category === 'High Risk';
  const isModerateRisk = prediction.risk_category === 'Moderate Risk';

  const riskBadgeColor = isHighRisk
    ? 'bg-rose-50 border-rose-200 text-rose-800'
    : isModerateRisk
    ? 'bg-amber-50 border-amber-200 text-amber-800'
    : 'bg-teal-50 border-teal-200 text-teal-800';

  const riskGlow = isHighRisk
    ? 'border-rose-300 shadow-lg shadow-rose-500/10'
    : isModerateRisk
    ? 'border-amber-300 shadow-lg shadow-amber-500/10'
    : 'border-teal-300 shadow-lg shadow-teal-500/10';

  return (
    <div className="max-w-5xl mx-auto space-y-8 print:p-0">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            to="/history"
            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span>Cardiovascular Risk Prediction & Explanation</span>
            </h1>
            <p className="text-xs text-slate-500">
              Audit ID: <span className="font-mono text-slate-700">{prediction.id}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
          <Link
            to="/predict"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition shadow-xs"
          >
            <HeartPulse className="w-3.5 h-3.5" />
            <span>New Assessment</span>
          </Link>
        </div>
      </div>

      {/* Primary Risk Indicator Card */}
      <div className={`p-6 sm:p-8 rounded-2xl bg-white border ${riskGlow} flex flex-col md:flex-row items-start md:items-center justify-between gap-6`}>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${riskBadgeColor}`}>
              {prediction.risk_category}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">Model: {prediction.model_version}</span>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Model-Estimated Probability</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl sm:text-5xl font-black text-slate-900">
                {(prediction.model_probability * 100).toFixed(1)}%
              </span>
              <span className="text-sm font-semibold text-slate-500">
                ({prediction.predicted_class === 1 ? 'Positive Detection' : 'Normal / Low Likelihood'})
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
            {prediction.predicted_class === 1
              ? 'The machine learning ensemble identified diagnostic markers consistent with elevated ischemic risk patterns in the training cohort.'
              : 'The machine learning ensemble found vital signs and stress test parameters largely consistent with normal cardiovascular physiology.'}
          </p>
        </div>

        {/* Circular Metric Gauge Visual */}
        <div className="w-32 h-32 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col items-center justify-center p-3 shrink-0 text-center">
          <Activity className={`w-8 h-8 mb-1 ${isHighRisk ? 'text-rose-600' : isModerateRisk ? 'text-amber-500' : 'text-teal-600'}`} />
          <span className="text-[11px] font-bold text-slate-400 uppercase">Class Label</span>
          <span className="text-base font-extrabold text-slate-900">
            {prediction.predicted_class === 1 ? 'Class 1' : 'Class 0'}
          </span>
        </div>
      </div>

      {/* SHAP Natural Language Explanation Card */}
      <div className="p-6 rounded-2xl bg-brand-50/60 border border-brand-200/80 space-y-3">
        <div className="flex items-center gap-2 text-brand-900 font-bold text-xs uppercase tracking-wider">
          <Sparkles className="w-4 h-4 text-brand-600" />
          <span>Explainable AI Clinical Synthesis</span>
        </div>
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-normal">
          {prediction.natural_language_explanation}
        </p>
      </div>

      {/* Interactive SHAP Waterfall Component */}
      <SHAPWaterfallChart
        baseValue={prediction.base_value}
        finalProbability={prediction.model_probability}
        aggregatedContributions={prediction.aggregated_contributions}
        detailedContributions={prediction.feature_contributions}
      />

      {/* Patient Input Parameters Review Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-teal-600" />
          <span>Input Clinical Parameters</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-xs">
          {Object.entries(prediction.input_features).map(([key, val]) => (
            <div key={key} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 font-medium block text-[11px]">{key}</span>
              <span className="font-mono font-bold text-slate-800 text-sm">{String(val)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Medical Disclaimer */}
      <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-amber-950">Academic Disclaimer</p>
          <p className="leading-relaxed">
            {prediction.disclaimer || 'Educational research prototype. SHAP attributions reflect statistical model dynamics and do not indicate medical causality or clinical diagnosis.'}
          </p>
        </div>
      </div>
    </div>
  );
};
