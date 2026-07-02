import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EmployeeLayout from '../../components/employee/EmployeeLayout';
import { employeeApi } from '../../api/client';
import Alert from '../../components/shared/Alert';

const TYPES = ['CASUAL','SICK','EARNED','UNPAID','MATERNITY','PATERNITY'];

export default function NewLeaveRequest() {
  const nav = useNavigate();
  const [form, setForm] = useState({ leave_type:'CASUAL', start_date:'', end_date:'', reason:'' });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const f = k => e => setForm(p=>({...p,[k]:e.target.value}));

  // Auto-calculate days
  const totalDays = form.start_date && form.end_date && form.end_date >= form.start_date
    ? Math.round((new Date(form.end_date)-new Date(form.start_date))/86400000)+1 : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.start_date || !form.end_date) { setError('Both dates are required.'); return; }
    if (form.end_date < form.start_date) { setError('End date cannot be before start date.'); return; }
    if (!form.reason.trim()) { setError('Reason is required.'); return; }
    setLoading(true);
    try {
      await employeeApi.createLeave(form);
      nav('/employee/leaves');
    } catch(err) {
      setError(err.details ? err.details.join(' ') : err.message);
    } finally { setLoading(false); }
  };

  const inp = 'w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400';

  return (
    <EmployeeLayout>
      <div className="max-w-lg mx-auto">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">New Leave Request</h1>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <Alert message={error}/>

          <form onSubmit={handleSubmit} className="space-y-5 mt-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Leave Type *</label>
              <select className={inp} value={form.leave_type} onChange={f('leave_type')}>
                {TYPES.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Start Date *</label>
                <input type="date" className={inp} value={form.start_date} onChange={f('start_date')} required/>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">End Date *</label>
                <input type="date" className={inp} value={form.end_date} onChange={f('end_date')} required
                  min={form.start_date}/>
              </div>
            </div>

            {totalDays > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-700">
                📅 Duration: <strong>{totalDays} day{totalDays>1?'s':''}</strong>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Reason *</label>
              <textarea rows={4} className={inp} placeholder="Describe the reason for leave..."
                value={form.reason} onChange={f('reason')} required/>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={()=>nav('/employee/leaves')}
                className="flex-1 border border-slate-300 rounded-lg py-2.5 text-sm text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button type="submit" disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-sm font-medium disabled:opacity-60">
                {loading ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </EmployeeLayout>
  );
}
