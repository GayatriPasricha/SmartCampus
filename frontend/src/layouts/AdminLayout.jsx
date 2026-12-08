import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Home,
  GraduationCap,
  Users,
  BookOpen,
  Award,
  Bell,
  MessageSquare,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: Home },
  { to: '/admin/academics', label: 'Academics', icon: BookOpen },
  { to: '/admin/students', label: 'Students', icon: GraduationCap },
  { to: '/admin/teachers', label: 'Teachers', icon: Users },
  { to: '/admin/marks', label: 'Marks & Exams', icon: Award },
  { to: '/admin/announcements', label: 'Announcements', icon: Bell },
  { to: '/admin/complaints', label: 'Complaints', icon: MessageSquare },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const initials = (user?.name || 'AD')
    .replace(/^(Dr\.|Prof\.)\s*/i, '')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#681820] text-white relative overflow-hidden">
      <div className="px-4 pt-6 pb-5 flex flex-col items-center relative">
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden absolute right-3 top-3 p-1 text-white/80 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div
          onClick={() => navigate('/admin/dashboard')}
          className="flex flex-col items-center cursor-pointer group"
        >
          <div className="w-20 h-20 rounded-xl bg-[#FAF6EE] p-1.5 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <img
              src="/campusbuzz-icon.jpg"
              alt="CampusClick Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="mt-3 text-center leading-tight">
            <div className="font-serif text-2xl font-bold tracking-tight">
              <span className="text-white">Campus</span>
              <span className="text-[#F4D3D6]">Click</span>
            </div>
            <div className="text-[11px] uppercase tracking-widest text-white/70 mt-0.5">
              Admin Portal
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
        {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-white/15 text-white font-semibold'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-white/15">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF6EE] flex">
      <aside className="hidden lg:block w-56 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-60 h-full">{SidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/85 backdrop-blur border-b border-sand px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-md text-charcoal hover:bg-ivory"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block text-xs text-muted">
              Administration • <span className="font-medium text-charcoal">{user?.className || 'Campus Management'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-charcoal leading-tight">{user?.name}</div>
              <div className="text-[11px] text-muted">Administrator</div>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#681820] text-white text-xs font-bold flex items-center justify-center">
              {initials}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
