import React, { useEffect, useState } from 'react';
import EmployeeLayout from '../../components/employee/EmployeeLayout';
import { employeeApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/shared/Alert';
import Spinner from '../../components/shared/Spinner';
import StatusBadge from '../../components/shared/StatusBadge';

export default function EmployeeProfile() {
  const { setEmployee } = useAuth();
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form,    setForm]    = useState({ phone:'', designation:'' });
  const [msg,     setMsg]     = useState(null);
  const [saving,  setSaving]  = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    employeeApi.getProfile()
      .then(p=>{ setProfile(p); setForm({ phone: p.phone||'', designation: p.designation }); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  },[]);

  const flash = (type,text) => { setMsg({type,text}); setTimeout(()=>setMsg(null),3000); };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await employeeApi.updateProfile(form);
      setProfile(p=>({...p,...updated}));
      setEmployee(p=>({...p,...updated}));
      flash('success','Profile updated!');
      setEditing(false);
    } catch(e) { flash('error',e.message); }
    finally { setSaving(false); }
  };

  if (loading) return <EmployeeLayout><Spinner/></EmployeeLayout>;
  if (!profile) return <EmployeeLayout><p className="text-red-500">Profile not found.</p></EmployeeLayout>;

  const inp = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400';

  return (
    <EmployeeLayout>
      <div className="max-w-xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-800">My Profile</h1>
          {!editing && (
            <button onClick={()=>setEditing(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg">
              Edit Profile
            </button>
          )}
        </div>

        {msg && <div className="mb-4"><Alert type={msg.type} message={msg.text}/></div>}

        <div className="bg-white rounded-xl shadow-sm p-6">
          {/* Avatar */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b">
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-2xl font-bold text-blue-700">
              {profile.first_name[0]}{profile.last_name[0]}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">{profile.first_name} {profile.last_name}</h2>
              <p className="text-slate-500 text-sm">{profile.email}</p>
              <div className="mt-1"><StatusBadge status={profile.status}/></div>
            </div>
          </div>

          {/* Read-only fields */}
          <dl className="space-y-3 text-sm mb-6">
            <div className="flex"><dt className="w-36 text-slate-500 shrink-0">Employee Code</dt><dd className="font-mono font-medium">{profile.employee_code}</dd></div>
            <div className="flex"><dt className="w-36 text-slate-500 shrink-0">Department</dt><dd>{profile.department_name}</dd></div>
            <div className="flex"><dt className="w-36 text-slate-500 shrink-0">Joining Date</dt><dd>{profile.joining_date?.slice(0,10)}</dd></div>
          </dl>

          {/* Editable fields */}
          {editing ? (
            <div className="space-y-4 border-t pt-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Designation</label>
                <input className={inp} value={form.designation} onChange={e=>setForm(p=>({...p,designation:e.target.value}))}/>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                <input className={inp} value={form.phone} onChange={e=>setForm(p=>({...p,phone:e.target.value}))} placeholder="+91 98765 43210"/>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={()=>setEditing(false)} className="flex-1 border rounded-lg py-2 text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2 text-sm disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          ) : (
            <dl className="space-y-3 text-sm border-t pt-5">
              <div className="flex"><dt className="w-36 text-slate-500 shrink-0">Designation</dt><dd className="font-medium">{profile.designation}</dd></div>
              <div className="flex"><dt className="w-36 text-slate-500 shrink-0">Phone</dt><dd>{profile.phone||'—'}</dd></div>
            </dl>
          )}
        </div>
      </div>
    </EmployeeLayout>
  );
}
