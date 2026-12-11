# LearnHub MongoDB Database Schema

Database ODM: **Mongoose** (`backend/models/`).

## Collections Overview

```mermaid
erDiagram
    User ||--o{ Course : "instructs"
    User ||--o{ Enrollment : "enrolls"
    User ||--o{ QuizAttempt : "submits"
    User ||--o{ Announcement : "publishes"
    Category ||--o{ Course : "categorizes"
    Course ||--o{ Section : "contains"
    Course ||--o{ Lesson : "has"
    Course ||--o{ Enrollment : "tracks"
    Course ||--o{ Quiz : "assesses"
    Section ||--o{ Lesson : "groups"
    Section ||--o{ Quiz : "optional"
    Quiz ||--o{ QuizAttempt : "records"
```

## 1. `users` (`User.js`)
- `name`: String (required, 2–100 chars)
- `email`: String (required, unique, lowercase, trimmed)
- `password`: String (required, min 8 chars, `select: false`, bcryptjs hashed on save)
- `role`: Enum `['ADMIN', 'INSTRUCTOR', 'STUDENT']` (default `'STUDENT'`)
- `status`: Enum `['ACTIVE', 'PENDING', 'INACTIVE', 'REJECTED']` (default `'ACTIVE'`)
- `profileImage`: String
- `bio`: String (max 500 chars)
- `createdAt`, `updatedAt`: Date (Mongoose timestamps)
- **Indexes**: `{ email: 1 }` (unique), `{ role: 1, status: 1 }`

## 2. `categories` (`Category.js`)
- `name`: String (required, unique, 2–80 chars)
- `description`: String (max 400 chars)
- `image`: String
- `createdAt`: Date

## 3. `courses` (`Course.js`)
- `title`: String (required, 3–160 chars)
- `shortDescription`: String (required, max 300 chars)
- `description`: String (required)
- `thumbnail`: String
- `category`: ObjectId -> `Category` (required)
- `difficulty`: Enum `['BEGINNER', 'INTERMEDIATE', 'ADVANCED']` (default `'BEGINNER'`)
- `instructor`: ObjectId -> `User` (required)
- `learningObjectives`: `[String]`
- `prerequisites`: `[String]`
- `estimatedDuration`: String (required)
- `status`: Enum `['DRAFT', 'PUBLISHED']` (default `'DRAFT'`)
- `publishedAt`: Date
- `createdAt`, `updatedAt`: Date
- **Indexes**: text index `{ title: 'text', shortDescription: 'text' }`, `{ status: 1, category: 1, difficulty: 1 }`, `{ instructor: 1 }`

## 4. `sections` (`Section.js`)
- `course`: ObjectId -> `Course` (required)
- `title`: String (required, max 140 chars)
- `description`: String (max 500 chars)
- `order`: Number (required, min 1)
- `createdAt`: Date
- **Indexes**: `{ course: 1, order: 1 }`

## 5. `lessons` (`Lesson.js`)
- `course`: ObjectId -> `Course` (required)
- `section`: ObjectId -> `Section` (required)
- `title`: String (required, max 160 chars)
- `content`: String
- `videoUrl`: String
- `resourceUrl`: String
- `duration`: Number (minutes, min 0)
- `order`: Number (required, min 1)
- `createdAt`, `updatedAt`: Date
- **Indexes**: `{ section: 1, order: 1 }`, `{ course: 1 }`

## 6. `enrollments` (`Enrollment.js`)
- `student`: ObjectId -> `User` (required)
- `course`: ObjectId -> `Course` (required)
- `enrolledAt`: Date (default `Date.now`)
- `status`: Enum `['ACTIVE', 'COMPLETED']` (default `'ACTIVE'`)
- `progressPercentage`: Number (0–100, default 0)
- `completedLessons`: `[ObjectId -> Lesson]`
- `lastAccessedLesson`: ObjectId -> `Lesson`
- `completedAt`: Date
- **Indexes**: Unique compound index `{ student: 1, course: 1 }`, `{ course: 1 }`

## 7. `quizzes` (`Quiz.js`)
- `course`: ObjectId -> `Course` (required)
- `section`: ObjectId -> `Section` (optional)
- `title`: String (required, max 160 chars)
- `description`: String
- `duration`: Number (minutes, min 1, default 15)
- `passingPercentage`: Number (0–100, default 60)
- `maxAttempts`: Number (min 1, default 3)
- `questions`: Array of `{ questionText, options: [String] (2–6), correctAnswer: Number, marks: Number }`
- `createdAt`, `updatedAt`: Date
- **Indexes**: `{ course: 1 }`

## 8. `quizattempts` (`QuizAttempt.js`)
- `student`: ObjectId -> `User` (required)
- `quiz`: ObjectId -> `Quiz` (required)
- `answers`: Array of `{ questionId: ObjectId, selectedOption: Number }`
- `score`: Number (required, min 0)
- `totalMarks`: Number (required, min 1)
- `percentage`: Number (0–100)
- `passed`: Boolean (required)
- `attemptNumber`: Number (min 1)
- `submittedAt`: Date
- **Indexes**: `{ student: 1, quiz: 1, attemptNumber: 1 }`

## 9. `announcements` (`Announcement.js`)
- `title`: String (required, max 160 chars)
- `message`: String (required, max 2000 chars)
- `createdBy`: ObjectId -> `User` (required)
- `targetAudience`: Enum `['ALL', 'STUDENTS', 'INSTRUCTORS']` (default `'ALL'`)
- `createdAt`, `updatedAt`: Date
- **Indexes**: `{ targetAudience: 1, createdAt: -1 }`
