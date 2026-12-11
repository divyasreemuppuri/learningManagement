import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Send } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import quizService from '../../services/quizService';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

const QuizPage = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [quiz, setQuiz] = useState(null);
  const [attemptsRemaining, setAttemptsRemaining] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    quizService
      .getQuizById(quizId)
      .then((res) => {
        setQuiz(res.data.quiz);
        setAttemptsRemaining(res.data.attemptsRemaining ?? 0);
        setSecondsLeft((res.data.quiz.duration || 15) * 60);
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load quiz.')))
      .finally(() => setLoading(false));
  }, [quizId, toast]);

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0 || attemptsRemaining <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, attemptsRemaining]);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const answerList = Object.entries(answers).map(([questionId, selectedOption]) => ({
      questionId,
      selectedOption,
    }));

    if (answerList.length === 0) {
      toast.error('Please select at least one answer before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await quizService.submitQuiz(quizId, answerList);
      toast.success(res.message || 'Quiz submitted!');
      navigate(`/student/quizzes/${quizId}/results`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit quiz.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Quiz">
        <Spinner label="Loading assessment..." />
      </DashboardLayout>
    );
  }

  if (!quiz) {
    return (
      <DashboardLayout title="Quiz Unavailable">
        <div className="card p-6 text-center">
          <p className="text-sm text-slate-500">Could not load this quiz.</p>
          <Link to="/student/courses" className="btn-primary mt-4">
            Back to My Courses
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={quiz.title}
      subtitle={`${quiz.course?.title || 'Course Assessment'} • Pass score: ${quiz.passingPercentage}%`}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
          <Link to={`/student/learn/${quiz.course?._id}`} className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Course
          </Link>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <span className="text-slate-600 dark:text-slate-300">
              Attempts left: {attemptsRemaining}
            </span>
            {secondsLeft !== null && attemptsRemaining > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-1.5 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                <Clock className="h-4 w-4" />
                {formatTimer(secondsLeft)}
              </span>
            )}
          </div>
        </div>

        {attemptsRemaining <= 0 ? (
          <div className="card p-8 text-center">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Maximum Attempts Reached
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              You have used all {quiz.maxAttempts} attempt(s) for this quiz.
            </p>
            <Link to={`/student/quizzes/${quizId}/results`} className="btn-primary mt-5">
              View Your Results
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {quiz.questions.map((q, qIdx) => (
              <div key={q._id} className="card p-6">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-brand-600">
                    Question {qIdx + 1} of {quiz.questions.length}
                  </span>
                  <span className="text-xs text-slate-500">{q.marks} mark(s)</span>
                </div>

                <p className="text-base font-semibold text-slate-900 dark:text-white">
                  {q.questionText}
                </p>

                <div className="mt-4 space-y-2.5">
                  {q.options.map((opt, optIdx) => {
                    const checked = answers[q._id] === optIdx;
                    return (
                      <label
                        key={optIdx}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition ${
                          checked
                            ? 'border-brand-600 bg-brand-50/70 font-medium text-brand-900 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-100'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q-${q._id}`}
                          checked={checked}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [q._id]: optIdx }))
                          }
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex justify-end">
              <button type="submit" disabled={submitting} className="btn-primary px-6 py-3">
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Quiz'}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};

export default QuizPage;
