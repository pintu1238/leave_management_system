import React, { useEffect, useState } from 'react';
import EmployeeLayout from '../../components/employee/EmployeeLayout';
import { employeeApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Spinner from '../../components/shared/Spinner';
import { Link } from 'react-router-dom';

function Card({ label, value, icon, color }) {
  return (
    <div className={`bg-white rounded-xl shadow-sm border-l-4 ${color} p-5 flex items-center gap-4`}>
      <span className="text-3xl">{icon}</span>
      <div>
        <p className="text-slate-500 text-sm">{label}</p>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

export default function EmployeeDashboard() {
  const { employee } = useAuth();
  const [stats,   setStats]   = useState(null);
  const [recent,  setRecent]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      employeeApi.getDashboard(),
      employeeApi.getLeaveRequests({ page: 1, limit: 5 }),
    ]).then(([s, r]) => { setStats(s); setRecent(r.data); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  }, []);

  if (loading) return <EmployeeLayout><Spinner/></EmployeeLayout>;

  const STATUS_COLOR = { PENDING:'text-yellow-700 bg-yellow-50', APPROVED:'text-green-700 bg-green-50', REJECTED:'text-red-700 bg-red-50' };

  return (
    <EmployeeLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">
          Welcome back, {employee?.first_name} 👋
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          {employee?.designation} — {employee?.department_name}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <Card label="Total Leaves"    value={stats?.total||0}         icon="📋" color="border-blue-400"/>
        <Card label="Pending"         value={stats?.pending||0}       icon="⏳" color="border-yellow-400"/>
        <Card label="Approved"        value={stats?.approved||0}      icon="✅" color="border-green-400"/>
        <Card label="Approved Days"   value={stats?.approved_days||0} icon="📅" color="border-indigo-400"/>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-slate-700">Recent Leave Requests</h2>
        <Link to="/employee/new-leave"
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg font-medium">
          + New Request
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="text-center py-10 text-slate-400 border-2 border-dashed rounded-xl">
          <p className="text-3xl mb-2">📭</p>
          <p>No leave requests yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['Type','Dates','Days','Status','Note'].map(h=>(
                <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {recent.map(r=>(
                <tr key={r.id} className="border-t">
                  <td className="px-4 py-3 font-medium text-indigo-700">{r.leave_type}</td>
                  <td className="px-4 py-3 text-xs">{r.start_date?.slice(0,10)} → {r.end_date?.slice(0,10)}</td>
                  <td className="px-4 py-3 text-center">{r.total_days}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${STATUS_COLOR[r.status]}`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{r.admin_note||'—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </EmployeeLayout>
  );
}
