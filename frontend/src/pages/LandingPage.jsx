import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ShieldCheck,
  Cpu,
  Eye,
  CheckCircle2,
  BarChart3,
  ArrowRight,
  Sparkles,
  Heart,
  Stethoscope,
  Database,
  Lock,
  Layers,
  HelpCircle
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: Eye,
      title: 'Explainable AI with SHAP',
      desc: 'Solves the black-box dilemma by mathematically decomposing individual risk predictions using game-theoretic Shapley values.'
    },
    {
      icon: Cpu,
      title: 'High-Precision Ensemble',
      desc: 'Trained on the benchmark UCI Heart Disease dataset with Random Forest, XGBoost, and Logistic Regression yielding ~90% accuracy.'
    },
    {
      icon: BarChart3,
      title: 'Patient-Level Waterfall Plots',
      desc: 'Real-time visualizations highlighting which clinical features push risk scores upward or downward.'
    },
    {
      icon: Lock,
      title: 'Secure & Transparent',
      desc: 'Full role-based JWT authentication, audit history, and transparent evaluation metrics accessible on the research portal.'
    }
  ];

  const workflowSteps = [
    {
      step: '01',
      title: 'Clinical Data Entry',
      desc: 'Enter 11 cardiovascular parameters (e.g. resting BP, cholesterol, ST slope, exercise angina).'
    },
    {
      step: '02',
      title: 'Leakage-Free Inference',
      desc: 'Features pass through the verified scaler pipeline and champion Random Forest ensemble.'
    },
    {
      step: '03',
      title: 'SHAP Value Decomposition',
      desc: 'TreeExplainer computes exact additive feature contributions against baseline expected risk.'
    },
    {
      step: '04',
      title: 'Transparent Insights',
      desc: 'Receive calibrated risk probability alongside interactive waterfall charts and plain-language reasoning.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-50/50 via-white to-slate-50 pointer-events-none -z-10" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            {/* Academic Research Tag */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-100 text-brand-800 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-brand-600" />
              <span>B.Tech Final Year CSE Research Project</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Explainable AI for Early <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-teal-600">Heart Disease</span> Risk Prediction
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Bridging machine learning and clinical decision support through game-theoretic <strong>SHAP (SHapley Additive exPlanations)</strong>. Understand not only <em>what</em> the model predicts, but <em>why</em>.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              {isAuthenticated ? (
                <Link
                  to="/predict"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-md shadow-brand-500/25 transition"
                >
                  <Activity className="w-4 h-4" />
                  <span>Start Risk Assessment</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-md shadow-brand-500/25 transition"
                  >
                    <span>Create Research Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm border border-slate-300 shadow-sm transition"
                  >
                    <span>Sign In to Portal</span>
                  </Link>
                </>
              )}

              <Link
                to="/research"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition"
              >
                <BarChart3 className="w-4 h-4 text-teal-600" />
                <span>Explore Research Metrics</span>
              </Link>
            </div>

            {/* Quick Metrics Banner */}
            <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <p className="text-2xl font-extrabold text-brand-600">89.7%</p>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Test Accuracy</p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <p className="text-2xl font-extrabold text-teal-600">0.934</p>
                <p className="text-xs text-slate-500 font-medium mt-0.5">ROC-AUC Score</p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <p className="text-2xl font-extrabold text-purple-600">Exact SHAP</p>
                <p className="text-xs text-slate-500 font-medium mt-0.5">TreeExplainer</p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <p className="text-2xl font-extrabold text-slate-800">918</p>
                <p className="text-xs text-slate-500 font-medium mt-0.5">UCI Patient Records</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600 mb-2">Workflow Architecture</h2>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">How the Explainable AI System Works</p>
            <p className="text-sm text-slate-500 mt-2">From raw patient diagnostics to mathematically provable local explanations.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {workflowSteps.map((s, idx) => (
              <div key={idx} className="relative p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-brand-300 transition group">
                <span className="text-3xl font-black text-brand-200 group-hover:text-brand-400 transition">{s.step}</span>
                <h3 className="text-base font-bold text-slate-800 mt-2">{s.title}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why XAI & SHAP Matters */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold uppercase tracking-wider text-teal-600 mb-2">Explainable AI Core</h2>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">Why Explainability is Essential in Healthcare</p>
            <p className="text-sm text-slate-500 mt-2">Traditional machine learning models operate as black boxes, giving predictions without accountability.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* Black Box Card */}
            <div className="p-6 rounded-2xl bg-white border border-rose-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                <span>The Problem: Black-Box AI</span>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">✕</span>
                  <span>Provides only binary probability without clinical rationale.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">✕</span>
                  <span>Clinicians cannot verify whether spurious correlations triggered high risk.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">✕</span>
                  <span>Limits patient trust and regulatory compliance.</span>
                </li>
              </ul>
            </div>

            {/* Explainable AI Card */}
            <div className="p-6 rounded-2xl bg-white border border-teal-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-teal-700 font-bold text-sm">
                <span className="w-2 h-2 rounded-full bg-teal-500" />
                <span>The Solution: SHAP Explainability</span>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Additive feature attribution guarantees local accuracy: f(x) = φ₀ + Σφᵢ.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Transparently identifies which exact factors increased or decreased risk.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Enables personalized clinical intervention and lifestyle targeting.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Tech Stack Grid */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Architecture</h2>
            <p className="text-xl font-bold text-slate-900">End-to-End Modern Technology Stack</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 text-center">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-bold text-slate-800">React + Vite</p>
              <p className="text-[11px] text-slate-500">Modern Frontend</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-bold text-slate-800">Tailwind CSS</p>
              <p className="text-[11px] text-slate-500">Clinical UI</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-bold text-slate-800">FastAPI</p>
              <p className="text-[11px] text-slate-500">Python REST API</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-bold text-slate-800">Random Forest</p>
              <p className="text-[11px] text-slate-500">Champion Model</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-bold text-slate-800">SHAP</p>
              <p className="text-[11px] text-slate-500">TreeExplainer</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-bold text-slate-800">MongoDB</p>
              <p className="text-[11px] text-slate-500">PyMongo Database</p>
            </div>
          </div>
        </div>
      </section>

      {/* Mandatory Medical & Ethical Disclaimer */}
      <section className="bg-amber-50/70 border-t border-amber-200/80 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed space-y-1">
            <p className="font-bold">Medical Research & Ethical Disclaimer:</p>
            <p>
              This web application is an educational engineering prototype built as part of an undergraduate B.Tech research project in Computer Science. It is <strong>NOT</strong> a certified medical device, diagnostic test, or clinical decision system. Never make healthcare or medication decisions based on model predictions. Model-generated SHAP values represent algorithmic feature weightings within the trained dataset and do not imply physiological causality.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-8 text-xs border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-brand-400" />
            <span className="text-slate-200 font-semibold">CardioXAI Project</span>
            <span>•</span>
            <span>B.Tech CSE 7th-Semester Academic Research</span>
          </div>
          <p>© 2026 Explainable AI Heart Disease Risk Prediction System. Open Educational Prototype.</p>
        </div>
      </footer>
    </div>
  );
};
