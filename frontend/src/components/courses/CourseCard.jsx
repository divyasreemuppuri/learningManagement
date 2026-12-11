import { Link } from 'react-router-dom';
import { BookOpen, Clock, Users } from 'lucide-react';
import { difficultyBadgeClass, getAssetUrl, statusBadgeClass } from '../../utils/formatters';

const CourseCard = ({ course, showStatus = false, footerAction }) => {
  const thumbnailUrl = getAssetUrl(course.thumbnail);

  return (
    <div className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/courses/${course._id}`} className="relative block aspect-video overflow-hidden bg-gradient-to-br from-brand-600 via-indigo-600 to-violet-600">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={course.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-white/90">
            <BookOpen className="mb-2 h-10 w-10 opacity-90" />
            <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
              {course.category?.name || 'LearnHub Course'}
            </span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm ${difficultyBadgeClass(
              course.difficulty
            )}`}
          >
            {course.difficulty}
          </span>
          {showStatus && course.status && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm ${statusBadgeClass(
                course.status
              )}`}
            >
              {course.status}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">
          {course.category?.name || 'General'}
        </div>

        <Link
          to={`/courses/${course._id}`}
          className="line-clamp-2 text-base font-bold text-slate-900 transition hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
        >
          {course.title}
        </Link>

        <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-400">
          {course.shortDescription}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="truncate font-medium text-slate-700 dark:text-slate-300">
            {course.instructor?.name || 'LearnHub Instructor'}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {course.estimatedDuration}
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {course.enrollmentCount ?? 0}
            </span>
          </div>
        </div>

        {footerAction && <div className="mt-4">{footerAction}</div>}
      </div>
    </div>
  );
};

export default CourseCard;
