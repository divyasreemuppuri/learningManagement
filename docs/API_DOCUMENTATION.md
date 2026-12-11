# LearnHub REST API Documentation

Base URL (local): `http://localhost:5000/api`

All protected endpoints require an `Authorization: Bearer <jwt_token>` header.

## Response Format

Success:
```json
{
  "success": true,
  "message": "Optional message",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Error summary",
  "errors": [{ "field": "email", "message": "Validation detail" }]
}
```

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a `STUDENT` (`ACTIVE`) or `INSTRUCTOR` (`PENDING`). Rejects `ADMIN` (`403`). |
| `POST` | `/api/auth/login` | Public | Validate email/password and return JWT + sanitized user (`403` if pending/inactive/rejected). |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user profile. |
| `POST` | `/api/auth/logout` | Authenticated | Stateless logout acknowledgement (`200`). |
| `PATCH` | `/api/auth/change-password` | Authenticated | Verify `currentPassword` and update to `newPassword`. |

## 2. Users (`/api/users`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/profile` | Authenticated | Get logged-in user's profile. |
| `PUT` | `/api/users/profile` | Authenticated | Update `name`, `bio`, and optional `profileImage` (`multipart/form-data`). Rejects `role`/`status` tampering (`403`). |
| `GET` | `/api/users/my-courses` | Authenticated | Returns enrolled courses for `STUDENT` or created courses with enrollment counts for `INSTRUCTOR`. |

## 3. Admin (`/api/admin`)

All routes require `ADMIN` role.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | KPI counts, trailing 6-month enrollment trends, category distribution, recent registrations & course activity. |
| `GET` | `/api/admin/users` | Paginated user list with `search`, `role`, and `status` filters. |
| `GET` | `/api/admin/users/:id` | Individual user details with enrolled/created course summary. |
| `PATCH` | `/api/admin/users/:id/status` | Activate (`ACTIVE`) or deactivate (`INACTIVE`) non-admin users. |
| `PATCH` | `/api/admin/instructors/:id/approval` | Approve (`APPROVE`) or reject (`REJECT`) pending instructor registrations. |
| `GET` | `/api/admin/courses` | List all courses (`DRAFT` + `PUBLISHED`) with enrollment counts. |
| `POST` | `/api/admin/categories` | Create a course category. |
| `PUT` | `/api/admin/categories/:id` | Update a course category. |
| `DELETE` | `/api/admin/categories/:id` | Delete a category (blocked with `409` if courses reference it). |
| `GET` | `/api/admin/announcements` | List all announcements. |
| `POST` | `/api/admin/announcements` | Publish an announcement (`ALL`, `STUDENTS`, `INSTRUCTORS`). |
| `PUT` | `/api/admin/announcements/:id` | Update an announcement. |
| `DELETE` | `/api/admin/announcements/:id` | Delete an announcement. |

## 4. Courses (`/api/courses`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/courses` | Public / Optional Auth | Browse published courses with `search`, `category`, `difficulty`, `sort` (`newest`, `popular`, `oldest`), `page`, `limit`. |
| `GET` | `/api/courses/:id` | Public / Optional Auth | Course details, instructor info, curriculum preview (lesson content locked unless enrolled/owner/admin), quiz summaries. |
| `POST` | `/api/courses` | Instructor / Admin | Create course (supports `thumbnail` file upload). |
| `PUT` | `/api/courses/:id` | Owner / Admin | Update course fields or thumbnail. |
| `DELETE` | `/api/courses/:id` | Owner / Admin | Delete course (`409` for instructors if active enrollments exist; Admin cascades cleanly). |
| `PATCH` | `/api/courses/:id/publish` | Owner / Admin | Toggle or set `PUBLISHED` / `DRAFT` status. |
| `GET` | `/api/courses/:courseId/students` | Owner / Admin | Enrolled students with progress %, enrollment dates, and quiz averages. |

## 5. Sections & Lessons (`/api/courses/:courseId/sections`, `/api/sections`, `/api/lessons`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/courses/:courseId/sections` | Owner / Admin | Create a section inside a course. |
| `GET` | `/api/courses/:courseId/sections` | Public (if Published) | List ordered sections with lessons (full content gated by enrollment/ownership). |
| `PUT` | `/api/sections/:id` | Owner / Admin | Update section title, description, or order. |
| `DELETE` | `/api/sections/:id` | Owner / Admin | Delete section and its lessons; recalculates student progress. |
| `POST` | `/api/sections/:sectionId/lessons` | Owner / Admin | Add lesson with text, `videoUrl`, `resourceUrl` or uploaded `resource` file. |
| `GET` | `/api/sections/:sectionId/lessons` | Enrolled / Owner / Admin | List full lesson payloads for a section. |
| `GET` | `/api/lessons/:id` | Enrolled / Owner / Admin | Fetch full lesson content and update `lastAccessedLesson`. |
| `PUT` | `/api/lessons/:id` | Owner / Admin | Update lesson fields or resource file. |
| `DELETE` | `/api/lessons/:id` | Owner / Admin | Delete lesson and recalculate enrollment progress. |
| `PATCH` | `/api/lessons/:id/complete` | Enrolled Student | Mark/unmark lesson complete and recalculate `progressPercentage`. |

## 6. Enrollments (`/api/enrollments`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/enrollments/:courseId` | Student | Enroll in a `PUBLISHED` course (`409` on duplicate). |
| `GET` | `/api/enrollments/my-courses` | Student | List student's enrollments with course and `lastAccessedLesson`. |
| `GET` | `/api/enrollments/:courseId/progress` | Student | Full curriculum with per-lesson completion flags and course quizzes. |
| `PATCH` | `/api/enrollments/:courseId/last-accessed` | Student | Update `lastAccessedLesson`. |

## 7. Quizzes (`/api/courses/:courseId/quizzes`, `/api/quizzes`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/courses/:courseId/quizzes` | Owner / Admin | Create MCQ quiz with duration, passing %, and max attempts. |
| `GET` | `/api/courses/:courseId/quizzes` | Enrolled / Owner / Admin | List course quizzes (`correctAnswer` stripped for students). |
| `GET` | `/api/quizzes/:id` | Enrolled / Owner / Admin | Get quiz details (`correctAnswer` stripped for students prior to submission). |
| `PUT` | `/api/quizzes/:id` | Owner / Admin | Update quiz metadata or questions. |
| `DELETE` | `/api/quizzes/:id` | Owner / Admin | Delete quiz and associated attempts. |
| `POST` | `/api/quizzes/:id/submit` | Enrolled Student | Submit answers, grade on backend, enforce `maxAttempts`, store `QuizAttempt`. |
| `GET` | `/api/quizzes/:id/results` | Enrolled Student / Owner / Admin | Students view own attempt history & answer breakdown; instructors view all student submissions & summary. |

## 8. Dashboards, Categories & Announcements

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Public | List categories with published course counts. |
| `GET` | `/api/announcements` | Public / Optional Auth | List announcements relevant to caller's role. |
| `GET` | `/api/dashboard/public` | Public | Public platform stats for landing page. |
| `GET` | `/api/dashboard/student` | Student | Student stats, recent courses, upcoming activities, announcements. |
| `GET` | `/api/dashboard/instructor` | Instructor | Instructor stats, course performance, recent enrollments, announcements. |
| `GET` | `/api/dashboard/admin` | Admin | Full platform analytics and chart datasets. |
