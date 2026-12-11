import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';

const NotFound = () => (
  <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
    <Navbar />
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <span className="text-6xl font-extrabold text-brand-600 dark:text-brand-400">404</span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/" className="btn-primary mt-6">
        <Home className="h-4 w-4" />
        Back to Home
      </Link>
    </div>
  </div>
);

export default NotFound;
