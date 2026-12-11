import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  FolderKanban,
  GraduationCap,
  PlayCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import CourseCard from '../../components/courses/CourseCard';
import Spinner from '../../components/common/Spinner';
import courseService from '../../services/courseService';

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Sample Learner — Maya Lin',
    role: 'Full-Stack Developer',
    quote:
      'Structured sections and end-of-module quizzes helped me bridge the gap between syntax tutorials and shipping full MERN projects.',
  },
  {
    name: 'Sample Instructor — David Park',
    role: 'Engineering Mentor',
    quote:
      'Organizing lessons, tracking student completion percentages, and reviewing quiz scores in one place saves hours every week.',
  },
  {
    name: 'Sample Learner — Samir Gupta',
    role: 'Cloud Engineer',
    quote:
      'Resuming right from my last accessed lesson made it easy to stay consistent after work without losing momentum.',
  },
];

const Home = () => {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      courseService.getCourses({ sort: 'popular', limit: 6 }),
      courseService.getCategories(),
      courseService.getPublicStats(),
    ])
      .then(([courseRes, catRes, statsRes]) => {
        if (!active) return;
        setCourses(courseRes.data?.courses || []);
        setCategories(catRes.data?.categories || []);
        setStats(statsRes.data || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3.5 py-1.5 text-xs font-semibold text-brand-700 ring-1 ring-brand-600/20 dark:bg-brand-950/60 dark:text-brand-300">
                <Sparkles className="h-3.5 w-3.5" />
                MERN Learning Management Platform
              </div>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
                Learn Without Limits.
              </h1>
              <p className="mt-5 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
                Master software engineering, cloud architecture, and design through structured courses,
                interactive lesson tracking, and backend-graded quizzes built for real progress.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link to="/courses" className="btn-primary px-6 py-3 text-base">
                  Browse Courses
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/register" className="btn-secondary px-6 py-3 text-base">
                  Create Free Account
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="card bg-gradient-to-br from-brand-600 to-indigo-700 p-6 text-white shadow-lg">
                <h2 className="text-lg font-bold">Platform Highlights</h2>
                <p className="mt-1 text-sm text-brand-100">
                  Real-time metrics fetched directly from the LearnHub database.
                </p>
                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                    <BookOpen className="h-5 w-5 text-brand-200" />
                    <p className="mt-2 text-2xl font-bold">{stats?.totalCourses ?? '—'}</p>
                    <p className="text-xs text-brand-100">Published Courses</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                    <GraduationCap className="h-5 w-5 text-brand-200" />
                    <p className="mt-2 text-2xl font-bold">{stats?.totalStudents ?? '—'}</p>
                    <p className="text-xs text-brand-100">Active Learners</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                    <Users className="h-5 w-5 text-brand-200" />
                    <p className="mt-2 text-2xl font-bold">{stats?.totalInstructors ?? '—'}</p>
                    <p className="text-xs text-brand-100">Approved Instructors</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                    <Award className="h-5 w-5 text-brand-200" />
                    <p className="mt-2 text-2xl font-bold">{stats?.totalEnrollments ?? '—'}</p>
                    <p className="text-xs text-brand-100">Course Enrollments</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Courses */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Explore Popular Courses
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Curriculum-organized lessons, downloadable resources, and practice quizzes.
            </p>
          </div>
          <Link to="/courses" className="btn-secondary">
            View All Courses
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <Spinner label="Loading courses..." />
        ) : courses.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No published courses available yet. Sign in as an instructor or run the seed script to populate courses.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        )}
      </section>

      {/* Categories */}
      <section
        id="categories"
        className="border-y border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Course Categories</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Choose a focused track to build practical technical skills.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/courses?category=${cat._id}`}
                className="card p-5 transition hover:border-brand-300 hover:shadow-md dark:hover:border-brand-700"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                  <FolderKanban className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">{cat.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {cat.description || 'Structured courses & assessments'}
                </p>
                <p className="mt-3 text-xs font-semibold text-brand-600 dark:text-brand-400">
                  {cat.courseCount ?? 0} published course(s)
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How LearnHub Works */}
      <section id="how-it-works" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">How LearnHub Works</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Designed for students, instructors, and administrators in one unified workflow.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              1. Discover & Enroll
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Search published courses by topic or difficulty, preview the syllabus, and enroll in one click.
            </p>
          </div>

          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <PlayCircle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              2. Learn & Track Progress
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Read lesson notes, watch video lectures, download resources, and resume right where you left off.
            </p>
          </div>

          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              3. Validate with Quizzes
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Complete timed assessments graded securely on the backend and review detailed answer breakdowns.
            </p>
          </div>
        </div>
      </section>

      {/* Testimonials (Clearly Labeled Sample Content) */}
      <section className="border-t border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Community Voices
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Sample learner and instructor testimonials for platform showcase.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Sample Content
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((item) => (
              <div key={item.name} className="card p-6">
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Home;
