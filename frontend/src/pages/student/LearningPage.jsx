import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileQuestion,
  PlayCircle,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import enrollmentService from '../../services/enrollmentService';
import courseService from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { getAssetUrl, getErrorMessage } from '../../utils/formatters';

const toYouTubeEmbed = (url) => {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
};

const LearningPage = () => {
  const { courseId } = useParams();
  const toast = useToast();

  const [progressData, setProgressData] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [toggling, setToggling] = useState(false);

  const selectLesson = useCallback(async (lessonId) => {
    setLessonLoading(true);
    try {
      const res = await courseService.getLessonById(lessonId);
      setActiveLesson(res.data?.lesson);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load lesson.'));
    } finally {
      setLessonLoading(false);
    }
  }, [toast]);

  const loadProgress = useCallback(
    async (preserveActiveId = null) => {
      try {
        const res = await enrollmentService.getCourseProgress(courseId);
        const data = res.data;
        setProgressData(data);

        const allLessons = (data.sections || []).flatMap((s) => s.lessons || []);
        if (allLessons.length > 0) {
          const targetId =
            preserveActiveId ||
            data.enrollment?.lastAccessedLesson ||
            allLessons[0]._id;
          const matched = allLessons.find((l) => l._id === targetId) || allLessons[0];
          await selectLesson(matched._id);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'You must be enrolled to access this course.'));
      } finally {
        setLoading(false);
      }
    },
    [courseId, selectLesson, toast]
  );

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const handleToggleComplete = async () => {
    if (!activeLesson || !progressData) return;
    setToggling(true);
    const completedIds = new Set(
      (progressData.enrollment?.completedLessons || []).map((id) => String(id))
    );
    const currentlyDone = completedIds.has(activeLesson._id);

    try {
      const res = await enrollmentService.markLessonComplete(activeLesson._id, !currentlyDone);
      const updatedEnrollment = res.data.enrollment;

      setProgressData((prev) => {
        if (!prev) return prev;
        const nextSet = new Set(updatedEnrollment.completedLessons.map(String));
        return {
          ...prev,
          enrollment: updatedEnrollment,
          completedCount: updatedEnrollment.completedLessons.length,
          sections: prev.sections.map((sec) => ({
            ...sec,
            lessons: sec.lessons.map((l) => ({
              ...l,
              isCompleted: nextSet.has(l._id),
            })),
          })),
        };
      });

      toast.success(
        !currentlyDone ? 'Lesson marked as completed!' : 'Lesson marked as incomplete.'
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update lesson completion.'));
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Course Player">
        <Spinner size="lg" label="Loading course curriculum..." />
      </DashboardLayout>
    );
  }

  if (!progressData) {
    return (
      <DashboardLayout title="Course Access Restricted">
        <div className="card p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Please enroll in this course before viewing lessons.
          </p>
          <Link to={`/courses/${courseId}`} className="btn-primary mt-4">
            Go to Course Details
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const { course, enrollment, sections, quizzes, totalLessons, completedCount } = progressData;
  const completedSet = new Set((enrollment.completedLessons || []).map(String));
  const isLessonCompleted = activeLesson ? completedSet.has(activeLesson._id) : false;
  const embedUrl = toYouTubeEmbed(activeLesson?.videoUrl);
  const resourceHref = activeLesson?.resourceUrl ? getAssetUrl(activeLesson.resourceUrl) : '';

  return (
    <DashboardLayout
      title={course.title}
      subtitle={`${completedCount} of ${totalLessons} lessons completed (${enrollment.progressPercentage}%)`}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link to="/student/courses" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          My Learning
        </Link>
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-40 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${enrollment.progressPercentage}%` }}
            />
          </div>
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {enrollment.progressPercentage}%
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Curriculum & Quizzes Sidebar */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="card overflow-hidden">
            <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Course Content
              </h2>
            </div>
            <div className="max-h-[55vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {sections.map((section) => (
                <div key={section._id} className="p-3">
                  <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Section {section.order}: {section.title}
                  </p>
                  <div className="space-y-1">
                    {section.lessons.map((lesson) => {
                      const active = activeLesson?._id === lesson._id;
                      const done = completedSet.has(lesson._id);
                      return (
                        <button
                          key={lesson._id}
                          type="button"
                          onClick={() => selectLesson(lesson._id)}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition ${
                            active
                              ? 'bg-brand-600 text-white'
                              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${
                                active ? 'text-white' : 'text-emerald-500'
                              }`}
                            />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 opacity-60" />
                          )}
                          <span className="flex-1 truncate font-medium">
                            {lesson.order}. {lesson.title}
                          </span>
                          <span className="opacity-75">{lesson.duration}m</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quizzes Panel */}
          <div className="card p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <FileQuestion className="h-4 w-4 text-brand-600" />
              Course Quizzes ({quizzes.length})
            </h2>
            {quizzes.length === 0 ? (
              <p className="text-xs text-slate-500">No quizzes in this course yet.</p>
            ) : (
              <div className="space-y-2.5">
                {quizzes.map((q) => (
                  <div
                    key={q._id}
                    className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{q.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {q.questionCount} questions • Pass {q.passingPercentage}% •{' '}
                      {q.attemptsRemaining} attempt(s) left
                    </p>
                    <div className="mt-2.5 flex gap-2">
                      {q.attemptsRemaining > 0 && (
                        <Link
                          to={`/student/quizzes/${q._id}`}
                          className="btn-primary py-1 text-xs"
                        >
                          Attempt Quiz
                        </Link>
                      )}
                      {q.attemptsUsed > 0 && (
                        <Link
                          to={`/student/quizzes/${q._id}/results`}
                          className="btn-secondary py-1 text-xs"
                        >
                          View Results
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Active Lesson Content */}
        <section className="lg:col-span-8">
          <div className="card p-6 sm:p-8">
            {lessonLoading ? (
              <Spinner label="Loading lesson..." />
            ) : !activeLesson ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Select a lesson from the sidebar to begin, or check back once the instructor adds lessons.
              </p>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <span className="text-xs font-semibold uppercase text-brand-600 dark:text-brand-400">
                      {activeLesson.section?.title || 'Lesson'}
                    </span>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                      {activeLesson.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleComplete}
                    disabled={toggling}
                    className={isLessonCompleted ? 'btn-secondary' : 'btn-primary'}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 ${isLessonCompleted ? 'text-emerald-500' : ''}`}
                    />
                    {toggling
                      ? 'Updating...'
                      : isLessonCompleted
                      ? 'Completed ✓'
                      : 'Mark as Completed'}
                  </button>
                </div>

                {/* Video Player or External Video Link */}
                {activeLesson.videoUrl && (
                  <div>
                    {embedUrl ? (
                      <div className="aspect-video overflow-hidden rounded-2xl bg-slate-900">
                        <iframe
                          src={embedUrl}
                          title={activeLesson.title}
                          className="h-full w-full"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <a
                        href={activeLesson.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-300"
                      >
                        <span className="flex items-center gap-2">
                          <PlayCircle className="h-5 w-5" />
                          Open Lesson Video
                        </span>
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                )}

                {/* Lesson Text Content */}
                <div className="prose prose-slate max-w-none dark:prose-invert">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {activeLesson.content || 'No written notes for this lesson.'}
                  </p>
                </div>

                {/* Downloadable Resource */}
                {resourceHref && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          Learning Resource
                        </p>
                        <p className="text-xs text-slate-500">
                          Supplementary reading or downloadable file
                        </p>
                      </div>
                      <a
                        href={resourceHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="btn-secondary py-2 text-xs"
                      >
                        <Download className="h-4 w-4" />
                        Open / Download
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

export default LearningPage;
