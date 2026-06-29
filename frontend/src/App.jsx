import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/layout/Sidebar';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/dashboard/Dashboard';
import Students from './pages/students/Students';
import StudentDetail from './pages/students/StudentDetail';
import Teachers from './pages/teachers/Teachers';
import UsersPage from './pages/users/Users';
import AcademicYears from './pages/academic/AcademicYears';
import Classes from './pages/classes/Classes';
import Subjects from './pages/subjects/Subjects';
import MarksEntry from './pages/marks/MarksEntry';
import Reports from './pages/reports/Reports';
import Analytics from './pages/analytics/Analytics';
import AuditLogs from './pages/analytics/AuditLogs';
import Promotions from './pages/promotions/Promotions';

function AppLayout() {
  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <Outlet />
      </div>
    </div>
  );
}

function PrivateRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-page"><div className="spinner" style={{ width:36,height:36 }} /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-page"><div className="spinner" style={{ width:36,height:36 }} /></div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

      {/* Protected app layout */}
      <Route element={<PrivateRoute><AppLayout /></PrivateRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/students" element={<Students />} />
        <Route path="/students/:id" element={<StudentDetail />} />
        <Route path="/teachers" element={<PrivateRoute roles={['SUPER_ADMIN','DOS']}><Teachers /></PrivateRoute>} />
        <Route path="/users" element={<PrivateRoute roles={['SUPER_ADMIN','DOS']}><UsersPage /></PrivateRoute>} />
        <Route path="/academic-years" element={<PrivateRoute roles={['SUPER_ADMIN','DOS']}><AcademicYears /></PrivateRoute>} />
        <Route path="/classes" element={<PrivateRoute roles={['SUPER_ADMIN','DOS']}><Classes /></PrivateRoute>} />
        <Route path="/subjects" element={<PrivateRoute roles={['SUPER_ADMIN','DOS']}><Subjects /></PrivateRoute>} />
        <Route path="/marks" element={<MarksEntry />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/promotions" element={<PrivateRoute roles={['SUPER_ADMIN','DOS']}><Promotions /></PrivateRoute>} />
        <Route path="/analytics" element={<PrivateRoute roles={['SUPER_ADMIN','DOS']}><Analytics /></PrivateRoute>} />
        <Route path="/audit-logs" element={<PrivateRoute roles={['SUPER_ADMIN']}><AuditLogs /></PrivateRoute>} />
      </Route>

      {/* Redirects */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="top-right" toastOptions={{
          duration: 3500,
          style: { borderRadius: 8, fontSize: 13, fontFamily: 'Inter, sans-serif' },
          success: { iconTheme: { primary: '#15803d', secondary: '#fff' } },
          error: { iconTheme: { primary: '#dc2626', secondary: '#fff' } },
        }} />
      </BrowserRouter>
    </AuthProvider>
  );
}
