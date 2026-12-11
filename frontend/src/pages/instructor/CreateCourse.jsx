import DashboardLayout from '../../components/layout/DashboardLayout';
import CourseForm from '../../components/forms/CourseForm';
import { useAuth } from '../../context/AuthContext';

const CreateCourse = () => {
  const { user } = useAuth();
  const backPath = user?.role === 'ADMIN' ? '/admin/courses' : '/instructor/courses';

  return (
    <DashboardLayout
      title="Create New Course"
      subtitle="Define course details, learning objectives, and status"
    >
      <div className="mx-auto max-w-4xl">
        <CourseForm backPath={backPath} />
      </div>
    </DashboardLayout>
  );
};

export default CreateCourse;
