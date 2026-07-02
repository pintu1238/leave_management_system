import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Auth
import LoginPage  from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminEmployees from './pages/admin/AdminEmployees';
import AdminLeaves    from './pages/admin/AdminLeaves';
import AdminReports   from './pages/admin/AdminReports';

// Employee
import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import MyLeaves          from './pages/employee/MyLeaves';
import NewLeaveRequest   from './pages/employee/NewLeaveRequest';
import EmployeeProfile   from './pages/employee/EmployeeProfile';

// ── Guards ────────────────────────────────────────────────────
function RequireAuth({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading…</div>;
  if (!user)             return <Navigate to="/login"  replace />;
  if (role && user.role !== role) return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/employee/dashboard'} replace />;
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/employee/dashboard'} replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"  element={<GuestOnly><LoginPage/></GuestOnly>}  />
      <Route path="/signup" element={<GuestOnly><SignupPage/></GuestOnly>} />

      {/* Admin */}
      <Route path="/admin/dashboard" element={<RequireAuth role="ADMIN"><AdminDashboard/></RequireAuth>}/>
      <Route path="/admin/employees" element={<RequireAuth role="ADMIN"><AdminEmployees/></RequireAuth>}/>
      <Route path="/admin/leaves"    element={<RequireAuth role="ADMIN"><AdminLeaves/></RequireAuth>}/>
      <Route path="/admin/reports"   element={<RequireAuth role="ADMIN"><AdminReports/></RequireAuth>}/>

      {/* Employee */}
      <Route path="/employee/dashboard" element={<RequireAuth role="EMPLOYEE"><EmployeeDashboard/></RequireAuth>}/>
      <Route path="/employee/leaves"    element={<RequireAuth role="EMPLOYEE"><MyLeaves/></RequireAuth>}/>
      <Route path="/employee/new-leave" element={<RequireAuth role="EMPLOYEE"><NewLeaveRequest/></RequireAuth>}/>
      <Route path="/employee/profile"   element={<RequireAuth role="EMPLOYEE"><EmployeeProfile/></RequireAuth>}/>

      {/* Default redirects */}
      <Route path="/"  element={<Navigate to="/login" replace/>}/>
      <Route path="*"  element={<Navigate to="/login" replace/>}/>
    </Routes>
  );
}
