import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { adminApi } from '../../api/client';
import Spinner from '../../components/shared/Spinner';

export default function AdminReports() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getReport().then(setData).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  if (loading) return <AdminLayout><Spinner/></AdminLayout>;

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Department Leave Reports</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {data.map(d=>(
          <div key={d.department_id} className="bg-white rounded-xl shadow-sm p-6 border-t-4 border-indigo-400">
            <h2 className="font-bold text-lg text-slate-800 mb-1">{d.department_name}</h2>
            <p className="text-slate-500 text-sm mb-4">{d.total_employees} employees</p>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Total Requests</dt><dd className="font-bold text-slate-800">{d.total_requests}</dd></div>
              <div className="flex justify-between"><dt className="text-yellow-600">⏳ Pending</dt><dd className="font-bold text-yellow-700">{d.pending}</dd></div>
              <div className="flex justify-between"><dt className="text-green-600">✅ Approved</dt><dd className="font-bold text-green-700">{d.approved}</dd></div>
              <div className="flex justify-between"><dt className="text-red-500">❌ Rejected</dt><dd className="font-bold text-red-700">{d.rejected}</dd></div>
            </dl>
            {d.total_requests > 0 && (
              <div className="mt-4 h-2 rounded-full bg-slate-100 overflow-hidden flex">
                <div className="bg-green-400 h-full" style={{width:`${(d.approved/d.total_requests)*100}%`}}/>
                <div className="bg-yellow-400 h-full" style={{width:`${(d.pending/d.total_requests)*100}%`}}/>
                <div className="bg-red-400 h-full"   style={{width:`${(d.rejected/d.total_requests)*100}%`}}/>
              </div>
            )}
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
