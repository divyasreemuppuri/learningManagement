import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';

const ForgotPassword = () => (
  <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
    <Navbar />
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
      <div className="card p-8">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Password Recovery & Security
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          If you are currently signed in and want to update your password, visit{' '}
          <Link to="/profile" className="font-semibold text-brand-600 hover:underline">
            Profile & Security
          </Link>
          .
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Automated email reset tokens are intentionally not enabled in this local environment without an SMTP provider. If you are locked out, please contact your LearnHub administrator to verify and reset your account access.
        </p>
        <Link to="/login" className="btn-primary mt-6 w-full">
          <ArrowLeft className="h-4 w-4" />
          Back to Sign In
        </Link>
      </div>
    </div>
  </div>
);

export default ForgotPassword;
