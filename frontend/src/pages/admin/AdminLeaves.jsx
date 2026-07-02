import React, { useEffect, useState, useCallback } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { adminApi } from '../../api/client';
import StatusBadge from '../../components/shared/StatusBadge';
import Spinner from '../../components/shared/Spinner';
import EmptyState from '../../components/shared/EmptyState';
import Pagination from '../../components/shared/Pagination';
import Alert from '../../components/shared/Alert';
import Modal from '../../components/shared/Modal';

export default function AdminLeaves() {
  const [requests,    setRequests]    = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination,  setPagination]  = useState({ page:1, totalPages:1, total:0 });
  const [loading,     setLoading]     = useState(true);
  const [msg,         setMsg]         = useState(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter,   setDeptFilter]   = useState('');
  const [page,         setPage]         = useState(1);

  const [actionReq, setActionReq] = useState(null); // { req, decision }
  const [adminNote, setAdminNote] = useState('');
  const [acting,    setActing]    = useState(false);

  useEffect(() => { adminApi.getDepartments().then(setDepartments).catch(()=>{}); }, []);

  const load = useCallback(() => {
    setLoading(true);
    adminApi.getLeaveRequests({ status: statusFilter, departmentId: deptFilter, page, limit: 10 })
      .then(r => { setRequests(r.data); setPagination(r.pagination); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  }, [statusFilter, deptFilter, page]);

  useEffect(()=>{ setPage(1); },[statusFilter, deptFilter]);
  useEffect(()=>{ load(); },[load]);

  const flash = (type,text) => { setMsg({type,text}); setTimeout(()=>setMsg(null),3500); };

  const openAction = (req, decision) => { setActionReq({req,decision}); setAdminNote(''); };

  const handleAction = async () => {
    setActing(true);
    try {
      await adminApi.updateLeaveStatus(actionReq.req.id, { status: actionReq.decision, admin_note: adminNote });
      flash('success', `Leave request ${actionReq.decision.toLowerCase()}.`);
      setActionReq(null); load();
    } catch(e) { flash('error', e.message); setActionReq(null); }
    finally { setActing(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this leave request?')) return;
    try {
      await adminApi.deleteLeave(id);
      flash('success','Leave request deleted.');
      load();
    } catch(e) { flash('error',e.message); }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Leave Requests</h1>
      </div>

      {msg && <div className="mb-4"><Alert type={msg.type} message={msg.text}/></div>}

      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap gap-3 mb-5">
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none">
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select value={deptFilter} onChange={e=>setDeptFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none">
          <option value="">All Departments</option>
          {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>

      {loading ? <Spinner/> : requests.length===0 ? <EmptyState message="No leave requests."/> : (
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['Employee','Dept','Type','Dates','Days','Reason','Status','Actions'].map(h=>(
                <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {requests.map(r=>(
                <tr key={r.id} className="border-t hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium">{r.first_name} {r.last_name}</p>
                    <p className="text-xs text-slate-400">{r.employee_code}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{r.department_name}</td>
                  <td className="px-4 py-3"><span className="font-medium text-indigo-700">{r.leave_type}</span></td>
                  <td className="px-4 py-3 text-xs">
                    <p>{r.start_date?.slice(0,10)}</p>
                    <p className="text-slate-400">to {r.end_date?.slice(0,10)}</p>
                  </td>
                  <td className="px-4 py-3 text-center font-semibold">{r.total_days}</td>
                  <td className="px-4 py-3 max-w-[160px]">
                    <p className="truncate text-slate-600" title={r.reason}>{r.reason}</p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={r.status}/></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5 flex-wrap">
                      {r.status === 'PENDING' && <>
                        <button onClick={()=>openAction(r,'APPROVED')}
                          className="px-2 py-1 text-xs bg-green-50 text-green-700 hover:bg-green-100 rounded-lg font-medium">Approve</button>
                        <button onClick={()=>openAction(r,'REJECTED')}
                          className="px-2 py-1 text-xs bg-red-50 text-red-700 hover:bg-red-100 rounded-lg font-medium">Reject</button>
                      </>}
                      <button onClick={()=>handleDelete(r.id)}
                        className="px-2 py-1 text-xs bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg font-medium">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={pagination.page||page} totalPages={pagination.totalPages} onPageChange={setPage}/>
      {!loading && <p className="text-xs text-slate-400 mt-2">{pagination.total} requests total</p>}

      {/* Approve / Reject Modal */}
      {actionReq && (
        <Modal
          title={actionReq.decision === 'APPROVED' ? '✅ Approve Leave Request' : '❌ Reject Leave Request'}
          onClose={()=>setActionReq(null)}>
          <p className="text-sm text-slate-600 mb-1">
            <strong>{actionReq.req.first_name} {actionReq.req.last_name}</strong> — {actionReq.req.leave_type} ({actionReq.req.total_days} days)
          </p>
          <p className="text-sm text-slate-500 mb-4">
            {actionReq.req.start_date?.slice(0,10)} → {actionReq.req.end_date?.slice(0,10)}
          </p>
          <label className="block text-sm font-medium mb-1">Admin Note (optional)</label>
          <textarea rows={3}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="Add a note for the employee..."
            value={adminNote} onChange={e=>setAdminNote(e.target.value)}/>
          <div className="flex justify-end gap-3 mt-4">
            <button onClick={()=>setActionReq(null)} className="px-4 py-2 text-sm border rounded-lg hover:bg-slate-50">Cancel</button>
            <button onClick={handleAction} disabled={acting}
              className={`px-4 py-2 text-sm text-white rounded-lg disabled:opacity-60 ${
                actionReq.decision==='APPROVED' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
              }`}>
              {acting ? 'Processing...' : `Confirm ${actionReq.decision}`}
            </button>
          </div>
        </Modal>
      )}
    </AdminLayout>
  );
}
