import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import CourseForm from '../../components/forms/CourseForm';
import Spinner from '../../components/common/Spinner';
import courseService from '../../services/courseService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils/formatters';

const EditCourse = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const backPath = user?.role === 'ADMIN' ? '/admin/courses' : '/instructor/courses';

  useEffect(() => {
    courseService
      .getCourseById(id)
      .then((res) => setCourse(res.data?.course))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load course.')))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <DashboardLayout title="Edit Course" subtitle="Update course information, thumbnail, or status">
      <div className="mx-auto max-w-4xl">
        {loading ? (
          <Spinner label="Loading course..." />
        ) : error ? (
          <div className="card p-6 text-sm text-rose-600">{error}</div>
        ) : (
          <CourseForm initialCourse={course} backPath={backPath} />
        )}
      </div>
    </DashboardLayout>
  );
};

export default EditCourse;
