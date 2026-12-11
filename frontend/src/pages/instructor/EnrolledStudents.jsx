import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import courseService from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage, statusBadgeClass } from '../../utils/formatters';

const EnrolledStudents = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(searchParams.get('courseId') || '');
  const [students, setStudents] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    courseService
      .getMyInstructorCourses()
      .then((res) => {
        const list = res.data?.courses || [];
        setCourses(list);
        if (!selectedCourseId && list.length > 0) {
          setSelectedCourseId(list[0]._id);
        }
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load courses.')))
      .finally(() => setLoadingCourses(false));
  }, [selectedCourseId, toast]);

  useEffect(() => {
    if (!selectedCourseId) return;
    setLoadingStudents(true);
    courseService
      .getCourseStudents(selectedCourseId)
      .then((res) => setStudents(res.data?.students || []))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load enrolled students.')))
      .finally(() => setLoadingStudents(false));
  }, [selectedCourseId, toast]);

  return (
    <DashboardLayout
      title="Enrolled Students"
      subtitle="Monitor student progress, enrollment dates, and quiz performance"
    >
      {loadingCourses ? (
        <Spinner label="Loading courses..." />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No courses available"
          description="Create a course first to view enrolled students."
        />
      ) : (
        <div className="space-y-6">
          <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Select Course:
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => {
                setSelectedCourseId(e.target.value);
                setSearchParams({ courseId: e.target.value });
              }}
              className="input-field max-w-md"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title} ({c.enrollmentCount ?? 0} enrolled)
                </option>
              ))}
            </select>
          </div>

          {loadingStudents ? (
            <Spinner label="Loading student progress..." />
          ) : students.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No students enrolled yet"
              description="Students who enroll in this course will appear here with their progress."
            />
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                    <tr>
                      <th className="px-5 py-3.5">Student</th>
                      <th className="px-5 py-3.5">Enrolled On</th>
                      <th className="px-5 py-3.5">Course Progress</th>
                      <th className="px-5 py-3.5">Quiz Avg</th>
                      <th className="px-5 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {students.map((row) => (
                      <tr key={row.enrollmentId}>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {row.student?.name}
                          </p>
                          <p className="text-xs text-slate-500">{row.student?.email}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {formatDate(row.enrolledAt)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-brand-600"
                                style={{ width: `${row.progressPercentage}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold">
                              {row.progressPercentage}%
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold">
                          {row.averageQuizScore !== null ? `${row.averageQuizScore}%` : 'No attempts'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                              row.status
                            )}`}
                          >
                            {row.status}
                          </span>
                        </td>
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

export default EnrolledStudents;
