import React, { useEffect, useState, useCallback } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import { adminApi } from '../../api/client';
import StatusBadge from '../../components/shared/StatusBadge';
import Spinner from '../../components/shared/Spinner';
import EmptyState from '../../components/shared/EmptyState';
import Pagination from '../../components/shared/Pagination';
import Alert from '../../components/shared/Alert';
import Modal from '../../components/shared/Modal';
import useDebounce from '../../hooks/useDebounce';

const INIT_FORM = { first_name:'', last_name:'', email:'', password:'', department_id:'', designation:'', phone:'', joining_date:'' };

export default function AdminEmployees() {
  const [employees,    setEmployees]    = useState([]);
  const [departments,  setDepartments]  = useState([]);
  const [pagination,   setPagination]   = useState({ page:1, totalPages:1, total:0 });
  const [loading,      setLoading]      = useState(true);
  const [msg,          setMsg]          = useState(null);

  const [search,       setSearch]       = useState('');
  const [deptFilter,   setDeptFilter]   = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page,         setPage]         = useState(1);
  const debSearch = useDebounce(search, 400);

  // Modals
  const [showAdd,  setShowAdd]  = useState(false);
  const [editEmp,  setEditEmp]  = useState(null);
  const [delEmp,   setDelEmp]   = useState(null);
  const [form,     setForm]     = useState(INIT_FORM);
  const [formErr,  setFormErr]  = useState('');
  const [saving,   setSaving]   = useState(false);

  useEffect(() => { adminApi.getDepartments().then(setDepartments).catch(()=>{}); }, []);

  const load = useCallback(() => {
    setLoading(true);
    adminApi.getEmployees({ search: debSearch, departmentId: deptFilter, status: statusFilter, page, limit: 10 })
      .then(r => { setEmployees(r.data); setPagination(r.pagination); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [debSearch, deptFilter, statusFilter, page]);

  useEffect(() => { setPage(1); }, [debSearch, deptFilter, statusFilter]);
  useEffect(() => { load(); }, [load]);

  const flash = (type, text) => { setMsg({type,text}); setTimeout(()=>setMsg(null),3500); };

  // Add employee
  const handleAdd = async () => {
    setFormErr('');
    setSaving(true);
    try {
      await adminApi.createEmployee(form);
      flash('success', 'Employee added successfully!');
      setShowAdd(false); setForm(INIT_FORM); load();
    } catch(e) {
      setFormErr(e.details ? e.details.join(' ') : e.message);
    } finally { setSaving(false); }
  };

  // Edit employee
  const openEdit = (emp) => { setEditEmp(emp); setForm({ first_name:emp.first_name, last_name:emp.last_name, designation:emp.designation, phone:emp.phone||'', department_id:emp.department_id, status:emp.status, joining_date: emp.joining_date?.slice(0,10)||'' }); setFormErr(''); };
  const handleEdit = async () => {
    setFormErr(''); setSaving(true);
    try {
      await adminApi.updateEmployee(editEmp.id, form);
      flash('success','Employee updated!'); setEditEmp(null); load();
    } catch(e) { setFormErr(e.message); } finally { setSaving(false); }
  };

  // Delete employee
  const handleDelete = async () => {
    setSaving(true);
    try {
      await adminApi.deleteEmployee(delEmp.id);
      flash('success','Employee removed.'); setDelEmp(null); load();
    } catch(e) { flash('error', e.message); setDelEmp(null); } finally { setSaving(false); }
  };

  const F = (k) => (e) => setForm(p => ({...p, [k]: e.target.value}));
  const inp = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400';

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Employees</h1>
        <button onClick={() => { setShowAdd(true); setForm(INIT_FORM); setFormErr(''); }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 text-sm font-medium">
          + Add Employee
        </button>
      </div>

      {msg && <div className="mb-4"><Alert type={msg.type} message={msg.text}/></div>}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap gap-3 mb-5">
        <input placeholder="Search name / email..." value={search} onChange={e=>setSearch(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-[180px] focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
        <select value={deptFilter} onChange={e=>setDeptFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none">
          <option value="">All Departments</option>
          {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none">
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {loading ? <Spinner/> : employees.length === 0 ? <EmptyState message="No employees found."/> : (
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['Code','Name','Email','Department','Designation','Status','Actions'].map(h=>(
                <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {employees.map(emp=>(
                <tr key={emp.id} className="border-t hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{emp.employee_code}</td>
                  <td className="px-4 py-3 font-medium">{emp.first_name} {emp.last_name}</td>
                  <td className="px-4 py-3 text-slate-500">{emp.email}</td>
                  <td className="px-4 py-3">{emp.department_name}</td>
                  <td className="px-4 py-3">{emp.designation}</td>
                  <td className="px-4 py-3"><StatusBadge status={emp.status}/></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={()=>openEdit(emp)}
                        className="px-3 py-1 text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-medium">Edit</button>
                      <button onClick={()=>setDelEmp(emp)}
                        className="px-3 py-1 text-xs bg-red-50 text-red-700 hover:bg-red-100 rounded-lg font-medium">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={pagination.page||page} totalPages={pagination.totalPages} onPageChange={setPage}/>
      {!loading && <p className="text-xs text-slate-400 mt-2">{pagination.total} employees total</p>}

      {/* ADD Modal */}
      {showAdd && (
        <Modal title="Add New Employee" onClose={()=>setShowAdd(false)}>
          <Alert message={formErr}/>
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div><label className="text-xs font-medium">First Name *</label><input className={inp} value={form.first_name} onChange={F('first_name')}/></div>
            <div><label className="text-xs font-medium">Last Name *</label><input className={inp} value={form.last_name} onChange={F('last_name')}/></div>
            <div className="col-span-2"><label className="text-xs font-medium">Email *</label><input type="email" className={inp} value={form.email} onChange={F('email')}/></div>
            <div className="col-span-2"><label className="text-xs font-medium">Password *</label><input type="password" className={inp} value={form.password} onChange={F('password')} placeholder="Min 6 chars"/></div>
            <div><label className="text-xs font-medium">Department *</label>
              <select className={inp} value={form.department_id} onChange={F('department_id')}>
                <option value="">Select...</option>
                {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div><label className="text-xs font-medium">Designation *</label><input className={inp} value={form.designation} onChange={F('designation')}/></div>
            <div><label className="text-xs font-medium">Phone</label><input className={inp} value={form.phone} onChange={F('phone')}/></div>
            <div><label className="text-xs font-medium">Joining Date</label><input type="date" className={inp} value={form.joining_date} onChange={F('joining_date')}/></div>
          </div>
          <div className="flex justify-end gap-3 mt-5">
            <button onClick={()=>setShowAdd(false)} className="px-4 py-2 text-sm border rounded-lg hover:bg-slate-50">Cancel</button>
            <button onClick={handleAdd} disabled={saving}
              className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60">
              {saving ? 'Saving...' : 'Add Employee'}
            </button>
          </div>
        </Modal>
      )}

      {/* EDIT Modal */}
      {editEmp && (
        <Modal title={`Edit: ${editEmp.first_name} ${editEmp.last_name}`} onClose={()=>setEditEmp(null)}>
          <Alert message={formErr}/>
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div><label className="text-xs font-medium">First Name</label><input className={inp} value={form.first_name} onChange={F('first_name')}/></div>
            <div><label className="text-xs font-medium">Last Name</label><input className={inp} value={form.last_name} onChange={F('last_name')}/></div>
            <div><label className="text-xs font-medium">Designation</label><input className={inp} value={form.designation} onChange={F('designation')}/></div>
            <div><label className="text-xs font-medium">Phone</label><input className={inp} value={form.phone} onChange={F('phone')}/></div>
            <div><label className="text-xs font-medium">Department</label>
              <select className={inp} value={form.department_id} onChange={F('department_id')}>
                {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div><label className="text-xs font-medium">Status</label>
              <select className={inp} value={form.status} onChange={F('status')}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div><label className="text-xs font-medium">Joining Date</label><input type="date" className={inp} value={form.joining_date} onChange={F('joining_date')}/></div>
          </div>
          <div className="flex justify-end gap-3 mt-5">
            <button onClick={()=>setEditEmp(null)} className="px-4 py-2 text-sm border rounded-lg hover:bg-slate-50">Cancel</button>
            <button onClick={handleEdit} disabled={saving}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Saving...' : 'Update Employee'}
            </button>
          </div>
        </Modal>
      )}

      {/* DELETE Confirm */}
      {delEmp && (
        <Modal title="Delete Employee" onClose={()=>setDelEmp(null)}>
          <p className="text-slate-600">Are you sure you want to delete <strong>{delEmp.first_name} {delEmp.last_name}</strong>? This will also remove their login account and all leave requests.</p>
          <div className="flex justify-end gap-3 mt-5">
            <button onClick={()=>setDelEmp(null)} className="px-4 py-2 text-sm border rounded-lg hover:bg-slate-50">Cancel</button>
            <button onClick={handleDelete} disabled={saving}
              className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60">
              {saving ? 'Deleting...' : 'Yes, Delete'}
            </button>
          </div>
        </Modal>
      )}
    </AdminLayout>
  );
}
