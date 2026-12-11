import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ImagePlus, Save } from 'lucide-react';
import courseService from '../../services/courseService';
import { useToast } from '../../context/ToastContext';
import { getAssetUrl, getErrorMessage } from '../../utils/formatters';

const CourseForm = ({ initialCourse = null, backPath = '/instructor/courses' }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: initialCourse?.title || '',
      shortDescription: initialCourse?.shortDescription || '',
      description: initialCourse?.description || '',
      category: initialCourse?.category?._id || initialCourse?.category || '',
      difficulty: initialCourse?.difficulty || 'BEGINNER',
      estimatedDuration: initialCourse?.estimatedDuration || '',
      status: initialCourse?.status || 'DRAFT',
      learningObjectives: (initialCourse?.learningObjectives || []).join('\n'),
      prerequisites: (initialCourse?.prerequisites || []).join('\n'),
    },
  });

  useEffect(() => {
    courseService
      .getCategories()
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {});
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnailFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('shortDescription', values.shortDescription);
      formData.append('description', values.description);
      formData.append('category', values.category);
      formData.append('difficulty', values.difficulty);
      formData.append('estimatedDuration', values.estimatedDuration);
      formData.append('status', values.status);
      formData.append(
        'learningObjectives',
        JSON.stringify(
          (values.learningObjectives || '')
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );
      formData.append(
        'prerequisites',
        JSON.stringify(
          (values.prerequisites || '')
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );
      if (thumbnailFile) {
        formData.append('thumbnail', thumbnailFile);
      }

      if (initialCourse) {
        await courseService.updateCourse(initialCourse._id, formData);
        toast.success('Course updated successfully.');
      } else {
        await courseService.createCourse(formData);
        toast.success('Course created successfully.');
      }
      navigate(backPath);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save course.'));
    }
  };

  const displayThumbnail = previewUrl || getAssetUrl(initialCourse?.thumbnail);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-6 p-6 sm:p-8">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="label-text">Course Title *</label>
          <input
            placeholder="e.g. Full-Stack MERN Development"
            className="input-field"
            {...register('title', {
              required: 'Course title is required',
              minLength: { value: 3, message: 'At least 3 characters' },
            })}
          />
          {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
        </div>

        <div className="md:col-span-2">
          <label className="label-text">Short Description *</label>
          <input
            placeholder="Concise 1-2 sentence summary shown on course cards"
            className="input-field"
            {...register('shortDescription', {
              required: 'Short description is required',
              maxLength: { value: 300, message: 'Max 300 characters' },
            })}
          />
          {errors.shortDescription && (
            <p className="mt-1 text-xs text-rose-600">{errors.shortDescription.message}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <label className="label-text">Detailed Description *</label>
          <textarea
            rows={5}
            placeholder="Full overview of the course scope, projects, and outcomes..."
            className="input-field"
            {...register('description', { required: 'Detailed description is required' })}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
          )}
        </div>

        <div>
          <label className="label-text">Category *</label>
          <select
            className="input-field"
            {...register('category', { required: 'Category is required' })}
          >
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1 text-xs text-rose-600">{errors.category.message}</p>
          )}
        </div>

        <div>
          <label className="label-text">Difficulty Level *</label>
          <select className="input-field" {...register('difficulty')}>
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>
        </div>

        <div>
          <label className="label-text">Estimated Duration *</label>
          <input
            placeholder="e.g. 12 hours"
            className="input-field"
            {...register('estimatedDuration', {
              required: 'Estimated duration is required',
            })}
          />
          {errors.estimatedDuration && (
            <p className="mt-1 text-xs text-rose-600">{errors.estimatedDuration.message}</p>
          )}
        </div>

        <div>
          <label className="label-text">Course Status</label>
          <select className="input-field" {...register('status')}>
            <option value="DRAFT">Draft (Hidden from public)</option>
            <option value="PUBLISHED">Published (Visible to students)</option>
          </select>
        </div>

        <div>
          <label className="label-text">Learning Objectives (one per line)</label>
          <textarea
            rows={4}
            placeholder={'Build REST APIs\nImplement JWT authentication\nDeploy to cloud'}
            className="input-field"
            {...register('learningObjectives')}
          />
        </div>

        <div>
          <label className="label-text">Prerequisites (one per line)</label>
          <textarea
            rows={4}
            placeholder={'Basic JavaScript\nHTML & CSS fundamentals'}
            className="input-field"
            {...register('prerequisites')}
          />
        </div>

        <div className="md:col-span-2">
          <label className="label-text">Course Thumbnail</label>
          <div className="flex flex-wrap items-center gap-4">
            {displayThumbnail && (
              <img
                src={displayThumbnail}
                alt="Course thumbnail preview"
                className="h-24 w-40 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
              />
            )}
            <label className="btn-secondary cursor-pointer">
              <ImagePlus className="h-4 w-4" />
              {displayThumbnail ? 'Replace Thumbnail' : 'Upload Thumbnail'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
            <span className="text-xs text-slate-500">JPG, PNG, or WebP up to 2MB.</span>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
        <button type="button" onClick={() => navigate(backPath)} className="btn-secondary">
          Cancel
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          <Save className="h-4 w-4" />
          {isSubmitting ? 'Saving...' : initialCourse ? 'Save Course Changes' : 'Create Course'}
        </button>
      </div>
    </form>
  );
};

export default CourseForm;
