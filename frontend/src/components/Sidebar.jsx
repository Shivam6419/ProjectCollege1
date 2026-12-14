import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  HeartPulse,
  History,
  LineChart,
  ShieldAlert,
  Info,
  LogOut,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar = () => {
  const { user, isAdmin, logout } = useAuth();

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Risk Assessment', path: '/predict', icon: HeartPulse, highlight: true },
    { name: 'Prediction History', path: '/history', icon: History },
    { name: 'Research & Models', path: '/research', icon: LineChart },
  ];

  if (isAdmin) {
    navItems.push({ name: 'Admin Portal', path: '/admin', icon: UserCheck });
  }

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="p-4 space-y-6">
        {/* User Card */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
            {user?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="truncate flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-bold text-slate-800 truncate">{user?.username}</p>
              {isAdmin && (
                <span className="text-[9px] bg-purple-100 text-purple-700 px-1 py-0.5 rounded font-bold">Admin</span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Clinical AI Modules
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25'
                      : item.highlight
                      ? 'text-brand-700 bg-brand-50/70 hover:bg-brand-100/70'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Medical Disclaimer in Sidebar */}
      <div className="p-4 border-t border-slate-200 space-y-3">
        <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/70 text-amber-900 text-[11px] leading-relaxed">
          <div className="flex items-center gap-1.5 font-bold mb-1 text-amber-800">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Academic Prototype</span>
          </div>
          For research and educational demonstrations only. Not for clinical diagnostic use.
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
