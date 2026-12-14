import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine
} from 'recharts';
import { ArrowUpRight, ArrowDownRight, Info, Layers } from 'lucide-react';

export const SHAPWaterfallChart = ({
  baseValue,
  finalProbability,
  aggregatedContributions = [],
  detailedContributions = []
}) => {
  const [viewMode, setViewMode] = useState('aggregated'); // 'aggregated' | 'detailed'

  const activeData = viewMode === 'aggregated' ? aggregatedContributions : detailedContributions;

  // Format data for bar chart
  const chartData = activeData.map((item) => {
    const isPositive = item.shap_value > 0;
    return {
      feature: item.feature,
      contribution: item.shap_value,
      inputValue: item.input_value !== undefined ? String(item.input_value) : '',
      isPositive,
      absVal: Math.abs(item.shap_value)
    };
  });

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
      {/* Header and Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span>Explainable AI: SHAP Feature Attributions</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
              TreeExplainer
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Visualizing how each individual patient parameter shifted the model's risk score from baseline.
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto text-xs font-semibold">
          <button
            onClick={() => setViewMode('aggregated')}
            className={`px-3 py-1.5 rounded-lg transition ${
              viewMode === 'aggregated'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Clinical Features (11)
          </button>
          <button
            onClick={() => setViewMode('detailed')}
            className={`px-3 py-1.5 rounded-lg transition ${
              viewMode === 'detailed'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Detailed One-Hot
          </button>
        </div>
      </div>

      {/* Probability Calibration Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
        <div>
          <span className="text-slate-500 font-medium">Baseline Cohort Risk E[f(X)]:</span>
          <p className="text-base font-bold text-slate-800">{(baseValue * 100).toFixed(1)}%</p>
        </div>
        <div>
          <span className="text-slate-500 font-medium">Cumulative SHAP Shift (Σφ):</span>
          <p className={`text-base font-bold ${finalProbability >= baseValue ? 'text-rose-600' : 'text-teal-600'}`}>
            {finalProbability >= baseValue ? '+' : ''}
            {((finalProbability - baseValue) * 100).toFixed(1)}%
          </p>
        </div>
        <div>
          <span className="text-slate-500 font-medium">Final Patient Risk f(x):</span>
          <p className="text-base font-bold text-slate-900">{(finalProbability * 100).toFixed(1)}%</p>
        </div>
      </div>

      {/* Feature Contribution Horizontal Bar Chart */}
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={chartData}
            margin={{ top: 10, right: 30, left: 90, bottom: 10 }}
          >
            <XAxis
              type="number"
              domain={['auto', 'auto']}
              tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
              tick={{ fontSize: 11, fill: '#64748b' }}
            />
            <YAxis
              type="category"
              dataKey="feature"
              tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
              width={100}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const d = payload[0].payload;
                  return (
                    <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1">
                      <p className="font-bold text-slate-200">{d.feature}</p>
                      {d.inputValue && (
                        <p className="text-slate-400">Patient Value: <span className="text-white font-mono">{d.inputValue}</span></p>
                      )}
                      <p className={d.isPositive ? 'text-rose-400 font-semibold' : 'text-teal-300 font-semibold'}>
                        {d.isPositive ? '▲ Increases Risk: ' : '▼ Lowers Risk: '}
                        {d.contribution > 0 ? '+' : ''}{(d.contribution * 100).toFixed(2)}%
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <ReferenceLine x={0} stroke="#94a3b8" strokeDasharray="3 3" />
            <Bar dataKey="contribution" radius={[4, 4, 4, 4]}>
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.isPositive ? '#f43f5e' : '#0d9488'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Contribution Breakdown Badges */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        {/* Risk Enhancing Factors */}
        <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-3">
          <div className="flex items-center gap-2 text-rose-800 text-xs font-bold">
            <ArrowUpRight className="w-4 h-4 text-rose-600" />
            <span>Risk-Elevating Parameters (+SHAP)</span>
          </div>
          <div className="space-y-1.5">
            {chartData
              .filter((x) => x.isPositive)
              .slice(0, 4)
              .map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-white/80 px-2.5 py-1.5 rounded-lg border border-rose-100">
                  <span className="font-semibold text-slate-700">{item.feature}: <span className="font-mono text-slate-500 font-normal">{item.inputValue}</span></span>
                  <span className="font-mono font-bold text-rose-600">+{(item.contribution * 100).toFixed(1)}%</span>
                </div>
              ))}
          </div>
        </div>

        {/* Risk Mitigating Factors */}
        <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200 space-y-3">
          <div className="flex items-center gap-2 text-teal-800 text-xs font-bold">
            <ArrowDownRight className="w-4 h-4 text-teal-600" />
            <span>Protective / Mitigating Factors (-SHAP)</span>
          </div>
          <div className="space-y-1.5">
            {chartData
              .filter((x) => !x.isPositive)
              .slice(0, 4)
              .map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-white/80 px-2.5 py-1.5 rounded-lg border border-teal-100">
                  <span className="font-semibold text-slate-700">{item.feature}: <span className="font-mono text-slate-500 font-normal">{item.inputValue}</span></span>
                  <span className="font-mono font-bold text-teal-700">{(item.contribution * 100).toFixed(1)}%</span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
