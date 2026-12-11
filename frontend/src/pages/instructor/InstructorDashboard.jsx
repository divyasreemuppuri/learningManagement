import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ClipboardList, Globe, PlusCircle, Users } from 'lucide-react';
import {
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
import enrollmentService from '../../services/enrollmentService';
import { formatDate, statusBadgeClass } from '../../utils/formatters';

const InstructorDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    enrollmentService
      .getInstructorDashboard()
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Instructor Dashboard"
      subtitle="Course performance, student enrollments, and assessment metrics"
    >
      {loading ? (
        <Spinner label="Loading instructor workspace..." />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Overview</h2>
            <Link to="/instructor/courses/create" className="btn-primary">
              <PlusCircle className="h-4 w-4" />
              Create New Course
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Courses Created"
              value={data?.stats?.totalCourses ?? 0}
              icon={BookOpen}
              accent="brand"
            />
            <StatCard
              title="Published Courses"
              value={data?.stats?.publishedCourses ?? 0}
              icon={Globe}
              accent="emerald"
            />
            <StatCard
              title="Enrolled Students"
              value={data?.stats?.totalEnrolledStudents ?? 0}
              icon={Users}
              accent="violet"
            />
            <StatCard
              title="Pending Assessments"
              value={data?.stats?.pendingAssessments ?? 0}
              subtitle={`${data?.stats?.totalQuizzes ?? 0} active quiz(zes)`}
              icon={ClipboardList}
              accent="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card p-6 lg:col-span-7">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Course Performance Overview
              </h3>
              <p className="mb-4 text-xs text-slate-500">
                Enrollments and average completion percentage per course
              </p>
              {data?.coursePerformance?.length ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.coursePerformance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="enrollmentCount" name="Enrollments" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="averageProgress" name="Avg Progress %" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-slate-500">
                  Create and publish courses to view performance charts.
                </p>
              )}
            </div>

            <div className="card p-6 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Recent Enrollments
                </h3>
                <Link to="/instructor/students" className="text-xs font-semibold text-brand-600 hover:underline">
                  View All
                </Link>
              </div>
              {data?.recentEnrollments?.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No student enrollments yet.</p>
              ) : (
                <div className="space-y-3">
                  {(data?.recentEnrollments || []).map((enr) => (
                    <div
                      key={enr._id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {enr.student?.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {enr.course?.title} • {formatDate(enr.enrolledAt)}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-bold text-brand-600">
                        {enr.progressPercentage}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Course Table Summary */}
          {data?.coursePerformance?.length > 0 && (
            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Course Breakdown
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60">
                    <tr>
                      <th className="px-5 py-3">Course</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Lessons</th>
                      <th className="px-5 py-3">Quizzes</th>
                      <th className="px-5 py-3">Enrollments</th>
                      <th className="px-5 py-3">Avg Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.coursePerformance.map((cp) => (
                      <tr key={cp._id}>
                        <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                          {cp.title}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                              cp.status
                            )}`}
                          >
                            {cp.status}
                          </span>
                        </td>
                        <td className="px-5 py-3">{cp.lessonCount}</td>
                        <td className="px-5 py-3">{cp.quizCount}</td>
                        <td className="px-5 py-3">{cp.enrollmentCount}</td>
                        <td className="px-5 py-3 font-semibold">{cp.averageProgress}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};

export default InstructorDashboard;
