import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Camera, CheckCircle2, KeyRound, Save } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import authService from '../../services/authService';
import enrollmentService from '../../services/enrollmentService';
import { getAssetUrl, getErrorMessage } from '../../utils/formatters';

const Profile = () => {
  const { user, syncUser } = useAuth();
  const toast = useToast();
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [enrollments, setEnrollments] = useState([]);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors, isSubmitting: savingProfile },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      bio: user?.bio || '',
    },
  });

  const {
    register: registerPwd,
    handleSubmit: handlePwdSubmit,
    reset: resetPwd,
    watch: watchPwd,
    formState: { errors: pwdErrors, isSubmitting: savingPwd },
  } = useForm();

  const newPasswordVal = watchPwd('newPassword');

  useEffect(() => {
    if (user?.role === 'STUDENT') {
      enrollmentService
        .getMyCourses()
        .then((res) => setEnrollments(res.data?.enrollments || []))
        .catch(() => {});
    }
  }, [user?.role]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const onProfileSave = async (values) => {
    try {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('bio', values.bio || '');
      if (selectedFile) {
        formData.append('profileImage', selectedFile);
      }
      const res = await authService.updateProfile(formData);
      syncUser(res.data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile.'));
    }
  };

  const onPasswordChange = async (values) => {
    try {
      await authService.changePassword(values);
      toast.success('Password updated successfully.');
      resetPwd();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to change password.'));
    }
  };

  const avatarSrc = previewUrl || getAssetUrl(user?.profileImage);
  const completedEnrollments = enrollments.filter((e) => e.status === 'COMPLETED');

  return (
    <DashboardLayout title="Profile & Security" subtitle="Manage your personal information and password">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile Info Form */}
        <div className="card p-6 lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Personal Information
          </h2>

          <form onSubmit={handleProfileSubmit(onProfileSave)} className="mt-5 space-y-5">
            <div className="flex items-center gap-4">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={user?.name}
                  className="h-16 w-16 rounded-full object-cover ring-2 ring-brand-500/20"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <label className="btn-secondary cursor-pointer">
                  <Camera className="h-4 w-4" />
                  Change Photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </label>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  JPG, PNG or WebP up to 2MB.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="label-text">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  className="input-field"
                  {...registerProfile('name', {
                    required: 'Full name is required',
                    minLength: { value: 2, message: 'At least 2 characters' },
                  })}
                />
                {profileErrors.name && (
                  <p className="mt-1 text-xs text-rose-600">{profileErrors.name.message}</p>
                )}
              </div>

              <div>
                <label className="label-text">Email (Read-Only)</label>
                <input
                  value={user?.email || ''}
                  disabled
                  className="input-field bg-slate-100 dark:bg-slate-800/60"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-bio" className="label-text">
                Bio / About You
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                placeholder="Share a short summary about your learning goals or experience..."
                className="input-field"
                {...registerProfile('bio', {
                  maxLength: { value: 500, message: 'Max 500 characters' },
                })}
              />
              {profileErrors.bio && (
                <p className="mt-1 text-xs text-rose-600">{profileErrors.bio.message}</p>
              )}
            </div>

            <button type="submit" disabled={savingProfile} className="btn-primary">
              <Save className="h-4 w-4" />
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="card p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <KeyRound className="h-5 w-5 text-brand-600" />
            Change Password
          </h2>

          <form onSubmit={handlePwdSubmit(onPasswordChange)} className="mt-5 space-y-4">
            <div>
              <label className="label-text">Current Password</label>
              <input
                type="password"
                className="input-field"
                {...registerPwd('currentPassword', {
                  required: 'Current password is required',
                })}
              />
              {pwdErrors.currentPassword && (
                <p className="mt-1 text-xs text-rose-600">{pwdErrors.currentPassword.message}</p>
              )}
            </div>

            <div>
              <label className="label-text">New Password</label>
              <input
                type="password"
                className="input-field"
                {...registerPwd('newPassword', {
                  required: 'New password is required',
                  minLength: { value: 8, message: 'At least 8 characters' },
                  pattern: {
                    value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
                    message: 'Include uppercase, lowercase, and a number',
                  },
                })}
              />
              {pwdErrors.newPassword && (
                <p className="mt-1 text-xs text-rose-600">{pwdErrors.newPassword.message}</p>
              )}
            </div>

            <div>
              <label className="label-text">Confirm New Password</label>
              <input
                type="password"
                className="input-field"
                {...registerPwd('confirmNewPassword', {
                  required: 'Confirmation is required',
                  validate: (val) => val === newPasswordVal || 'Passwords do not match',
                })}
              />
              {pwdErrors.confirmNewPassword && (
                <p className="mt-1 text-xs text-rose-600">
                  {pwdErrors.confirmNewPassword.message}
                </p>
              )}
            </div>

            <button type="submit" disabled={savingPwd} className="btn-secondary w-full">
              {savingPwd ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Student Enrolled & Completed Courses Summary */}
        {user?.role === 'STUDENT' && (
          <div className="card p-6 lg:col-span-12">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                My Course History ({enrollments.length} Enrolled • {completedEnrollments.length} Completed)
              </h2>
              <Link to="/student/courses" className="text-sm font-semibold text-brand-600 hover:underline">
                View My Learning
              </Link>
            </div>
            {enrollments.length === 0 ? (
              <p className="text-sm text-slate-500">You have not enrolled in any courses yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {enrollments.map((enr) => (
                  <Link
                    key={enr._id}
                    to={`/student/learn/${enr.course?._id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-brand-300 dark:border-slate-800"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {enr.course?.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Progress: {enr.progressPercentage}%
                      </p>
                    </div>
                    {enr.status === 'COMPLETED' && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Profile;
