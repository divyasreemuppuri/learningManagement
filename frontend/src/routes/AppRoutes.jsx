import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

// Common & Auth
import Home from '../pages/common/Home';
import Profile from '../pages/common/Profile';
import NotFound from '../pages/common/NotFound';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';

// Public Course Discovery & Student
import BrowseCourses from '../pages/student/BrowseCourses';
import CourseDetails from '../pages/student/CourseDetails';
import StudentDashboard from '../pages/student/StudentDashboard';
import StudentMyCourses from '../pages/student/MyCourses';
import LearningPage from '../pages/student/LearningPage';
import QuizPage from '../pages/student/QuizPage';
import QuizResults from '../pages/student/QuizResults';

// Instructor
import InstructorDashboard from '../pages/instructor/InstructorDashboard';
import InstructorMyCourses from '../pages/instructor/MyCourses';
import CreateCourse from '../pages/instructor/CreateCourse';
import EditCourse from '../pages/instructor/EditCourse';
import ManageLessons from '../pages/instructor/ManageLessons';
import ManageQuizzes from '../pages/instructor/ManageQuizzes';
import EnrolledStudents from '../pages/instructor/EnrolledStudents';

// Admin
import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageUsers from '../pages/admin/ManageUsers';
import AdminManageCourses from '../pages/admin/ManageCourses';
import ManageCategories from '../pages/admin/ManageCategories';
import AdminAnnouncements from '../pages/admin/AdminAnnouncements';

const AppRoutes = () => (
  <Routes>
    {/* Public Routes */}
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/forgot-password" element={<ForgotPassword />} />
    <Route path="/courses" element={<BrowseCourses />} />
    <Route path="/courses/:id" element={<CourseDetails />} />

    {/* Authenticated Profile */}
    <Route
      path="/profile"
      element={
        <ProtectedRoute>
          <Profile />
        </ProtectedRoute>
      }
    />

    {/* Admin Routes */}
    <Route
      path="/admin/dashboard"
      element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminDashboard />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/users"
      element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <ManageUsers />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/courses"
      element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminManageCourses />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/courses/create"
      element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <CreateCourse />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/courses/:id/edit"
      element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <EditCourse />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/categories"
      element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <ManageCategories />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/announcements"
      element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminAnnouncements />
        </ProtectedRoute>
      }
    />

    {/* Instructor Routes */}
    <Route
      path="/instructor/dashboard"
      element={
        <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
          <InstructorDashboard />
        </ProtectedRoute>
      }
    />
    <Route
      path="/instructor/courses"
      element={
        <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
          <InstructorMyCourses />
        </ProtectedRoute>
      }
    />
    <Route
      path="/instructor/courses/create"
      element={
        <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
          <CreateCourse />
        </ProtectedRoute>
      }
    />
    <Route
      path="/instructor/courses/:id/edit"
      element={
        <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
          <EditCourse />
        </ProtectedRoute>
      }
    />
    <Route
      path="/instructor/courses/:courseId/lessons"
      element={
        <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
          <ManageLessons />
        </ProtectedRoute>
      }
    />
    <Route
      path="/instructor/courses/:courseId/quizzes"
      element={
        <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
          <ManageQuizzes />
        </ProtectedRoute>
      }
    />
    <Route
      path="/instructor/students"
      element={
        <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
          <EnrolledStudents />
        </ProtectedRoute>
      }
    />

    {/* Student Routes */}
    <Route
      path="/student/dashboard"
      element={
        <ProtectedRoute allowedRoles={['STUDENT']}>
          <StudentDashboard />
        </ProtectedRoute>
      }
    />
    <Route
      path="/student/courses"
      element={
        <ProtectedRoute allowedRoles={['STUDENT']}>
          <StudentMyCourses />
        </ProtectedRoute>
      }
    />
    <Route
      path="/student/learn/:courseId"
      element={
        <ProtectedRoute allowedRoles={['STUDENT']}>
          <LearningPage />
        </ProtectedRoute>
      }
    />
    <Route
      path="/student/quizzes/:quizId"
      element={
        <ProtectedRoute allowedRoles={['STUDENT']}>
          <QuizPage />
        </ProtectedRoute>
      }
    />
    <Route
      path="/student/quizzes/:quizId/results"
      element={
        <ProtectedRoute allowedRoles={['STUDENT']}>
          <QuizResults />
        </ProtectedRoute>
      }
    />

    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default AppRoutes;
