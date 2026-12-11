# LearnHub — Full-Stack MERN Learning Management System

## 1. Project Name & Description
**LearnHub** is a full-stack Learning Management System (LMS) built from scratch with the **MERN stack** (**M**ongoDB, **E**xpress.js, **R**eact.js, **N**ode.js). It provides role-based workflows and dedicated dashboards for **Administrators**, **Instructors**, and **Students**—supporting course authoring, curriculum management, student enrollment, lesson progress tracking, backend-graded quizzes, file uploads, and platform analytics.

---

## 2. Features & Functionality

### Authentication & Security
- JWT authentication (`jsonwebtoken`) with `bcryptjs` password hashing.
- Public registration for `STUDENT` (`ACTIVE` immediately) and `INSTRUCTOR` (`PENDING` until Admin approval); public `ADMIN` registration is blocked (`403`).
- Database-verified Role-Based Access Control (RBAC) and resource ownership enforcement on every protected API endpoint.
- Safe file uploads via Multer (image & resource MIME/extension validation, blocking executables).

### Admin Module
- **Analytics Dashboard**: Total students, instructors, courses, active courses, enrollments, pending approvals, recent registrations, recent course activity, and Recharts enrollment trend & category distribution charts.
- **User Management**: Search, filter by role/status, inspect user details, activate/deactivate accounts, and approve or reject instructor registrations.
- **Course & Platform Management**: View/create/edit/delete/publish courses, manage course categories, and publish/edit/delete targeted announcements (`ALL`, `STUDENTS`, `INSTRUCTORS`).

### Instructor Module
- **Instructor Dashboard**: Course counts, published count, total enrolled students, pending assessments, recent enrollments, and Recharts course performance charts.
- **Course & Curriculum Authoring**: Create/edit/publish/unpublish courses (objectives, prerequisites, duration, difficulty, thumbnail upload); manage ordered sections and lessons (text notes, video URLs, resource links/uploads).
- **Assessments & Student Tracking**: Build MCQ quizzes (options, correct answer index, duration, passing %, max attempts), view student quiz submissions, and monitor enrolled student progress.

### Student Module
- **Student Dashboard**: Enrolled/completed/in-progress counts, overall progress %, recently accessed courses, upcoming quizzes/activities, and announcements.
- **Course Discovery & Enrollment**: Browse published courses, search by title, filter by category and difficulty, sort by newest/popularity, view curriculum previews, and enroll (with duplicate enrollment prevention).
- **Learning Player & Quizzes**: Read lesson notes, watch videos, download resources, mark lessons complete with automatic progress % calculation, resume the last accessed lesson, take timed quizzes (correct answers hidden until submission), and review attempt history.
- **Profile & Theme**: Update profile details, upload profile photo, change password, and toggle light/dark mode.

---

## 3. Technologies Used
- **Frontend**: React 18, Vite, React Router DOM, Axios, Tailwind CSS, Lucide React, React Hook Form, Recharts.
- **Backend**: Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator`, Multer, Helmet, CORS, Morgan.
- **Database**: MongoDB Atlas.
- **Testing**: Jest, Supertest, `mongodb-memory-server` (backend); Vitest, React Testing Library, `jsdom` (frontend).

---

## 4. Application Architecture

```mermaid
flowchart LR
    Client["React + Vite Frontend<br/>(Tailwind CSS, React Router, Axios, Context API)"] -->|REST JSON + Bearer JWT| API["Node.js + Express.js API<br/>(Controllers, Services, RBAC, Multer)"]
    API -->|Mongoose ODM| DB[("MongoDB Atlas<br/>9 Collections")]
    API -->|Local /uploads| Storage["Uploaded Thumbnails,<br/>Profile Images & Resources"]
```

### Folder Structure
```text
learning_management_system/
├── backend/
│   ├── config/          # MongoDB connection with DNS SRV fallback
│   ├── controllers/     # Request handlers for all 11 modules
│   ├── middleware/      # auth, role, error, validation, multer upload
│   ├── models/          # User, Course, Category, Section, Lesson, Enrollment, Quiz, QuizAttempt, Announcement
│   ├── routes/          # Express route definitions
│   ├── seeds/           # Database seed script (seed.js)
│   ├── services/        # Business logic (auth, course, enrollment, quiz)
│   ├── tests/           # Jest + Supertest integration & workflow suites
│   ├── utils/           # ApiError, asyncHandler, generateToken
│   ├── app.js
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI, layout, cards, charts, forms
│   │   ├── context/     # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/       # auth, common, admin, instructor, student
│   │   ├── routes/      # AppRoutes & ProtectedRoute
│   │   ├── services/    # Axios API clients
│   │   ├── tests/       # Vitest + React Testing Library tests
│   │   └── utils/       # Formatters & role routing helpers
│   ├── vercel.json
│   └── .env.example
├── docs/
│   ├── API_DOCUMENTATION.md
│   ├── CODE0_USAGE.md
│   ├── DATABASE_SCHEMA.md
│   ├── MONGODB_ATLAS_SETUP.md
│   └── TESTING.md
├── render.yaml
├── .gitignore
└── README.md
```

---

## 5. Setup & Installation Instructions

### Prerequisites
- Node.js `v18+` and npm `v9+`
- A MongoDB Atlas cluster (see [docs/MONGODB_ATLAS_SETUP.md](docs/MONGODB_ATLAS_SETUP.md))

### 1. Clone & Install Dependencies
```bash
git clone <your-repository-url>
cd learning_management_system

# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables
Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_generated_random_secret
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

*(Never commit `.env` files to Git; `.gitignore` excludes them automatically.)*

### 3. Seed Initial Development Data
```bash
cd backend
npm run seed
```
Use `npm run seed:reset` to wipe and re-seed local sample data.

---

## 6. Instructions to Run the Application

Open two terminals from the project root:

**Terminal 1 — Backend (`http://localhost:5000`)**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`)**
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

### Local Seeded Demo Accounts (Development Only)
Default password (`SEED_DEFAULT_PASSWORD` or `LearnHub@123`). **Change before any production deployment.**

| Role | Email | Status |
| :--- | :--- | :--- |
| Administrator | `admin@learnhub.dev` | `ACTIVE` |
| Instructor | `sarah.chen@learnhub.dev` | `ACTIVE` |
| Instructor | `marcus.reed@learnhub.dev` | `ACTIVE` |
| Instructor (Pending) | `pending.instructor@learnhub.dev` | `PENDING` |
| Student | `alex.rivera@learnhub.dev` | `ACTIVE` |
| Student | `priya.patel@learnhub.dev` | `ACTIVE` |
| Student | `jordan.kim@learnhub.dev` | `ACTIVE` |

### Running Automated Tests
```bash
# Backend (6 suites, 18 tests via Jest + Supertest + mongodb-memory-server)
cd backend
npm test

# Frontend (3 files, 7 tests via Vitest + React Testing Library)
cd frontend
npm test
```

See [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md), [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md), and [docs/TESTING.md](docs/TESTING.md) for full details.

---

## 7. Screenshots / Short Demonstration

> Add screenshots from your running local or deployed app under `docs/screenshots/` and link them below before final submission.

- **Public Landing Page & Course Discovery**: `![Landing Page](docs/screenshots/landing-page.png)` *(Pending capture)*
- **Student Learning Player & Quiz Results**: `![Student Learning](docs/screenshots/student-learning.png)` *(Pending capture)*
- **Instructor Curriculum & Quiz Builder**: `![Instructor Course Builder](docs/screenshots/instructor-courses.png)` *(Pending capture)*
- **Admin Dashboard Analytics & Approvals**: `![Admin Dashboard](docs/screenshots/admin-dashboard.png)` *(Pending capture)*

---

## 8. AI Development Experience — Code0 (VS Code Extension)

> **Action Required Before Final Submission**: Complete **3–5 real development sessions** using the **Code0 VS Code extension** inside Visual Studio Code, then replace the `[TO BE FILLED AFTER YOUR CODE0 SESSION]` placeholders below (and in [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md)) with your actual prompts, Code0 assistance, and verified outcomes. Do not leave fabricated claims.

### How Code0 Was Used
`[TO BE FILLED — Briefly summarize how you used the Code0 VS Code extension during your development workflow in VS Code]`

### Specific Tasks Completed with Code0 (3–5 Tasks)

1. **Task 1 — Application Architecture & Backend Structure Review**
   - **What was requested from Code0**: `[TO BE FILLED — e.g., Review modular separation across controllers, services, routes, and middleware in backend/]`
   - **How Code0 assisted & outcome**: `[TO BE FILLED]`
   - **Files**: `backend/app.js`, `backend/services/courseService.js`, `backend/services/enrollmentService.js`

2. **Task 2 — React Component Development & Refactoring**
   - **What was requested from Code0**: `[TO BE FILLED — e.g., Review/refactor CourseForm.jsx or LearningPage.jsx state & accessibility]`
   - **How Code0 assisted & outcome**: `[TO BE FILLED]`
   - **Files**: `frontend/src/components/forms/CourseForm.jsx`, `frontend/src/pages/student/LearningPage.jsx`

3. **Task 3 — Express REST API & Error-Handling Debugging**
   - **What was requested from Code0**: `[TO BE FILLED — e.g., Verify status codes and edge-case validation in quizController.js or courseController.js]`
   - **How Code0 assisted & outcome**: `[TO BE FILLED]`
   - **Files**: `backend/controllers/quizController.js`, `backend/services/quizService.js`

4. **Task 4 — MongoDB Schema & Index Verification**
   - **What was requested from Code0**: `[TO BE FILLED — e.g., Inspect Enrollment unique compound index and Quiz question projection security]`
   - **How Code0 assisted & outcome**: `[TO BE FILLED]`
   - **Files**: `backend/models/Enrollment.js`, `backend/models/Quiz.js`, `backend/models/User.js`

5. **Task 5 — Automated Test Case Generation & Debugging**
   - **What was requested from Code0**: `[TO BE FILLED — e.g., Add/debug edge-case tests in backend/tests/ or frontend/src/tests/]`
   - **How Code0 assisted & outcome**: `[TO BE FILLED]`
   - **Files**: `backend/tests/quizzes.test.js`, `frontend/src/tests/auth.test.jsx`
