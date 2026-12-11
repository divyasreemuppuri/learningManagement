import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, GraduationCap, UserPlus, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage, getRoleDashboardPath } from '../../utils/formatters';
import Navbar from '../../components/layout/Navbar';

const Register = () => {
  const { register: registerAccount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState('');
  const [pendingNotice, setPendingNotice] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      role: 'STUDENT',
    },
  });

  const passwordValue = watch('password');
  const selectedRole = watch('role');

  const onSubmit = async (values) => {
    setServerError('');
    setPendingNotice('');
    try {
      const res = await registerAccount(values);
      if (res.data.user.status === 'PENDING') {
        setPendingNotice(res.message);
        toast.info('Instructor registration submitted for admin approval.');
      } else {
        toast.success('Account created! Welcome to LearnHub.');
        navigate(getRoleDashboardPath(res.data.user.role), { replace: true });
      }
    } catch (err) {
      setServerError(getErrorMessage(err, 'Registration failed. Please check your details.'));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <div className="mx-auto flex max-w-lg flex-col justify-center px-4 py-12">
        <div className="card p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
              <GraduationCap className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Create your LearnHub account
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Join as a student to learn or apply as an instructor to teach.
            </p>
          </div>

          {pendingNotice ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              <h2 className="mt-3 text-lg font-semibold text-emerald-900 dark:text-emerald-100">
                Application Submitted
              </h2>
              <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">{pendingNotice}</p>
              <Link to="/login" className="btn-primary mt-5">
                Return to Sign In
              </Link>
            </div>
          ) : (
            <>
              {serverError && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="name" className="label-text">
                    Full Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    placeholder="Alex Rivera"
                    className="input-field"
                    {...register('name', {
                      required: 'Full name is required',
                      minLength: { value: 2, message: 'Name must be at least 2 characters' },
                    })}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="label-text">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    placeholder="alex@example.com"
                    className="input-field"
                    {...register('email', {
                      required: 'Email address is required',
                      pattern: {
                        value: /^\S+@\S+\.\S+$/,
                        message: 'Enter a valid email address',
                      },
                    })}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="role" className="label-text">
                    Account Role
                  </label>
                  <select id="role" className="input-field" {...register('role')}>
                    <option value="STUDENT">Student — Learn & take quizzes</option>
                    <option value="INSTRUCTOR">Instructor — Create courses (Requires Admin Approval)</option>
                  </select>
                  {selectedRole === 'INSTRUCTOR' && (
                    <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
                      Instructor accounts stay pending until an administrator approves them.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="label-text">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Min 8 chars, upper, lower & number"
                      className="input-field pr-10"
                      {...register('password', {
                        required: 'Password is required',
                        minLength: { value: 8, message: 'Must be at least 8 characters' },
                        pattern: {
                          value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
                          message: 'Include uppercase, lowercase, and a number',
                        },
                      })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="label-text">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showConfirm ? 'text' : 'password'}
                      placeholder="Re-enter your password"
                      className="input-field pr-10"
                      {...register('confirmPassword', {
                        required: 'Please confirm your password',
                        validate: (val) => val === passwordValue || 'Passwords do not match',
                      })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5">
                  <UserPlus className="h-4 w-4" />
                  {isSubmitting ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>
            </>
          )}

          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
