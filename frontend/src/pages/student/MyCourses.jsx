import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Compass, GraduationCap, PlayCircle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import enrollmentService from '../../services/enrollmentService';
import { formatDate, getAssetUrl, statusBadgeClass } from '../../utils/formatters';

const MyCourses = () => {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    enrollmentService
      .getMyCourses()
      .then((res) => setEnrollments(res.data?.enrollments || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = enrollments.filter((enr) => {
    if (!enr.course) return false;
    if (filter === 'ACTIVE') return enr.status !== 'COMPLETED';
    if (filter === 'COMPLETED') return enr.status === 'COMPLETED';
    return true;
  });

  return (
    <DashboardLayout
      title="My Learning"
      subtitle="Continue your enrolled courses and review completed milestones"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          {['ALL', 'ACTIVE', 'COMPLETED'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                filter === tab
                  ? 'bg-brand-600 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800'
              }`}
            >
              {tab === 'ALL' ? 'All Courses' : tab === 'ACTIVE' ? 'In Progress' : 'Completed'}
            </button>
          ))}
        </div>
        <Link to="/courses" className="btn-secondary">
          <Compass className="h-4 w-4" />
          Browse More Courses
        </Link>
      </div>

      {loading ? (
        <Spinner label="Loading your enrolled courses..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No courses in this view"
          description="Enroll in a published course to start tracking your progress."
          action={
            <Link to="/courses" className="btn-primary">
              Browse Courses
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((enr) => {
            const thumb = getAssetUrl(enr.course?.thumbnail);
            return (
              <div key={enr._id} className="card flex flex-col overflow-hidden">
                <div className="relative aspect-video bg-gradient-to-br from-brand-600 to-indigo-700">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={enr.course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-white">
                      <GraduationCap className="h-10 w-10 opacity-90" />
                    </div>
                  )}
                  <span
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                      enr.status
                    )}`}
                  >
                    {enr.status}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <span className="text-xs font-semibold uppercase text-brand-600 dark:text-brand-400">
                    {enr.course?.category?.name || 'Course'}
                  </span>
                  <h3 className="mt-1 line-clamp-2 text-base font-bold text-slate-900 dark:text-white">
                    {enr.course.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Instructor: {enr.course?.instructor?.name} • Enrolled {formatDate(enr.enrolledAt)}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                      <span>Completion</span>
                      <span>{enr.progressPercentage}%</span>
                    </div>
                    <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          enr.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-brand-600'
                        }`}
                        style={{ width: `${enr.progressPercentage}%` }}
                      />
                    </div>
                    <Link
                      to={`/student/learn/${enr.course._id}`}
                      className="btn-primary w-full py-2 text-xs"
                    >
                      {enr.status === 'COMPLETED' ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Review Course
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-4 w-4" />
                          Continue Learning
                        </>
                      )}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

export default MyCourses;
