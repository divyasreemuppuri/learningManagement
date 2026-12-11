import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import quizService from '../../services/quizService';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';

const QuizResults = () => {
  const { quizId } = useParams();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [selectedAttemptIdx, setSelectedAttemptIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    quizService
      .getQuizResults(quizId)
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load quiz results.')))
      .finally(() => setLoading(false));
  }, [quizId, toast]);

  if (loading) {
    return (
      <DashboardLayout title="Quiz Results">
        <Spinner label="Loading your attempt history..." />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout title="Quiz Results">
        <div className="card p-6 text-center">
          <p className="text-sm text-slate-500">Results unavailable.</p>
        </div>
      </DashboardLayout>
    );
  }

  const { quiz, attempts, attemptsRemaining } = data;
  const activeAttempt = attempts[selectedAttemptIdx] || null;

  return (
    <DashboardLayout
      title={`Results: ${quiz.title}`}
      subtitle={`${quiz.course?.title || 'Course'} • Passing threshold: ${quiz.passingPercentage}%`}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to={`/student/learn/${quiz.course?._id}`} className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Course
          </Link>
          {attemptsRemaining > 0 && (
            <Link to={`/student/quizzes/${quizId}`} className="btn-primary">
              <RotateCcw className="h-4 w-4" />
              Retake Quiz ({attemptsRemaining} left)
            </Link>
          )}
        </div>

        {attempts.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              You have not attempted this quiz yet.
            </p>
            <Link to={`/student/quizzes/${quizId}`} className="btn-primary mt-4">
              Start Quiz
            </Link>
          </div>
        ) : (
          <>
            {/* Attempt History Selector */}
            <div className="card p-5">
              <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
                Attempt History ({attempts.length})
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {attempts.map((att, idx) => (
                  <button
                    key={att._id}
                    type="button"
                    onClick={() => setSelectedAttemptIdx(idx)}
                    className={`rounded-xl border px-4 py-2 text-left text-xs transition ${
                      selectedAttemptIdx === idx
                        ? 'border-brand-600 bg-brand-50 text-brand-900 dark:border-brand-400 dark:bg-brand-950/60 dark:text-brand-100'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-bold">
                      Attempt #{att.attemptNumber} — {att.percentage}%
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-75">
                      {att.passed ? 'PASSED' : 'FAILED'} • {formatDate(att.submittedAt)}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {activeAttempt && (
              <>
                <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Attempt #{activeAttempt.attemptNumber} Summary
                    </p>
                    <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
                      {activeAttempt.score} / {activeAttempt.totalMarks}{' '}
                      <span className="text-lg font-semibold text-slate-500">
                        ({activeAttempt.percentage}%)
                      </span>
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold ${
                      activeAttempt.passed
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}
                  >
                    {activeAttempt.passed ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Passed
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        Not Passed
                      </>
                    )}
                  </span>
                </div>

                {/* Question-by-question answer review */}
                <div className="space-y-4">
                  {activeAttempt.breakdown.map((item, idx) => (
                    <div key={item.questionId} className="card p-6">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase text-slate-500">
                          Question {idx + 1}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            item.isCorrect ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {item.isCorrect ? 'Correct' : 'Incorrect'}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {item.questionText}
                      </p>

                      <div className="mt-3 space-y-2">
                        {item.options.map((opt, optIdx) => {
                          const isCorrectOpt = item.correctAnswer === optIdx;
                          const isSelectedOpt = item.selectedOption === optIdx;

                          let style =
                            'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300';
                          if (isCorrectOpt) {
                            style =
                              'border-emerald-500 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200';
                          } else if (isSelectedOpt && !isCorrectOpt) {
                            style =
                              'border-rose-500 bg-rose-50/70 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200';
                          }

                          return (
                            <div
                              key={optIdx}
                              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${style}`}
                            >
                              <span>{opt}</span>
                              <span className="font-semibold">
                                {isCorrectOpt
                                  ? 'Correct Answer'
                                  : isSelectedOpt
                                  ? 'Your Answer'
                                  : ''}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default QuizResults;
