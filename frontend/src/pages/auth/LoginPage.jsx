import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/shared/Alert';

export default function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm]   = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) { setError('Both fields are required.'); return; }
    setLoading(true);
    try {
      const res = await authApi.signin(form);
      login(res);
      nav(res.user.role === 'ADMIN' ? '/admin/dashboard' : '/employee/dashboard', { replace: true });
    } catch(err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-blue-500 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🏢</div>
          <h1 className="text-2xl font-bold text-slate-800">Leave Management</h1>
          <p className="text-slate-500 text-sm mt-1">Sign in to your account</p>
        </div>

        <Alert message={error} />

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input type="email" required
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="you@company.com"
              value={form.email} onChange={e => setForm({...form, email: e.target.value})}/>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input type="password" required
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="••••••••"
              value={form.password} onChange={e => setForm({...form, password: e.target.value})}/>
          </div>

          <button type="submit" disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg py-2.5 text-sm disabled:opacity-60 transition-colors">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          New employee?{' '}
          <Link to="/signup" className="text-indigo-600 font-medium hover:underline">Create account</Link>
        </p>

        {/* Demo credentials */}
        <div className="mt-6 p-3 bg-slate-50 rounded-lg text-xs text-slate-500 border">
          <p className="font-semibold mb-1 text-slate-600">Demo Credentials (after seed):</p>
          <p>Admin: <code>admin@company.com</code> / <code>Admin@123</code></p>
          <p>Employee: any <code>*.company.com</code> email / <code>Emp@1234</code></p>
        </div>
      </div>
    </div>
  );
}
