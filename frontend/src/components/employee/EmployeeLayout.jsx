import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const link = ({ isActive }) =>
  `px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
    isActive ? 'bg-blue-700 text-white' : 'text-blue-100 hover:bg-blue-700/60'
  }`;

export default function EmployeeLayout({ children }) {
  const { user, employee, logout } = useAuth();
  const nav = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-blue-800 text-white shadow">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
          <span className="font-bold mr-4"> Leave Portal</span>
          <NavLink to="/employee/dashboard" className={link}>Dashboard</NavLink>
          <NavLink to="/employee/leaves"    className={link}>My Leaves</NavLink>
          <NavLink to="/employee/new-leave" className={link}>New Request</NavLink>
          <NavLink to="/employee/profile"   className={link}>Profile</NavLink>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-blue-200 text-sm hidden sm:block">
              {employee?.first_name} {employee?.last_name}
            </span>
            <button onClick={() => { logout(); nav('/login'); }}
              className="text-sm bg-blue-700 hover:bg-blue-600 rounded-lg px-3 py-1.5">
              Sign Out
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 py-8">{children}</div>
      </main>
    </div>
  );
}
