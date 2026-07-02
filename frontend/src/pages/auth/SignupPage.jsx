import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/shared/Alert';

// import { authApi } from '../../api/client';
// import { adminApi } from '../../api/client';

export default function SignupPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', password: '', confirm_password: '',
    department_id: '', designation: '', phone: '',
  });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);

 useEffect(() => {
  authApi.getDepartments().then(setDepartments).catch(() => {});   
}, []);

  const f = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm_password) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      const res = await authApi.signup(form);
      login(res);
      nav('/employee/dashboard', { replace: true });
    } catch (err) {
      const msg = err.details ? err.details.join(' ') : err.message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inp = 'w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-indigo-500 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-8">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">👤</div>
          <h1 className="text-2xl font-bold text-slate-800">Employee Sign Up</h1>
          <p className="text-slate-500 text-sm mt-1">Create your leave portal account</p>
        </div>

        <Alert message={error} />

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">First Name *</label>
              <input className={inp} placeholder="Amit" value={form.first_name} onChange={f('first_name')} required/>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Last Name *</label>
              <input className={inp} placeholder="Sharma" value={form.last_name} onChange={f('last_name')} required/>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
            <input type="email" className={inp} placeholder="amit@company.com" value={form.email} onChange={f('email')} required/>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Department *</label>
            <select className={inp} value={form.department_id} onChange={f('department_id')} required>
              <option value="">Select department...</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Designation *</label>
            <input className={inp} placeholder="Software Engineer" value={form.designation} onChange={f('designation')} required/>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
            <input className={inp} placeholder="+91 98765 43210" value={form.phone} onChange={f('phone')}/>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password *</label>
              <input type="password" className={inp} placeholder="Min 6 chars" value={form.password} onChange={f('password')} required/>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Confirm Password *</label>
              <input type="password" className={inp} placeholder="Repeat password" value={form.confirm_password} onChange={f('confirm_password')} required/>
            </div>
          </div>

          <button type="submit" disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg py-2.5 text-sm disabled:opacity-60 transition-colors">
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
