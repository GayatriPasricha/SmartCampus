import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Home,
  CalendarCheck2,
  ClipboardList,
  BookOpen,
  Bell,
  MessageSquare,
  BarChart3,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { studentService } from '../services/api';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: Home },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck2 },
  { to: '/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/materials', label: 'Study Materials', icon: BookOpen },
  { to: '/announcements', label: 'Announcements', icon: Bell },
  { to: '/complaints', label: 'Complaints & Queries', icon: MessageSquare },
  { to: '/performance', label: 'Performance', icon: BarChart3 },
  { to: '/profile', label: 'My Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    studentService
      .getNotifications()
      .then((res) => {
        setNotifications(res.data.data || []);
        setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => {});
  }, []);

  const handleMarkRead = async (notif) => {
    if (!notif.isRead) {
      await studentService.markNotificationRead(notif._id).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setNotifOpen(false);
    if (notif.link) navigate(notif.link);
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const initials = (user?.name || 'ST')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 1)
    .toUpperCase();

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#681820] text-white relative overflow-hidden">
      {/* CampusBuzz Brand Header — compact square icon + centered wordmark */}
      <div className="px-4 pt-6 pb-5 flex flex-col items-center relative">
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden absolute right-3 top-3 p-1 text-white/80 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div
          onClick={() => navigate('/dashboard')}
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
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-white/15 text-white font-semibold'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="leading-tight">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-white/10">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ivory">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-56 fixed inset-y-0 left-0 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-charcoal/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-56 max-w-full h-full z-10">{SidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-56 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-14 bg-ivory border-b border-sand sticky top-0 z-20 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-md text-charcoal hover:bg-sand-light"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs font-medium text-muted truncate">
              {user?.classGroup
                ? `BE CSE • Semester ${user.classGroup.semester} • ${user.classGroup.name} (${
                    user.classGroup.specialization?.code || 'AFS'
                  })`
                : `${user?.className || 'BE CSE'} • ${user?.section || 'G2'}`}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-1.5 rounded-full text-charcoal hover:bg-sand-light transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-forest ring-2 ring-ivory" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-sand rounded-lg shadow-sm z-40 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-sand flex items-center justify-between bg-ivory/60">
                    <span className="text-xs font-semibold text-charcoal">Notifications</span>
                    <span className="text-[11px] text-muted">{unreadCount} unread</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-sand/60">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => handleMarkRead(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-ivory/60 transition-colors ${
                            !n.isRead ? 'bg-terracotta-soft/40' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-charcoal">{n.title}</span>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-forest shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-muted mt-0.5 line-clamp-2">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar + Name */}
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2 py-1 px-1.5 rounded-full hover:bg-sand-light/60 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-forest text-white text-xs font-semibold flex items-center justify-center">
                {initials}
              </div>
              <span className="hidden sm:inline text-xs font-medium text-charcoal">
                {user?.name}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-muted hidden sm:inline" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
