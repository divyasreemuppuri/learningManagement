import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Edit,
  Eye,
  FileQuestion,
  Globe,
  Layers,
  PlusCircle,
  Trash2,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import courseService from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage, statusBadgeClass } from '../../utils/formatters';

const MyCourses = () => {
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await courseService.getMyInstructorCourses();
      setCourses(res.data?.courses || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load your courses.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleTogglePublish = async (course) => {
    const nextStatus = course.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await courseService.togglePublish(course._id, nextStatus);
      toast.success(`Course ${nextStatus === 'PUBLISHED' ? 'published' : 'unpublished'}.`);
      await loadCourses();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update publish status.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await courseService.deleteCourse(deleteTarget._id);
      toast.success('Course deleted.');
      setDeleteTarget(null);
      await loadCourses();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Cannot delete course.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="My Courses"
      subtitle="Manage your curriculum, sections, lessons, quizzes, and publishing status"
    >
      <div className="mb-6 flex justify-end">
        <Link to="/instructor/courses/create" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          Create Course
        </Link>
      </div>

      {loading ? (
        <Spinner label="Loading your courses..." />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses created yet"
          description="Create your first course and add sections, lessons, and quizzes."
          action={
            <Link to="/instructor/courses/create" className="btn-primary">
              Create Your First Course
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {courses.map((course) => (
            <div key={course._id} className="card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase text-brand-600 dark:text-brand-400">
                      {course.category?.name || 'General'}
                    </span>
                    <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {course.title}
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                      course.status
                    )}`}
                  >
                    {course.status}
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                  {course.shortDescription}
                </p>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span>{course.difficulty}</span>
                  <span>• {course.estimatedDuration}</span>
                  <span>• {course.enrollmentCount ?? 0} enrolled</span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <Link
                  to={`/instructor/courses/${course._id}/lessons`}
                  className="btn-primary py-1.5 text-xs"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Sections & Lessons
                </Link>
                <Link
                  to={`/instructor/courses/${course._id}/quizzes`}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <FileQuestion className="h-3.5 w-3.5" />
                  Quizzes
                </Link>
                <Link
                  to={`/instructor/courses/${course._id}/edit`}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Edit className="h-3.5 w-3.5" />
                  Edit
                </Link>
                <Link
                  to={`/courses/${course._id}`}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </Link>
                <Link
                  to={`/instructor/students?courseId=${course._id}`}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Users className="h-3.5 w-3.5" />
                  Students
                </Link>
                <button
                  type="button"
                  onClick={() => handleTogglePublish(course)}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Globe className="h-3.5 w-3.5" />
                  {course.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(course)}
                  className="btn-danger py-1.5 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Course"
        message={`Delete "${deleteTarget?.title}"? Courses with active student enrollments cannot be deleted and must be unpublished instead.`}
        loading={deleting}
      />
    </DashboardLayout>
  );
};

export default MyCourses;
