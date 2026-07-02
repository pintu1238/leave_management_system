import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { adminApi } from '../../api/client';
import Spinner from '../../components/shared/Spinner';

function StatCard({ label, value, color, icon }) {
  return (
    <div className={`bg-white rounded-xl shadow-sm border-l-4 ${color} p-5 flex items-center gap-4`}>
      <div className="text-3xl">{icon}</div>
      <div>
        <p className="text-slate-500 text-sm">{label}</p>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [report,  setReport]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getReport().then(setReport).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const totals = report.reduce(
    (acc, d) => ({
      employees: acc.employees + d.total_employees,
      total:     acc.total     + d.total_requests,
      pending:   acc.pending   + d.pending,
      approved:  acc.approved  + d.approved,
      rejected:  acc.rejected  + d.rejected,
    }),
    { employees: 0, total: 0, pending: 0, approved: 0, rejected: 0 }
  );

  if (loading) return <AdminLayout><Spinner /></AdminLayout>;

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard label="Total Employees" value={totals.employees} icon="👥" color="border-indigo-500"/>
        <StatCard label="Pending Leaves"  value={totals.pending}   icon="⏳" color="border-yellow-500"/>
        <StatCard label="Approved Leaves" value={totals.approved}  icon="✅" color="border-green-500"/>
        <StatCard label="Rejected Leaves" value={totals.rejected}  icon="❌" color="border-red-500"/>
      </div>

      <h2 className="text-lg font-semibold text-slate-700 mb-4">Department-wise Overview</h2>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {['Department','Employees','Total Leaves','Pending','Approved','Rejected'].map(h => (
                <th key={h} className="px-5 py-3 text-left font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.map(d => (
              <tr key={d.department_id} className="border-t hover:bg-slate-50">
                <td className="px-5 py-3 font-medium">{d.department_name}</td>
                <td className="px-5 py-3">{d.total_employees}</td>
                <td className="px-5 py-3">{d.total_requests}</td>
                <td className="px-5 py-3 text-yellow-700 font-medium">{d.pending}</td>
                <td className="px-5 py-3 text-green-700 font-medium">{d.approved}</td>
                <td className="px-5 py-3 text-red-700 font-medium">{d.rejected}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
