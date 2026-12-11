import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Users,
  UserCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import Spinner from '../../components/common/Spinner';
import adminService from '../../services/adminService';
import { formatDate, statusBadgeClass } from '../../utils/formatters';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboard()
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Platform analytics, registrations, courses, and enrollments"
    >
      {loading ? (
        <Spinner label="Loading platform analytics..." />
      ) : (
        <div className="space-y-6">
          {/* KPI Stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="Total Students"
              value={data?.stats?.totalStudents ?? 0}
              icon={GraduationCap}
              accent="brand"
            />
            <StatCard
              title="Total Instructors"
              value={data?.stats?.totalInstructors ?? 0}
              subtitle={`${data?.stats?.pendingInstructors ?? 0} pending approval`}
              icon={UserCheck}
              accent="amber"
            />
            <StatCard
              title="Total Courses"
              value={data?.stats?.totalCourses ?? 0}
              subtitle={`${data?.stats?.activeCourses ?? 0} published & active`}
              icon={BookOpen}
              accent="violet"
            />
            <StatCard
              title="Active Courses"
              value={data?.stats?.activeCourses ?? 0}
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              title="Total Enrollments"
              value={data?.stats?.totalEnrollments ?? 0}
              icon={Users}
              accent="brand"
            />
            <StatCard
              title="Pending Instructor Approvals"
              value={data?.stats?.pendingInstructors ?? 0}
              subtitle="Review in Manage Users"
              icon={Clock}
              accent="amber"
            />
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Monthly Enrollment Trends
              </h2>
              <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                Trailing 6 months of student enrollments
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.enrollmentTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="enrollments"
                      stroke="#4f46e5"
                      fill="#6366f1"
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Enrollments by Category
              </h2>
              <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                Course demand across subject categories
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.categoryDistribution || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="enrollments" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Registrations & Course Activity */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Recent Registrations
                </h2>
                <Link to="/admin/users" className="text-xs font-semibold text-brand-600 hover:underline">
                  Manage Users
                </Link>
              </div>
              <div className="space-y-3">
                {(data?.recentRegistrations || []).map((u) => (
                  <div
                    key={u._id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {u.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                        {u.role}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
                          u.status
                        )}`}
                      >
                        {u.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Recent Course Activity
                </h2>
                <Link to="/admin/courses" className="text-xs font-semibold text-brand-600 hover:underline">
                  View All Courses
                </Link>
              </div>
              <div className="space-y-3">
                {(data?.recentCourseActivity || []).map((c) => (
                  <div
                    key={c._id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {c.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {c.instructor?.name || 'Instructor'} • Updated {formatDate(c.updatedAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
                        c.status
                      )}`}
                    >
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminDashboard;
