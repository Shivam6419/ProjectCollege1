import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  Activity,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Info
} from 'lucide-react';
import { predictionAPI } from '../services/api';

const INITIAL_STATE = {
  Age: 54,
  Sex: 'M',
  ChestPainType: 'ASY',
  RestingBP: 130,
  Cholesterol: 240,
  FastingBS: 0,
  RestingECG: 'Normal',
  MaxHR: 145,
  ExerciseAngina: 'N',
  Oldpeak: 1.2,
  ST_Slope: 'Flat'
};

const BENCHMARK_CASES = {
  highRisk: {
    Age: 58,
    Sex: 'M',
    ChestPainType: 'ASY',
    RestingBP: 150,
    Cholesterol: 270,
    FastingBS: 1,
    RestingECG: 'LVH',
    MaxHR: 110,
    ExerciseAngina: 'Y',
    Oldpeak: 2.5,
    ST_Slope: 'Flat'
  },
  lowRisk: {
    Age: 42,
    Sex: 'F',
    ChestPainType: 'ATA',
    RestingBP: 118,
    Cholesterol: 195,
    FastingBS: 0,
    RestingECG: 'Normal',
    MaxHR: 172,
    ExerciseAngina: 'N',
    Oldpeak: 0.0,
    ST_Slope: 'Up'
  }
};

