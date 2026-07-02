import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const link = ({ isActive }) =>
  `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
    isActive ? 'bg-indigo-700 text-white' : 'text-indigo-200 hover:bg-indigo-700/60 hover:text-white'
  }`;

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const handleLogout = () => { logout(); nav('/login'); };

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-60 bg-indigo-900 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-indigo-700">
          <h1 className="text-white font-bold text-lg">🏢 Leave Manager</h1>
          <p className="text-indigo-300 text-xs mt-0.5">Admin Panel</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          <NavLink to="/admin/dashboard"  className={link}>📊 Dashboard</NavLink>
          <NavLink to="/admin/employees"  className={link}>👥 Employees</NavLink>
          <NavLink to="/admin/leaves"     className={link}> Leave Requests</NavLink>
          <NavLink to="/admin/reports"    className={link}> Reports</NavLink>
        </nav>
        <div className="px-4 py-4 border-t border-indigo-700">
          <p className="text-indigo-300 text-xs mb-2 truncate">{user?.email}</p>
          <button onClick={handleLogout}
            className="w-full text-sm bg-indigo-700 hover:bg-indigo-600 text-white rounded-lg px-3 py-2">
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto bg-slate-50">
        <div className="max-w-6xl mx-auto px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
