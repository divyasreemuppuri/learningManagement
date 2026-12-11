import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Edit,
  FileQuestion,
  Plus,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import quizService from '../../services/quizService';
import courseService from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';

const emptyQuestion = () => ({
  questionText: '',
  options: ['', ''],
  correctAnswer: 0,
  marks: 1,
});

const ManageQuizzes = () => {
  const { courseId } = useParams();
  const toast = useToast();

  const [course, setCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [quizModal, setQuizModal] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(15);
  const [passingPercentage, setPassingPercentage] = useState(60);
  const [maxAttempts, setMaxAttempts] = useState(3);
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [saving, setSaving] = useState(false);

  const [resultsModal, setResultsModal] = useState(null);
  const [resultsLoading, setResultsLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    try {
      const [courseRes, quizRes] = await Promise.all([
        courseService.getCourseById(courseId),
        quizService.getCourseQuizzes(courseId),
      ]);
      setCourse(courseRes.data?.course);
      setQuizzes(quizRes.data?.quizzes || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load quizzes.'));
    } finally {
      setLoading(false);
    }
  }, [courseId, toast]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const openCreate = () => {
    setEditingQuiz(null);
    setTitle('');
    setDescription('');
    setDuration(15);
    setPassingPercentage(60);
    setMaxAttempts(3);
    setQuestions([emptyQuestion()]);
    setQuizModal(true);
  };

  const openEdit = (quiz) => {
    setEditingQuiz(quiz);
    setTitle(quiz.title);
    setDescription(quiz.description || '');
    setDuration(quiz.duration);
    setPassingPercentage(quiz.passingPercentage);
    setMaxAttempts(quiz.maxAttempts);
    setQuestions(
      quiz.questions.map((q) => ({
        questionText: q.questionText,
        options: [...q.options],
        correctAnswer: q.correctAnswer,
        marks: q.marks || 1,
      }))
    );
    setQuizModal(true);
  };

  const updateQuestionField = (qIdx, field, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIdx ? { ...q, [field]: value } : q))
    );
  };

  const updateOption = (qIdx, optIdx, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx) return q;
        const nextOptions = [...q.options];
        nextOptions[optIdx] = value;
        return { ...q, options: nextOptions };
      })
    );
  };

  const addOption = (qIdx) => {
    setQuestions((prev) =>
      prev.map((q, idx) =>
        idx === qIdx && q.options.length < 6 ? { ...q, options: [...q.options, ''] } : q
      )
    );
  };

  const removeOption = (qIdx, optIdx) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx || q.options.length <= 2) return q;
        const nextOptions = q.options.filter((_, oIdx) => oIdx !== optIdx);
        const nextCorrect = q.correctAnswer >= nextOptions.length ? 0 : q.correctAnswer;
        return { ...q, options: nextOptions, correctAnswer: nextCorrect };
      })
    );
  };

  const handleSaveQuiz = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        duration: Number(duration),
        passingPercentage: Number(passingPercentage),
        maxAttempts: Number(maxAttempts),
        questions,
      };
      if (editingQuiz) {
        await quizService.updateQuiz(editingQuiz._id, payload);
        toast.success('Quiz updated.');
      } else {
        await quizService.createQuiz(courseId, payload);
        toast.success('Quiz created.');
      }
      setQuizModal(false);
      await loadQuizzes();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save quiz.'));
    } finally {
      setSaving(false);
    }
  };

  const handleViewResults = async (quizId) => {
    setResultsLoading(true);
    try {
      const res = await quizService.getQuizResults(quizId);
      setResultsModal(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load quiz results.'));
    } finally {
      setResultsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await quizService.deleteQuiz(deleteTarget._id);
      toast.success('Quiz deleted.');
      setDeleteTarget(null);
      await loadQuizzes();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete quiz.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title={course ? `Quizzes: ${course.title}` : 'Manage Quizzes'}
      subtitle="Create assessments, configure attempt rules, and review student submissions"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link to="/instructor/courses" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to Courses
        </Link>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Create Quiz
        </button>
      </div>

      {loading ? (
        <Spinner label="Loading quizzes..." />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="No quizzes created yet"
          description="Add a multiple-choice quiz to assess student comprehension."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              Create First Quiz
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {quizzes.map((quiz) => (
            <div key={quiz._id} className="card flex flex-col justify-between p-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{quiz.title}</h3>
                {quiz.description && (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {quiz.description}
                  </p>
                )}
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                  <span>Questions: <strong>{quiz.questions.length}</strong></span>
                  <span>Duration: <strong>{quiz.duration} min</strong></span>
                  <span>Pass Score: <strong>{quiz.passingPercentage}%</strong></span>
                  <span>Max Attempts: <strong>{quiz.maxAttempts}</strong></span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleViewResults(quiz._id)}
                  className="btn-primary py-1.5 text-xs"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Results ({quiz.attemptCount ?? 0})
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(quiz)}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Edit className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(quiz)}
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

      {/* Quiz Create/Edit Modal */}
      <Modal
        open={quizModal}
        onClose={() => setQuizModal(false)}
        title={editingQuiz ? 'Edit Quiz' : 'Create Quiz'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveQuiz} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Quiz Title *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Duration (minutes)</label>
              <input
                type="number"
                min={1}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Pass %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={passingPercentage}
                  onChange={(e) => setPassingPercentage(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-text">Max Attempts</label>
                <input
                  type="number"
                  min={1}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Questions ({questions.length})
              </h3>
              <button
                type="button"
                onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
                className="btn-secondary py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Question
              </button>
            </div>

            {questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-brand-600">
                    Question {qIdx + 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs">
                      Marks:
                      <input
                        type="number"
                        min={1}
                        value={q.marks}
                        onChange={(e) => updateQuestionField(qIdx, 'marks', Number(e.target.value))}
                        className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </label>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, idx) => idx !== qIdx))
                        }
                        className="text-xs text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <input
                  value={q.questionText}
                  onChange={(e) => updateQuestionField(qIdx, 'questionText', e.target.value)}
                  placeholder="Enter question text..."
                  className="input-field mb-3"
                  required
                />

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qIdx}`}
                        checked={q.correctAnswer === optIdx}
                        onChange={() => updateQuestionField(qIdx, 'correctAnswer', optIdx)}
                        title="Mark as correct answer"
                      />
                      <input
                        value={opt}
                        onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                        placeholder={`Option ${optIdx + 1}`}
                        className="input-field py-1.5"
                        required
                      />
                      {q.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeOption(qIdx, optIdx)}
                          className="text-xs text-slate-400 hover:text-rose-600"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  {q.options.length < 6 && (
                    <button
                      type="button"
                      onClick={() => addOption(qIdx)}
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      + Add Option
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button type="button" onClick={() => setQuizModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Quiz'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Submissions & Results Modal */}
      <Modal
        open={Boolean(resultsModal) || resultsLoading}
        onClose={() => setResultsModal(null)}
        title={resultsModal ? `Submissions: ${resultsModal.quiz.title}` : 'Quiz Submissions'}
        maxWidth="max-w-3xl"
      >
        {resultsLoading ? (
          <Spinner />
        ) : resultsModal ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-4 text-center dark:bg-slate-800">
              <div>
                <p className="text-xs text-slate-500">Total Submissions</p>
                <p className="text-lg font-bold">{resultsModal.summary.totalAttempts}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Average Score</p>
                <p className="text-lg font-bold">{resultsModal.summary.averagePercentage}%</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Pass Rate</p>
                <p className="text-lg font-bold text-emerald-600">
                  {resultsModal.summary.passRate}%
                </p>
              </div>
            </div>

            {resultsModal.attempts.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No student submissions yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5">Student</th>
                      <th className="py-2.5">Attempt</th>
                      <th className="py-2.5">Score</th>
                      <th className="py-2.5">Result</th>
                      <th className="py-2.5">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {resultsModal.attempts.map((att) => (
                      <tr key={att._id}>
                        <td className="py-2.5">
                          <p className="font-semibold">{att.student?.name}</p>
                          <p className="text-xs text-slate-500">{att.student?.email}</p>
                        </td>
                        <td className="py-2.5">#{att.attemptNumber}</td>
                        <td className="py-2.5 font-semibold">
                          {att.score}/{att.totalMarks} ({att.percentage}%)
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              att.passed
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {att.passed ? 'PASSED' : 'FAILED'}
                          </span>
                        </td>
                        <td className="py-2.5 text-xs text-slate-500">
                          {formatDate(att.submittedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Quiz"
        message={`Delete "${deleteTarget?.title}" and all recorded student attempts?`}
        loading={deleting}
      />
    </DashboardLayout>
  );
};

export default ManageQuizzes;
