import React, { useEffect, useState, useCallback } from 'react';
import EmployeeLayout from '../../components/employee/EmployeeLayout';
import { employeeApi } from '../../api/client';
import StatusBadge from '../../components/shared/StatusBadge';
import Spinner from '../../components/shared/Spinner';
import EmptyState from '../../components/shared/EmptyState';
import Pagination from '../../components/shared/Pagination';
import Alert from '../../components/shared/Alert';
import { Link } from 'react-router-dom';

export default function MyLeaves() {
  const [requests,   setRequests]   = useState([]);
  const [pagination, setPagination] = useState({ page:1, totalPages:1, total:0 });
  const [loading,    setLoading]    = useState(true);
  const [msg,        setMsg]        = useState(null);
  const [statusF,    setStatusF]    = useState('');
  const [page,       setPage]       = useState(1);

  const load = useCallback(()=>{
    setLoading(true);
    employeeApi.getLeaveRequests({ status: statusF, page, limit: 10 })
      .then(r=>{ setRequests(r.data); setPagination(r.pagination); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  },[statusF, page]);

  useEffect(()=>{ setPage(1); },[statusF]);
  useEffect(()=>{ load(); },[load]);

  const flash = (type,text) => { setMsg({type,text}); setTimeout(()=>setMsg(null),3000); };

  const handleCancel = async (id) => {
    if (!confirm('Cancel this leave request?')) return;
    try {
      await employeeApi.cancelLeave(id);
      flash('success','Leave request cancelled.'); load();
    } catch(e) { flash('error', e.message); }
  };

  return (
    <EmployeeLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">My Leave Requests</h1>
        <Link to="/employee/new-leave"
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg font-medium">
          + New Request
        </Link>
      </div>

      {msg && <div className="mb-4"><Alert type={msg.type} message={msg.text}/></div>}

      <div className="mb-4">
        <select value={statusF} onChange={e=>setStatusF(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none">
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {loading ? <Spinner/> : requests.length===0 ? <EmptyState message="No leave requests found."/> : (
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['Type','Start','End','Days','Reason','Status','Admin Note','Actions'].map(h=>(
                <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {requests.map(r=>(
                <tr key={r.id} className="border-t hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-indigo-700">{r.leave_type}</td>
                  <td className="px-4 py-3">{r.start_date?.slice(0,10)}</td>
                  <td className="px-4 py-3">{r.end_date?.slice(0,10)}</td>
                  <td className="px-4 py-3 text-center font-semibold">{r.total_days}</td>
                  <td className="px-4 py-3 max-w-[140px]">
                    <p className="truncate text-slate-600" title={r.reason}>{r.reason}</p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={r.status}/></td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{r.admin_note||'—'}</td>
                  <td className="px-4 py-3">
                    {r.status==='PENDING' && (
                      <button onClick={()=>handleCancel(r.id)}
                        className="px-3 py-1 text-xs bg-red-50 text-red-700 hover:bg-red-100 rounded-lg font-medium">
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={pagination.page||page} totalPages={pagination.totalPages} onPageChange={setPage}/>
      {!loading && <p className="text-xs text-slate-400 mt-2">{pagination.total} total requests</p>}
    </EmployeeLayout>
  );
}
