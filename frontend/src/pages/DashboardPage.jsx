import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  HeartPulse,
  History,
  TrendingUp,
  Cpu,
  ArrowRight,
  ShieldAlert,
  Calendar,
  AlertCircle,
  Eye,
  Trash2
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { predictionAPI, researchAPI } from '../services/api';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [featureImportance, setFeatureImportance] = useState([]);
  const [baseValue, setBaseValue] = useState(0.55);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [histData, featData] = await Promise.all([
          predictionAPI.getHistory(),
          researchAPI.getFeatureImportance()
        ]);
        setHistory(histData || []);
        if (featData?.aggregated) {
          setFeatureImportance(featData.aggregated.slice(0, 6));
          setBaseValue(featData.base_value || 0.5512);
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadDashboardData();
  }, []);

  const latestPrediction = history.length > 0 ? history[0] : null;

  const handleDelete = async (id, e) => {
    e.preventDefault();
    if (!window.confirm('Delete this prediction record?')) return;
    try {
      await predictionAPI.deletePrediction(id);
      setHistory((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert('Failed to delete prediction record.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-slate-900 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-500/20 text-brand-200 text-xs font-semibold border border-brand-400/30">
            <Activity className="w-3.5 h-3.5 text-brand-300 animate-pulse" />
            <span>Cardiovascular Decision Support Platform</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome, {user?.username}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
            Evaluate cardiovascular risk scenarios with real-time SHAP explainability and model-agnostic feature attributions.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/predict"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-md shadow-teal-500/20 transition"
          >
            <HeartPulse className="w-4 h-4" />
            <span>New Risk Assessment</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Assessments */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Your Assessments</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{history.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Stored in audit history</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <History className="w-6 h-6" />
          </div>
        </div>

        {/* Latest Prediction */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Latest Assessment</p>
            {latestPrediction ? (
              <>
                <p className={`text-2xl font-black mt-1 ${
                  latestPrediction.risk_category === 'High Risk' ? 'text-rose-600' :
                  latestPrediction.risk_category === 'Moderate Risk' ? 'text-amber-600' : 'text-teal-600'
                }`}>
                  {(latestPrediction.model_probability * 100).toFixed(0)}%
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                  {latestPrediction.risk_category}
                </p>
              </>
            ) : (
              <>
                <p className="text-2xl font-black text-slate-400 mt-1">None</p>
                <p className="text-[11px] text-slate-400 mt-0.5">No records yet</p>
              </>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <HeartPulse className="w-6 h-6" />
          </div>
        </div>

        {/* Active Champion Model */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Active Model</p>
            <p className="text-base font-black text-slate-900 mt-1">Random Forest</p>
            <p className="text-[11px] text-brand-600 font-semibold mt-0.5">Acc: 89.7% | AUC: 0.934</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Cpu className="w-6 h-6" />
          </div>
        </div>

        {/* Baseline Risk */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Cohort Baseline Risk</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{(baseValue * 100).toFixed(1)}%</p>
            <p className="text-[11px] text-slate-400 mt-0.5">E[f(X)] expected value</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Content Grid: Recent History & Global Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Recent Predictions Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Risk Assessments</h2>
              <p className="text-xs text-slate-500">Your latest prediction records with XAI outputs</p>
            </div>
            <Link
              to="/history"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="py-12 flex justify-center">
              <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <HeartPulse className="w-6 h-6" />
              </div>
              <p className="text-xs text-slate-500">No prediction records found yet.</p>
              <Link
                to="/predict"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold hover:bg-brand-700 transition"
              >
                Perform First Assessment
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase text-[10px]">
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Patient Profile</th>
                    <th className="pb-3">Risk Score</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.slice(0, 5).map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 font-medium text-slate-600">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-slate-800">
                        Age: {item.input_features?.Age}, {item.input_features?.Sex}, BP: {item.input_features?.RestingBP}
                      </td>
                      <td className="py-3 font-mono font-bold text-slate-900">
                        {(item.model_probability * 100).toFixed(1)}%
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.risk_category === 'High Risk'
                              ? 'bg-rose-100 text-rose-800'
                              : item.risk_category === 'Moderate Risk'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-teal-100 text-teal-800'
                          }`}
                        >
                          {item.risk_category}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-2">
                        <Link
                          to={`/result/${item.id}`}
                          className="inline-flex p-1.5 rounded-lg text-brand-600 hover:bg-brand-50 transition"
                          title="View SHAP Waterfall"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={(e) => handleDelete(item.id, e)}
                          className="inline-flex p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Global Feature Importance Preview */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Top Global Risk Factors</h2>
            <p className="text-xs text-slate-500">Mean absolute SHAP value across 184 test patients</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={featureImportance}
                margin={{ top: 5, right: 20, left: 60, bottom: 5 }}
              >
                <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="feature"
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                  width={70}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-xl shadow text-xs">
                          <p className="font-bold">{d.feature}</p>
                          <p className="text-brand-300">Mean |SHAP|: {d.mean_abs_shap}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="mean_abs_shap" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Benchmark: 918 UCI Cases</span>
            <Link
              to="/research"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700"
            >
              Full Model Benchmarks →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
