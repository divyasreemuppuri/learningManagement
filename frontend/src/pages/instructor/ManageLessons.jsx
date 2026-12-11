import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit,
  FileText,
  Layers,
  Plus,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Spinner from '../../components/common/Spinner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import courseService from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

const ManageLessons = () => {
  const { courseId } = useParams();
  const toast = useToast();

  const [course, setCourse] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);

  // Section modal state
  const [sectionModal, setSectionModal] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [secTitle, setSecTitle] = useState('');
  const [secDesc, setSecDesc] = useState('');
  const [secOrder, setSecOrder] = useState(1);

  // Lesson modal state
  const [lessonModal, setLessonModal] = useState(false);
  const [targetSectionId, setTargetSectionId] = useState(null);
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonResourceUrl, setLessonResourceUrl] = useState('');
  const [lessonResourceFile, setLessonResourceFile] = useState(null);
  const [lessonDuration, setLessonDuration] = useState(15);
  const [lessonOrder, setLessonOrder] = useState(1);

  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCurriculum = useCallback(async () => {
    setLoading(true);
    try {
      const [courseRes, secRes] = await Promise.all([
        courseService.getCourseById(courseId),
        courseService.getSections(courseId),
      ]);
      setCourse(courseRes.data?.course);
      setSections(secRes.data?.sections || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load curriculum.'));
    } finally {
      setLoading(false);
    }
  }, [courseId, toast]);

  useEffect(() => {
    loadCurriculum();
  }, [loadCurriculum]);

  const openCreateSection = () => {
    setEditingSection(null);
    setSecTitle('');
    setSecDesc('');
    setSecOrder(sections.length + 1);
    setSectionModal(true);
  };

  const openEditSection = (sec) => {
    setEditingSection(sec);
    setSecTitle(sec.title);
    setSecDesc(sec.description || '');
    setSecOrder(sec.order);
    setSectionModal(true);
  };

  const handleSaveSection = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingSection) {
        await courseService.updateSection(editingSection._id, {
          title: secTitle,
          description: secDesc,
          order: Number(secOrder),
        });
        toast.success('Section updated.');
      } else {
        await courseService.createSection(courseId, {
          title: secTitle,
          description: secDesc,
          order: Number(secOrder),
        });
        toast.success('Section created.');
      }
      setSectionModal(false);
      await loadCurriculum();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save section.'));
    } finally {
      setSaving(false);
    }
  };

  const openCreateLesson = (sec) => {
    setEditingLesson(null);
    setTargetSectionId(sec._id);
    setLessonTitle('');
    setLessonContent('');
    setLessonVideoUrl('');
    setLessonResourceUrl('');
    setLessonResourceFile(null);
    setLessonDuration(15);
    setLessonOrder((sec.lessons?.length || 0) + 1);
    setLessonModal(true);
  };

  const openEditLesson = (lesson) => {
    setEditingLesson(lesson);
    setTargetSectionId(lesson.section);
    setLessonTitle(lesson.title);
    setLessonContent(lesson.content || '');
    setLessonVideoUrl(lesson.videoUrl || '');
    setLessonResourceUrl(lesson.resourceUrl || '');
    setLessonResourceFile(null);
    setLessonDuration(lesson.duration || 0);
    setLessonOrder(lesson.order);
    setLessonModal(true);
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', lessonTitle);
      formData.append('content', lessonContent);
      formData.append('videoUrl', lessonVideoUrl);
      formData.append('resourceUrl', lessonResourceUrl);
      formData.append('duration', String(Number(lessonDuration) || 0));
      formData.append('order', String(Number(lessonOrder) || 1));
      if (lessonResourceFile) {
        formData.append('resource', lessonResourceFile);
      }

      if (editingLesson) {
        await courseService.updateLesson(editingLesson._id, formData);
        toast.success('Lesson updated.');
      } else {
        await courseService.createLesson(targetSectionId, formData);
        toast.success('Lesson added.');
      }
      setLessonModal(false);
      await loadCurriculum();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save lesson.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'SECTION') {
        await courseService.deleteSection(deleteTarget.item._id);
        toast.success('Section deleted.');
      } else {
        await courseService.deleteLesson(deleteTarget.item._id);
        toast.success('Lesson deleted.');
      }
      setDeleteTarget(null);
      await loadCurriculum();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Delete failed.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title={course ? `Curriculum: ${course.title}` : 'Manage Lessons'}
      subtitle="Organize course sections, lessons, video links, and downloadable resources"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link to="/instructor/courses" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to Courses
        </Link>
        <button type="button" onClick={openCreateSection} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Section
        </button>
      </div>

      {loading ? (
        <Spinner label="Loading curriculum..." />
      ) : sections.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No sections added yet"
          description="Create your first section, then add lessons with text, video links, or downloadable files."
          action={
            <button type="button" onClick={openCreateSection} className="btn-primary">
              Add First Section
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {sections.map((section) => (
            <div key={section._id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/60">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Section {section.order}: {section.title}
                  </h2>
                  {section.description && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {section.description}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCreateLesson(section)}
                    className="btn-primary py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Lesson
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditSection(section)}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        type: 'SECTION',
                        item: section,
                        message: `Delete section "${section.title}" and all its lessons?`,
                      })
                    }
                    className="btn-danger py-1.5 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {section.lessons?.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">
                  No lessons in this section yet. Click &ldquo;Add Lesson&rdquo; to create one.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {section.lessons.map((lesson) => (
                    <li
                      key={lesson._id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {lesson.order}. {lesson.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span>{lesson.duration} min</span>
                          {lesson.videoUrl && (
                            <span className="inline-flex items-center gap-1 text-brand-600">
                              <Video className="h-3 w-3" /> Video
                            </span>
                          )}
                          {lesson.resourceUrl && (
                            <span className="inline-flex items-center gap-1 text-emerald-600">
                              <FileText className="h-3 w-3" /> Resource
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEditLesson(lesson)}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          <Edit className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              type: 'LESSON',
                              item: lesson,
                              message: `Delete lesson "${lesson.title}"?`,
                            })
                          }
                          className="btn-danger py-1.5 text-xs"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Section Modal */}
      <Modal
        open={sectionModal}
        onClose={() => setSectionModal(false)}
        title={editingSection ? 'Edit Section' : 'Create Section'}
      >
        <form onSubmit={handleSaveSection} className="space-y-4">
          <div>
            <label className="label-text">Section Title *</label>
            <input
              value={secTitle}
              onChange={(e) => setSecTitle(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={2}
              value={secDesc}
              onChange={(e) => setSecDesc(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Order</label>
            <input
              type="number"
              min={1}
              value={secOrder}
              onChange={(e) => setSecOrder(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSectionModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Section'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Lesson Modal */}
      <Modal
        open={lessonModal}
        onClose={() => setLessonModal(false)}
        title={editingLesson ? 'Edit Lesson' : 'Add Lesson'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveLesson} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label-text">Lesson Title *</label>
              <input
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Order *</label>
              <input
                type="number"
                min={1}
                value={lessonOrder}
                onChange={(e) => setLessonOrder(e.target.value)}
                className="input-field"
                required
              />
            </div>
          </div>

          <div>
            <label className="label-text">Lesson Content (Text / Notes)</label>
            <textarea
              rows={5}
              value={lessonContent}
              onChange={(e) => setLessonContent(e.target.value)}
              placeholder="Write detailed lesson notes, explanations, and code examples..."
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Video URL (Optional)</label>
              <input
                type="url"
                value={lessonVideoUrl}
                onChange={(e) => setLessonVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Duration (minutes)</label>
              <input
                type="number"
                min={0}
                value={lessonDuration}
                onChange={(e) => setLessonDuration(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Resource URL (Optional)</label>
              <input
                value={lessonResourceUrl}
                onChange={(e) => setLessonResourceUrl(e.target.value)}
                placeholder="https://... or uploaded file path"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Or Upload Resource File (PDF/TXT/Image)</label>
              <label className="btn-secondary w-full cursor-pointer">
                <Upload className="h-4 w-4" />
                {lessonResourceFile ? lessonResourceFile.name : 'Choose File'}
                <input
                  type="file"
                  accept=".pdf,.txt,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(e) => setLessonResourceFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setLessonModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Lesson'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Confirm Deletion"
        message={deleteTarget?.message}
        loading={deleting}
      />
    </DashboardLayout>
  );
};

export default ManageLessons;
