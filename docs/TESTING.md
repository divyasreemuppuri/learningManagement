# LearnHub Testing Report

## 1. Test Environment
- **Backend**: Jest + Supertest + `mongodb-memory-server` (isolated in-memory MongoDB database per test suite).
- **Frontend**: Vitest + React Testing Library + `jsdom` (with mocked AuthContext/API services for UI unit & workflow tests).

## 2. Backend Automated Test Matrix

| Test Case | Input / Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Student Registration | Valid name, email, strong password, `STUDENT` | `201`, JWT issued, `ACTIVE`, no password in JSON | Returned `201`, token, `ACTIVE`, password omitted | PASS |
| Instructor Registration | Valid payload with `role: INSTRUCTOR` | `201`, `status: PENDING`, `token: null` | Returned `201`, `PENDING`, `token: null` | PASS |
| Duplicate Email | Register existing email | `409 Conflict` | Returned `409` | PASS |
| Public Admin Signup Block | Register with `role: ADMIN` | `403 Forbidden` | Returned `403` | PASS |
| Login & Invalid Password | Active user valid vs wrong password | `200` on valid, `401` on invalid | Returned `200` and `401` | PASS |
| Pending / Inactive Login Block | Pending instructor & inactive student login | `403 Forbidden` | Returned `403` for both | PASS |
| Auth & Role Restrictions | Missing/bad token & student calling admin/instructor routes | `401` unauthenticated, `403` wrong role | Returned `401` and `403` | PASS |
| Self-Role Modification Guard | `PUT /api/users/profile` with `role: ADMIN` | `403 Forbidden` | Returned `403` | PASS |
| Course CRUD & Publish | Create draft, publish, update, delete empty course | Draft hidden publicly; published visible; CRUD succeeds | All assertions matched | PASS |
| Invalid Course Input & IDs | Invalid payload, malformed ObjectId, missing ID | `422`, `400`, `404` | Returned `422`, `400`, `404` | PASS |
| Course Ownership Enforcement | Another instructor updates/deletes course | `403 Forbidden` | Returned `403` | PASS |
| Course Enrollment Delete Rule | Instructor deletes course with enrolled student | `409 Conflict` | Returned `409` | PASS |
| Enrollment & Progress Tracking | Enroll, block duplicate, block draft/non-student, complete lessons | `201`, `409` dup, `400` draft, `403` unenrolled lesson, `50%` -> `100%` | All assertions matched | PASS |
| Quiz Security & Grading | Hide `correctAnswer` before submit, backend grading, `maxAttempts` | `correctAnswer` omitted; score calculated; `403` past limit | All assertions matched | PASS |
| Admin Approvals & Analytics | Approve instructor, create category/announcement, dashboard stats | `200`/`201`, approved instructor can log in | All assertions matched | PASS |
| End-to-End Multi-Role Flow | Admin -> Instructor -> Student complete lifecycle | All 5 acceptance workflows pass end-to-end | Passed end-to-end | PASS |

## 3. Frontend Automated Test Matrix

| Test Case | Input / Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Login Validation & Submit | Submit blank then valid credentials | Required field errors shown, `login()` called on valid submit | Passed | PASS |
| Login Error Display | Rejected API login call | Alert banner displays server error | Passed | PASS |
| Register Validation & Hint | Select `INSTRUCTOR` & enter mismatched confirm password | Admin approval hint + mismatch validation message | Passed | PASS |
| ProtectedRoute Guards | Unauthenticated, mismatched role, matching role | Redirect to `/login`, redirect to own dashboard, render view | Passed | PASS |
| StudentDashboard Workflow | Render dashboard with mocked API response | Welcome header, `75%` progress, course card, upcoming quiz | Passed | PASS |

## 4. Manual Verification Checklist (Local & Deployed)
- [ ] Run `npm run seed` against your MongoDB Atlas cluster and verify seeded data in Atlas.
- [ ] Verify Postman collection requests against `http://localhost:5000/api`.
- [ ] Manually test Workflows 1–3 in browser (Student, Instructor, Admin) and capture screenshots for `README.md`.
- [ ] Verify deployed Vercel frontend + Render backend + MongoDB Atlas after deployment.
