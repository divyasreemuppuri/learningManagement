import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  PlayCircle,
  TrendingUp,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import enrollmentService from '../../services/enrollmentService';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/formatters';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    enrollmentService
      .getStudentDashboard()
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Learner'}!`}
      subtitle="Track your courses, resume recent lessons, and stay on top of quizzes"
    >
      {loading ? (
        <Spinner label="Loading your learning dashboard..." />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Enrolled Courses"
              value={data?.stats?.totalEnrolled ?? 0}
              icon={BookOpen}
              accent="brand"
            />
            <StatCard
              title="Completed Courses"
              value={data?.stats?.completedCourses ?? 0}
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              title="In Progress"
              value={data?.stats?.inProgressCourses ?? 0}
              icon={PlayCircle}
              accent="amber"
            />
            <StatCard
              title="Overall Progress"
              value={`${data?.stats?.overallProgress ?? 0}%`}
              subtitle={`${data?.stats?.quizzesPassed ?? 0} quiz(zes) passed`}
              icon={TrendingUp}
              accent="violet"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Recently Accessed Courses */}
            <div className="space-y-4 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Recently Accessed Courses
                </h2>
                <Link
                  to="/student/courses"
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  View All
                </Link>
              </div>

              {data?.recentCourses?.length === 0 ? (
                <EmptyState
                  icon={Compass}
                  title="Start your learning journey"
                  description="You haven't enrolled in any courses yet. Browse our catalog to enroll."
                  action={
                    <Link to="/courses" className="btn-primary">
                      Browse Courses
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {data.recentCourses.map((enr) => (
                    <div key={enr._id} className="card flex flex-col justify-between p-5">
                      <div>
                        <span className="text-xs font-semibold uppercase text-brand-600 dark:text-brand-400">
                          {enr.course?.category?.name || 'Course'}
                        </span>
                        <h3 className="mt-1 line-clamp-1 text-base font-bold text-slate-900 dark:text-white">
                          {enr.course?.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          {enr.lastAccessedLesson
                            ? `Last lesson: ${enr.lastAccessedLesson.title}`
                            : 'Ready to start first lesson'}
                        </p>
                      </div>

                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                          <span>Progress</span>
                          <span>{enr.progressPercentage}%</span>
                        </div>
                        <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-brand-600 transition-all"
                            style={{ width: `${enr.progressPercentage}%` }}
                          />
                        </div>
                        <Link
                          to={`/student/learn/${enr.course?._id}`}
                          className="btn-primary w-full py-2 text-xs"
                        >
                          <PlayCircle className="h-4 w-4" />
                          {enr.progressPercentage > 0 ? 'Resume Learning' : 'Start Course'}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Learning Activities & Announcements */}
            <div className="space-y-6 lg:col-span-4">
              <div className="card p-5">
                <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <Award className="h-4 w-4 text-brand-600" />
                  Upcoming Activities
                </h2>
                {data?.upcomingActivities?.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    All caught up! Browse more courses to keep learning.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.upcomingActivities.map((act, idx) => (
                      <Link
                        key={idx}
                        to={act.link}
                        className="block rounded-xl bg-slate-50 p-3 transition hover:bg-brand-50 dark:bg-slate-800/60 dark:hover:bg-slate-800"
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {act.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{act.subtitle}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="card p-5">
                <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
                  Announcements
                </h2>
                {data?.announcements?.length === 0 ? (
                  <p className="text-xs text-slate-500">No new announcements.</p>
                ) : (
                  <div className="space-y-3">
                    {data.announcements.map((ann) => (
                      <div
                        key={ann._id}
                        className="border-b border-slate-100 pb-2.5 last:border-0 last:pb-0 dark:border-slate-800"
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {ann.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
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
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentDashboard;
