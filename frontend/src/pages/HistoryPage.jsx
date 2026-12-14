import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  Eye,
  Trash2,
  Search,
  Filter,
  Calendar,
  HeartPulse,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import { predictionAPI } from '../services/api';

export const HistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [filteredHistory, setFilteredHistory] = useState([]);
  const [filterRisk, setFilterRisk] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      const data = await predictionAPI.getHistory();
      setHistory(data || []);
      setFilteredHistory(data || []);
    } catch (err) {
      console.error('Error fetching history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    let res = [...history];

    if (filterRisk !== 'ALL') {
      res = res.filter((item) => item.risk_category === filterRisk);
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      res = res.filter((item) => {
        const age = String(item.input_features?.Age || '');
        const sex = String(item.input_features?.Sex || '').toLowerCase();
        const cpt = String(item.input_features?.ChestPainType || '').toLowerCase();
        return age.includes(term) || sex.includes(term) || cpt.includes(term);
      });
    }

    setFilteredHistory(res);
  }, [filterRisk, searchTerm, history]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this prediction record?')) return;
    try {
      await predictionAPI.deletePrediction(id);
      setHistory((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert('Failed to delete record.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <History className="w-6 h-6 text-brand-600" />
            <span>Prediction Audit History</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse and review your past cardiovascular risk assessments and SHAP explanations.
          </p>
        </div>

        <Link
          to="/predict"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm shadow-brand-500/25 transition self-start sm:self-auto"
        >
          <HeartPulse className="w-4 h-4" />
          <span>New Assessment</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by Age, Sex, or Chest Pain Type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Risk Filter */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold self-start sm:self-auto">
          {['ALL', 'Low Risk', 'Moderate Risk', 'High Risk'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterRisk(cat)}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterRisk === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat === 'ALL' ? 'All Records' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex justify-center">
            <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <History className="w-6 h-6" />
            </div>
            <p className="text-xs text-slate-500">No matching prediction records found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Patient Profile</th>
                  <th className="py-3 px-4">Predicted Risk</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Clinical Summary</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-medium text-slate-600 whitespace-nowrap">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800">
                      Age {item.input_features?.Age}, {item.input_features?.Sex}, BP {item.input_features?.RestingBP}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {(item.model_probability * 100).toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4">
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
                    <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                      {item.summary || 'SHAP feature attribution available.'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <Link
                        to={`/result/${item.id}`}
                        className="inline-flex p-1.5 rounded-lg text-brand-600 hover:bg-brand-50 transition"
                        title="View Full Explanation"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(item.id)}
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
    </div>
  );
};
