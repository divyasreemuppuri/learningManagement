import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

const Footer = () => (
  <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
        <div>
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="text-base font-bold text-slate-900 dark:text-white">LearnHub</span>
          </Link>
          <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Full-stack MERN Learning Management System built for structured courses, progress tracking, and assessments.
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-sm text-slate-600 dark:text-slate-400">
          <Link to="/courses" className="hover:text-brand-600 dark:hover:text-brand-400">
            Courses
          </Link>
          <Link to="/register" className="hover:text-brand-600 dark:hover:text-brand-400">
            Become an Instructor
          </Link>
          <Link to="/login" className="hover:text-brand-600 dark:hover:text-brand-400">
            Sign In
          </Link>
        </div>
      </div>

      <div className="mt-8 border-t border-slate-200 pt-6 text-xs text-slate-400 dark:border-slate-800">
        © {new Date().getFullYear()} LearnHub LMS. Built with MongoDB, Express.js, React, and Node.js.
      </div>
    </div>
  </footer>
);

export default Footer;
