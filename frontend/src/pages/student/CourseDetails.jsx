import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  FileQuestion,
  Lock,
  PlayCircle,
  Users,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Spinner from '../../components/common/Spinner';
import courseService from '../../services/courseService';
import enrollmentService from '../../services/enrollmentService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  difficultyBadgeClass,
  getAssetUrl,
  getErrorMessage,
} from '../../utils/formatters';

const CourseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState('');

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await courseService.getCourseById(id);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load course details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }

    setEnrolling(true);
    try {
      await enrollmentService.enrollInCourse(id);
      toast.success('Successfully enrolled! Ready to begin learning.');
      await loadCourse();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not complete enrollment.'));
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <div className="py-20">
          <Spinner size="lg" label="Loading course details..." />
        </div>
      </div>
    );
  }

  if (error || !data?.course) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <div className="card p-8">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Course Unavailable
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>
            <Link to="/courses" className="btn-primary mt-6">
              <ArrowLeft className="h-4 w-4" />
              Back to Courses
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { course, sections, quizzes, isEnrolled, enrollment } = data;
  const thumbnailUrl = getAssetUrl(course.thumbnail);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      {/* Header Banner */}
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Link
            to="/courses"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600 dark:text-slate-400"
          >
            <ArrowLeft className="h-4 w-4" />
            All Courses
          </Link>

          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                  {course.category?.name || 'General'}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${difficultyBadgeClass(
                    course.difficulty
                  )}`}
                >
                  {course.difficulty}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
                {course.title}
              </h1>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
                {course.shortDescription}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-sm text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-brand-600" />
                  {course.estimatedDuration}
                </span>
                <span className="flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-brand-600" />
                  {course.lessonCount} Lesson(s)
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-brand-600" />
                  {course.enrollmentCount} Enrolled
                </span>
              </div>

              {/* Instructor Card */}
              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                  {course.instructor?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Instructor: {course.instructor?.name}
                  </p>
                  {course.instructor?.bio && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {course.instructor.bio}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Enroll Action Card */}
            <div className="lg:col-span-4">
              <div className="card overflow-hidden">
                <div className="aspect-video bg-gradient-to-br from-brand-600 to-indigo-700">
                  {thumbnailUrl ? (
                    <img
                      src={thumbnailUrl}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-white">
                      <BookOpen className="h-12 w-12 opacity-90" />
                    </div>
                  )}
                </div>
                <div className="p-6">
                  {isEnrolled ? (
                    <>
                      <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <span>Your Progress</span>
                        <span>{enrollment?.progressPercentage ?? 0}%</span>
                      </div>
                      <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${enrollment?.progressPercentage ?? 0}%` }}
                        />
                      </div>
                      <Link
                        to={`/student/learn/${course._id}`}
                        className="btn-primary w-full py-3"
                      >
                        <PlayCircle className="h-4 w-4" />
                        Continue Learning
                      </Link>
                    </>
                  ) : user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN' ? (
                    <div className="rounded-xl bg-slate-100 p-4 text-center text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Signed in as <strong>{user.role}</strong>. Student enrollment is reserved for student accounts.
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleEnroll}
                        disabled={enrolling}
                        className="btn-primary w-full py-3 text-base"
                      >
                        {enrolling
                          ? 'Enrolling...'
                          : isAuthenticated
                          ? 'Enroll in Course'
                          : 'Sign In to Enroll'}
                      </button>
                      <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
                        Full access to all lessons, resources, and assessments upon enrollment.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Course Body */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <div className="card p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                About This Course
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {course.description}
              </p>
            </div>

            {course.learningObjectives?.length > 0 && (
              <div className="card p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  What You Will Learn
                </h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {course.learningObjectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Syllabus Sections */}
            <div className="card p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Course Curriculum
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {sections.length} section(s) • {course.lessonCount} lesson(s)
              </p>

              {sections.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  Curriculum sections are being prepared by the instructor.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {sections.map((section) => (
                    <div
                      key={section._id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800"
                    >
                      <div className="bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Section {section.order}: {section.title}
                        </h3>
                        {section.description && (
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {section.description}
                          </p>
                        )}
                      </div>
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {section.lessons?.length === 0 ? (
                          <li className="px-4 py-3 text-xs text-slate-400">No lessons yet.</li>
                        ) : (
                          section.lessons?.map((lesson) => (
                            <li
                              key={lesson._id}
                              className="flex items-center justify-between px-4 py-3 text-sm"
                            >
                              <div className="flex items-center gap-2.5">
                                {lesson.isLocked ? (
                                  <Lock className="h-4 w-4 text-slate-400" />
                                ) : (
                                  <PlayCircle className="h-4 w-4 text-brand-600" />
                                )}
                                <span className="text-slate-700 dark:text-slate-200">
                                  {lesson.order}. {lesson.title}
                                </span>
                              </div>
                              <span className="text-xs text-slate-400">
                                {lesson.duration ? `${lesson.duration} min` : 'Reading'}
                              </span>
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-4">
            {course.prerequisites?.length > 0 && (
              <div className="card p-6">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Prerequisites</h3>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
                  {course.prerequisites.map((pre, idx) => (
                    <li key={idx}>{pre}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="card p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Assessments ({quizzes?.length || 0})
              </h3>
              {quizzes?.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  No quizzes attached to this course yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {quizzes.map((q) => (
                    <li
                      key={q._id}
                      className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50"
                    >
                      <FileQuestion className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {q.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {q.questionCount} questions • Pass {q.passingPercentage}% • {q.duration} min
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CourseDetails;
