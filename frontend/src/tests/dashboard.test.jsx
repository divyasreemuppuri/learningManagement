import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import StudentDashboard from '../pages/student/StudentDashboard';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { _id: 's1', name: 'Alex Rivera', role: 'STUDENT' },
    isAuthenticated: true,
    loading: false,
    logout: vi.fn(),
  }),
}));

vi.mock('../services/enrollmentService', () => ({
  default: {
    getStudentDashboard: vi.fn().mockResolvedValue({
      data: {
        stats: {
          totalEnrolled: 2,
          completedCourses: 1,
          inProgressCourses: 1,
          overallProgress: 75,
          quizzesPassed: 1,
        },
        recentCourses: [
          {
            _id: 'enr1',
            progressPercentage: 50,
            course: {
              _id: 'c1',
              title: 'Full-Stack MERN Architecture',
              category: { name: 'Web Development' },
            },
            lastAccessedLesson: { title: 'Express Setup' },
          },
        ],
        upcomingActivities: [
          {
            type: 'QUIZ_PENDING',
            title: 'Quiz: MERN Architecture Check',
            subtitle: '3 attempt(s) left',
            link: '/student/quizzes/q1',
          },
        ],
        announcements: [
          {
            _id: 'a1',
            title: 'Welcome to LearnHub!',
            message: 'New courses published.',
            createdAt: '2026-12-01T00:00:00.000Z',
          },
        ],
      },
    }),
  },
}));

vi.mock('../services/courseService', () => ({
  default: {
    getAnnouncements: vi.fn().mockResolvedValue({ data: { announcements: [] } }),
  },
}));

describe('StudentDashboard Workflow', () => {
  test('renders welcome header, statistics, recent course, and upcoming activities', async () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter>
            <StudentDashboard />
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>
    );

    expect(screen.getByText(/Welcome back, Alex/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Full-Stack MERN Architecture')).toBeInTheDocument();
    });

    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('Quiz: MERN Architecture Check')).toBeInTheDocument();
    expect(screen.getByText('Resume Learning')).toBeInTheDocument();
  });
});
