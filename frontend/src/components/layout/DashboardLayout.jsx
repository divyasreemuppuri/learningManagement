import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Compass,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PlusCircle,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import courseService from '../../services/courseService';
import ThemeToggle from '../common/ThemeToggle';
import { formatDate, getAssetUrl } from '../../utils/formatters';

const NAV_CONFIG = {
  ADMIN: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Manage Users', icon: Users },
    { to: '/admin/courses', label: 'Manage Courses', icon: BookOpen },
    { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
    { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  ],
  INSTRUCTOR: [
    { to: '/instructor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/instructor/courses', label: 'My Courses', icon: BookOpen },
    { to: '/instructor/courses/create', label: 'Create Course', icon: PlusCircle },
    { to: '/instructor/students', label: 'Enrolled Students', icon: Users },
  ],
  STUDENT: [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/courses', label: 'My Learning', icon: GraduationCap },
    { to: '/courses', label: 'Browse Courses', icon: Compass },
  ],
};

const DashboardLayout = ({ title, subtitle, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    let active = true;
    courseService
      .getAnnouncements()
      .then((res) => {
        if (active) setAnnouncements(res.data?.announcements || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const navItems = NAV_CONFIG[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderNavLinks = (onSelect) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onSelect}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
      <div className="my-4 border-t border-slate-200 dark:border-slate-800" />
      <NavLink
        to="/profile"
        onClick={onSelect}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
            isActive
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
          }`
        }
      >
        <User className="h-4 w-4 shrink-0" />
        <span>Profile & Security</span>
      </NavLink>
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5 dark:border-slate-800">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold text-slate-900 dark:text-white">LearnHub</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                {user?.role}
              </span>
            </div>
          </Link>
        </div>

        {renderNavLinks(() => {})}

        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white dark:bg-slate-900">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
              <span className="text-base font-bold text-slate-900 dark:text-white">LearnHub</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setSidebarOpen(false))}
            <div className="border-t border-slate-200 p-3 dark:border-slate-800">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-slate-900 dark:text-white">{title}</h1>
              {subtitle && (
                <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />

            {/* Announcements / Notification Area */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {announcements.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-600" />
                )}
              </button>

              {notifOpen && (
                <div className="card absolute right-0 mt-2 w-80 p-4 shadow-xl z-50">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Platform Announcements
                    </h3>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                  {announcements.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      No announcements at the moment.
                    </p>
                  ) : (
                    <div className="max-h-72 space-y-2.5 overflow-y-auto">
                      {announcements.slice(0, 5).map((ann) => (
                        <div
                          key={ann._id}
                          className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70"
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {ann.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            {ann.message}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {formatDate(ann.createdAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-2.5 py-1.5 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              {user?.profileImage ? (
                <img
                  src={getAssetUrl(user.profileImage)}
                  alt={user.name}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {user?.name}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">{user?.role}</p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
