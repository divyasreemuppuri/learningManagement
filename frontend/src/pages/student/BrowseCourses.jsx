import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Filter, Search, X } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import CourseCard from '../../components/courses/CourseCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import courseService from '../../services/courseService';

const BrowseCourses = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [difficulty, setDifficulty] = useState(searchParams.get('difficulty') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  useEffect(() => {
    courseService
      .getCategories()
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const params = { page, limit: 9, sort };
    if (search.trim()) params.search = search.trim();
    if (category) params.category = category;
    if (difficulty) params.difficulty = difficulty;

    courseService
      .getCourses(params)
      .then((res) => {
        if (!active) return;
        setCourses(res.data?.courses || []);
        setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, category, difficulty, sort, page]);

  const updateFilterParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setSearchParams(next);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setDifficulty('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  const hasFilters = Boolean(search || category || difficulty || sort !== 'newest');

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Explore Published Courses
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Search, filter by category or difficulty, and enroll to start learning.
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div className="card mb-8 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  updateFilterParam('search', e.target.value);
                }}
                placeholder="Search by course title..."
                className="input-field pl-10"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  updateFilterParam('category', e.target.value);
                }}
                className="input-field"
                aria-label="Filter by category"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={difficulty}
                onChange={(e) => {
                  setDifficulty(e.target.value);
                  updateFilterParam('difficulty', e.target.value);
                }}
                className="input-field"
                aria-label="Filter by difficulty"
              >
                <option value="">All Levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>

            <div className="md:col-span-3 flex gap-2">
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  updateFilterParam('sort', e.target.value);
                }}
                className="input-field"
                aria-label="Sort courses"
              >
                <option value="newest">Sort: Newest</option>
                <option value="popular">Sort: Most Popular</option>
                <option value="oldest">Sort: Oldest</option>
              </select>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="btn-secondary shrink-0 px-3"
                  title="Clear filters"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Filter className="h-3.5 w-3.5" />
            <span>Showing {pagination.total} course(s)</span>
          </div>
        </div>

        {loading ? (
          <Spinner label="Loading courses..." />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No courses matched your filters"
            description="Try clearing your search terms or selecting another category."
            action={
              hasFilters && (
                <button type="button" onClick={resetFilters} className="btn-primary">
                  Reset Filters
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-secondary"
                >
                  Previous
                </button>
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default BrowseCourses;