export const PredictionFormPage = () => {
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const navigate = useNavigate();

  const validate = () => {
    const errs = {};
    if (!formData.Age || formData.Age < 20 || formData.Age > 100) {
      errs.Age = 'Age must be between 20 and 100 years.';
    }
    if (!formData.RestingBP || formData.RestingBP < 70 || formData.RestingBP > 240) {
      errs.RestingBP = 'Resting BP must be between 70 and 240 mm Hg.';
    }
    if (!formData.Cholesterol || formData.Cholesterol < 80 || formData.Cholesterol > 650) {
      errs.Cholesterol = 'Cholesterol must be between 80 and 650 mg/dL.';
    }
    if (!formData.MaxHR || formData.MaxHR < 60 || formData.MaxHR > 220) {
      errs.MaxHR = 'Max Heart Rate must be between 60 and 220 bpm.';
    }
    if (formData.Oldpeak === undefined || formData.Oldpeak < -3.0 || formData.Oldpeak > 7.0) {
      errs.Oldpeak = 'ST depression must be between -3.0 and 7.0 mm.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value
    }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleFillCase = (type) => {
    setFormData(BENCHMARK_CASES[type]);
    setErrors({});
    setApiError('');
  };

  const handleReset = () => {
    setFormData(INITIAL_STATE);
    setErrors({});
    setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const payload = {
        Age: parseInt(formData.Age, 10),
        Sex: formData.Sex,
        ChestPainType: formData.ChestPainType,
        RestingBP: parseInt(formData.RestingBP, 10),
        Cholesterol: parseInt(formData.Cholesterol, 10),
        FastingBS: parseInt(formData.FastingBS, 10),
        RestingECG: formData.RestingECG,
        MaxHR: parseInt(formData.MaxHR, 10),
        ExerciseAngina: formData.ExerciseAngina,
        Oldpeak: parseFloat(formData.Oldpeak),
        ST_Slope: formData.ST_Slope
      };

      const result = await predictionAPI.predict(payload);
      // Navigate to result view
      navigate(`/result/${result.id}`, { state: { prediction: result } });
    } catch (err) {
      setApiError(err.response?.data?.detail || 'Inference service error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <HeartPulse className="w-6 h-6 text-brand-600" />
            <span>Cardiovascular Risk Assessment</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Input the 11 verified clinical parameters to compute risk probability and local SHAP attributions.
          </p>
        </div>

        {/* Quick Pre-fill Case Buttons */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline">Pre-fill:</span>
          <button
            type="button"
            onClick={() => handleFillCase('lowRisk')}
            className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold transition"
          >
            Low-Risk Sample
          </button>
          <button
            type="button"
            onClick={() => handleFillCase('highRisk')}
            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-semibold transition"
          >
            High-Risk Sample
          </button>
        </div>
      </div>

      {apiError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-8">
        {/* Section 1: Demographics & Vitals */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider text-brand-700 flex items-center gap-2">
            <span>1. Demographics & Baseline Vitals</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Age */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Age (years)
              </label>
              <input
                type="number"
                min="20"
                max="100"
                value={formData.Age}
                onChange={(e) => handleChange('Age', e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border ${errors.Age ? 'border-rose-500 bg-rose-50' : 'border-slate-300'} focus:outline-none focus:ring-2 focus:ring-brand-500`}
              />
              {errors.Age && <p className="text-[11px] text-rose-600 mt-1">{errors.Age}</p>}
            </div>

            {/* Sex */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Biological Sex
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleChange('Sex', 'M')}
                  className={`py-2 text-xs font-semibold rounded-xl border transition ${
                    formData.Sex === 'M'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Male (M)
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('Sex', 'F')}
                  className={`py-2 text-xs font-semibold rounded-xl border transition ${
                    formData.Sex === 'F'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Female (F)
                </button>
              </div>
            </div>

            {/* Resting BP */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Resting Blood Pressure (mm Hg)
              </label>
              <input
                type="number"
                min="70"
                max="240"
                value={formData.RestingBP}
                onChange={(e) => handleChange('RestingBP', e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border ${errors.RestingBP ? 'border-rose-500 bg-rose-50' : 'border-slate-300'} focus:outline-none focus:ring-2 focus:ring-brand-500`}
              />
              {errors.RestingBP && <p className="text-[11px] text-rose-600 mt-1">{errors.RestingBP}</p>}
            </div>

            {/* Serum Cholesterol */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Serum Cholesterol (mg/dL)
              </label>
              <input
                type="number"
                min="80"
                max="650"
                value={formData.Cholesterol}
                onChange={(e) => handleChange('Cholesterol', e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border ${errors.Cholesterol ? 'border-rose-500 bg-rose-50' : 'border-slate-300'} focus:outline-none focus:ring-2 focus:ring-brand-500`}
              />
              {errors.Cholesterol && <p className="text-[11px] text-rose-600 mt-1">{errors.Cholesterol}</p>}
            </div>

            {/* Fasting Blood Sugar */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Fasting Blood Sugar &gt; 120 mg/dL
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleChange('FastingBS', 0)}
                  className={`py-2 text-xs font-semibold rounded-xl border transition ${
                    formData.FastingBS === 0
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Normal (≤120)
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('FastingBS', 1)}
                  className={`py-2 text-xs font-semibold rounded-xl border transition ${
                    formData.FastingBS === 1
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Elevated (&gt;120)
                </button>
              </div>
            </div>

            {/* Resting ECG */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Resting Electrocardiogram (ECG)
              </label>
              <select
                value={formData.RestingECG}
                onChange={(e) => handleChange('RestingECG', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="Normal">Normal</option>
                <option value="ST">ST: ST-T Wave Abnormality</option>
                <option value="LVH">LVH: Left Ventricular Hypertrophy</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Clinical Symptoms & Exercise Stress Test */}
        <div className="space-y-4 pt-6 border-t border-slate-100">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider text-teal-700 flex items-center gap-2">
            <span>2. Symptoms & Exercise Stress Diagnostics</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Chest Pain Type */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Chest Pain Presentation
              </label>
              <select
                value={formData.ChestPainType}
                onChange={(e) => handleChange('ChestPainType', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="ASY">ASY: Asymptomatic</option>
                <option value="NAP">NAP: Non-Anginal Pain</option>
                <option value="ATA">ATA: Atypical Angina</option>
                <option value="TA">TA: Typical Angina</option>
              </select>
            </div>

            {/* Max Heart Rate */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Max Heart Rate Achieved (bpm)
              </label>
              <input
                type="number"
                min="60"
                max="220"
                value={formData.MaxHR}
                onChange={(e) => handleChange('MaxHR', e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border ${errors.MaxHR ? 'border-rose-500 bg-rose-50' : 'border-slate-300'} focus:outline-none focus:ring-2 focus:ring-brand-500`}
              />
              {errors.MaxHR && <p className="text-[11px] text-rose-600 mt-1">{errors.MaxHR}</p>}
            </div>

            {/* Exercise Angina */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Exercise-Induced Angina
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleChange('ExerciseAngina', 'N')}
                  className={`py-2 text-xs font-semibold rounded-xl border transition ${
                    formData.ExerciseAngina === 'N'
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  No (N)
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('ExerciseAngina', 'Y')}
                  className={`py-2 text-xs font-semibold rounded-xl border transition ${
                    formData.ExerciseAngina === 'Y'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Yes (Y)
                </button>
              </div>
            </div>

            {/* ST Depression (Oldpeak) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ST Depression: Oldpeak (mm)
              </label>
              <input
                type="number"
                step="0.1"
                min="-3.0"
                max="7.0"
                value={formData.Oldpeak}
                onChange={(e) => handleChange('Oldpeak', e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border ${errors.Oldpeak ? 'border-rose-500 bg-rose-50' : 'border-slate-300'} focus:outline-none focus:ring-2 focus:ring-brand-500`}
              />
              {errors.Oldpeak && <p className="text-[11px] text-rose-600 mt-1">{errors.Oldpeak}</p>}
              <p className="text-[10px] text-slate-400 mt-1">Exercise induced ST relative to rest</p>
            </div>

            {/* ST Slope */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Peak Exercise ST Slope
              </label>
              <select
                value={formData.ST_Slope}
                onChange={(e) => handleChange('ST_Slope', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="Up">Up: Upsloping (typically normal)</option>
                <option value="Flat">Flat: Flat (ischemic risk factor)</option>
                <option value="Down">Down: Downsloping (ischemic risk factor)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleReset}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Form</span>
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20 transition disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Running ML Ensemble & SHAP Explainer...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Prediction & SHAP Explanation</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
