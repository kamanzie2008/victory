import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, ClipboardList,
  FileText, BarChart3, Calendar, Shield, LogOut,
  UserCheck, Award, TrendingUp
} from 'lucide-react';

const navConfig = [
  {
    section: 'Main',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['SUPER_ADMIN', 'DOS', 'TEACHER'] },
    ],
  },
  {
    section: 'Academic',
    items: [
      { to: '/academic-years', icon: Calendar, label: 'Academic Years', roles: ['SUPER_ADMIN', 'DOS'] },
      { to: '/classes', icon: BookOpen, label: 'Classes', roles: ['SUPER_ADMIN', 'DOS'] },
      { to: '/subjects', icon: Award, label: 'Subjects', roles: ['SUPER_ADMIN', 'DOS'] },
    ],
  },
  {
    section: 'People',
    items: [
      { to: '/students', icon: GraduationCap, label: 'Students', roles: ['SUPER_ADMIN', 'DOS', 'TEACHER'] },
      { to: '/teachers', icon: UserCheck, label: 'Teachers', roles: ['SUPER_ADMIN', 'DOS'] },
      { to: '/users', icon: Users, label: 'Users', roles: ['SUPER_ADMIN', 'DOS'] },
    ],
  },
  {
    section: 'Marks & Results',
    items: [
      { to: '/marks', icon: ClipboardList, label: 'Enter Marks', roles: ['SUPER_ADMIN', 'DOS', 'TEACHER'] },
      { to: '/reports', icon: FileText, label: 'Report Cards', roles: ['SUPER_ADMIN', 'DOS', 'TEACHER'] },
      { to: '/promotions', icon: TrendingUp, label: 'Promotions', roles: ['SUPER_ADMIN', 'DOS'] },
      { to: '/analytics', icon: BarChart3, label: 'Analytics', roles: ['SUPER_ADMIN', 'DOS'] },
    ],
  },
  {
    section: 'System',
    items: [
      { to: '/audit-logs', icon: Shield, label: 'Audit Logs', roles: ['SUPER_ADMIN'] },
    ],
  },
];

const avatarColor = (role) => ({ SUPER_ADMIN: 'av-purple', DOS: 'av-blue', TEACHER: 'av-green' }[role] || 'av-blue');
const initials = (name) => name?.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase() || '?';

export default function Sidebar() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="sidebar">
      {/* Logo */}
      <div style={{ padding: '1.25rem 1rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, background: 'var(--blue)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <GraduationCap size={18} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--blue)', lineHeight: 1.2 }}>Victoir Academy</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '.3px' }}>VASIRAMS v1.0</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '8px 0' }}>
        {navConfig.map(section => {
          const visibleItems = section.items.filter(item => !item.roles || item.roles.some(r => hasRole(r)));
          if (!visibleItems.length) return null;
          return (
            <div key={section.section}>
              <div className="nav-section-label">{section.section}</div>
              {visibleItems.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                >
                  <item.icon size={16} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>

      {/* User footer */}
      <div style={{ padding: '1rem', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div className={`avatar av-md ${avatarColor(user?.role)}`}>{initials(user?.first_name + ' ' + user?.last_name)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="truncate" style={{ fontSize: 13, fontWeight: 600 }}>{user?.first_name} {user?.last_name}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>{user?.role?.replace('_', ' ')}</div>
          </div>
        </div>
        <button className="btn btn-ghost btn-full btn-sm" onClick={handleLogout} style={{ justifyContent: 'flex-start', color: 'var(--red)' }}>
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </div>
  );
}
