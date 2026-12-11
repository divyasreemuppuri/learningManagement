require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Course = require('../models/Course');
const Section = require('../models/Section');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Announcement = require('../models/Announcement');

const DEFAULT_DEV_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'LearnHub@123';

const seedDatabase = async () => {
  const shouldReset = process.argv.includes('--reset');

  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !shouldReset) {
    console.log('Database already contains data. Re-run with `--reset` to wipe and re-seed.');
    await mongoose.disconnect();
    return;
  }

  if (shouldReset) {
    await Promise.all([
      QuizAttempt.deleteMany({}),
      Quiz.deleteMany({}),
      Enrollment.deleteMany({}),
      Lesson.deleteMany({}),
      Section.deleteMany({}),
      Course.deleteMany({}),
      Category.deleteMany({}),
      Announcement.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log('Cleared existing collections.');
  }

  // 1. Users (1 Admin, 2 Active Instructors + 1 Pending Instructor, 3 Students)
  const admin = await User.create({
    name: 'Elena Vance',
    email: 'admin@learnhub.dev',
    password: DEFAULT_DEV_PASSWORD,
    role: 'ADMIN',
    status: 'ACTIVE',
    bio: 'LearnHub Platform Administrator overseeing curriculum quality and instructor onboarding.',
  });

  const instructor1 = await User.create({
    name: 'Dr. Sarah Chen',
    email: 'sarah.chen@learnhub.dev',
    password: DEFAULT_DEV_PASSWORD,
    role: 'INSTRUCTOR',
    status: 'ACTIVE',
    bio: 'Principal Full-Stack Architect & Educator with 10+ years building scalable MERN applications.',
  });

  const instructor2 = await User.create({
    name: 'Marcus Reed',
    email: 'marcus.reed@learnhub.dev',
    password: DEFAULT_DEV_PASSWORD,
    role: 'INSTRUCTOR',
    status: 'ACTIVE',
    bio: 'Cloud Infrastructure Engineer & Data Systems Specialist.',
  });

  await User.create({
    name: 'Liam OConnor',
    email: 'pending.instructor@learnhub.dev',
    password: DEFAULT_DEV_PASSWORD,
    role: 'INSTRUCTOR',
    status: 'PENDING',
    bio: 'Security researcher awaiting administrator approval.',
  });

  const student1 = await User.create({
    name: 'Alex Rivera',
    email: 'alex.rivera@learnhub.dev',
    password: DEFAULT_DEV_PASSWORD,
    role: 'STUDENT',
    status: 'ACTIVE',
    bio: 'Aspiring full-stack engineer transitioning into modern web development.',
  });

  const student2 = await User.create({
    name: 'Priya Patel',
    email: 'priya.patel@learnhub.dev',
    password: DEFAULT_DEV_PASSWORD,
    role: 'STUDENT',
    status: 'ACTIVE',
    bio: 'Computer science graduate focusing on distributed systems and data engineering.',
  });

  const student3 = await User.create({
    name: 'Jordan Kim',
    email: 'jordan.kim@learnhub.dev',
    password: DEFAULT_DEV_PASSWORD,
    role: 'STUDENT',
    status: 'ACTIVE',
    bio: 'Product designer learning frontend engineering and accessibility.',
  });

  // 2. Categories
  const categories = await Category.insertMany([
    {
      name: 'Web Development',
      description: 'Modern frontend, backend, REST APIs, and full-stack JavaScript architectures.',
    },
    {
      name: 'Data Science & AI',
      description: 'Data analysis, machine learning foundations, and applied analytics workflows.',
    },
    {
      name: 'Cloud & DevOps',
      description: 'Containerization, CI/CD pipelines, cloud deployments, and observability.',
    },
    {
      name: 'UI/UX Design',
      description: 'Design systems, responsive interfaces, accessibility, and user research.',
    },
    {
      name: 'Cybersecurity',
      description: 'Application security, authentication patterns, and OWASP best practices.',
    },
  ]);

  const [webCat, dataCat, cloudCat, designCat, secCat] = categories;

  // 3. Courses (6 Published + 1 Draft)
  const courseSpecs = [
    {
      title: 'Full-Stack MERN Architecture from Scratch',
      shortDescription: 'Design and ship production-ready MongoDB, Express, React, and Node.js applications.',
      description:
        'Master the complete MERN stack through hands-on architecture, RESTful API design, JWT authentication, Mongoose modeling, and modern React state management.',
      category: webCat._id,
      difficulty: 'INTERMEDIATE',
      instructor: instructor1._id,
      learningObjectives: [
        'Model relational and embedded schemas in MongoDB with Mongoose',
        'Build secure REST APIs with Express middleware and validation',
        'Create responsive React interfaces with protected role-based routes',
      ],
      prerequisites: ['Basic JavaScript ES6+ knowledge', 'HTML & CSS fundamentals'],
      estimatedDuration: '14 hours',
      status: 'PUBLISHED',
      publishedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
      sections: [
        {
          title: 'Backend Foundations & MongoDB Modeling',
          description: 'Set up Express architecture, middleware, and Mongoose collections.',
          lessons: [
            {
              title: 'Project Structure & Express Setup',
              content:
                'Organize controllers, services, routes, and centralized error middleware so your API scales cleanly without monolithic server files.',
              videoUrl: 'https://www.youtube.com/watch?v=Oe421EPjeBE',
              resourceUrl: 'https://expressjs.com/en/guide/routing.html',
              duration: 22,
            },
            {
              title: 'Designing Mongoose Schemas & Indexes',
              content:
                'Learn when to reference vs embed documents, define compound unique indexes, and prevent sensitive fields like password hashes from leaking.',
              videoUrl: 'https://www.youtube.com/watch?v=DZBGEVgL2eE',
              resourceUrl: 'https://mongoosejs.com/docs/guide.html',
              duration: 28,
            },
          ],
        },
        {
          title: 'Frontend Integration & Protected Workflows',
          description: 'Connect React + Vite to your Express API with Axios interceptors.',
          lessons: [
            {
              title: 'AuthContext & Role-Based Route Guards',
              content:
                'Store JWT tokens safely, hydrate authenticated user state on load, and enforce role-based navigation on top of backend RBAC checks.',
              videoUrl: 'https://www.youtube.com/watch?v=brcHK3P6ChQ',
              resourceUrl: 'https://reactrouter.com/en/main',
              duration: 25,
            },
          ],
        },
      ],
      quiz: {
        title: 'MERN Architecture Check',
        description: 'Verify your understanding of Express middleware, Mongoose indexes, and JWT security.',
        duration: 15,
        passingPercentage: 60,
        maxAttempts: 3,
        questions: [
          {
            questionText: 'Which Mongoose option ensures the password field is excluded from default queries?',
            options: ['hidden: true', 'select: false', 'private: true', 'omit: true'],
            correctAnswer: 1,
            marks: 2,
          },
          {
            questionText: 'Where should role-based authorization always be enforced?',
            options: [
              'Only in React route guards',
              'Only in localStorage',
              'On the backend using verified user data from the database',
              'Inside CSS classes',
            ],
            correctAnswer: 2,
            marks: 2,
          },
          {
            questionText: 'Which HTTP status code best represents a duplicate enrollment conflict?',
            options: ['200 OK', '404 Not Found', '409 Conflict', '500 Internal Server Error'],
            correctAnswer: 2,
            marks: 1,
          },
        ],
      },
    },
    {
      title: 'React 18 & Modern UI Engineering',
      shortDescription: 'Build fast, accessible component libraries with React, Tailwind CSS, and React Hook Form.',
      description:
        'Dive into modern React component patterns, custom hooks, accessible form validation, dark mode theming, and clean component testing with Vitest.',
      category: webCat._id,
      difficulty: 'BEGINNER',
      instructor: instructor1._id,
      learningObjectives: [
        'Structure reusable presentational and container components',
        'Build validated forms with React Hook Form',
        'Write reliable UI tests using React Testing Library',
      ],
      prerequisites: ['Basic HTML, CSS, and JavaScript'],
      estimatedDuration: '10 hours',
      status: 'PUBLISHED',
      publishedAt: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000),
      sections: [
        {
          title: 'Component Architecture & State',
          description: 'Master hooks, context, and layout composition.',
          lessons: [
            {
              title: 'Thinking in Reusable Components',
              content:
                'Separate layout shells, form primitives, and domain cards so pages remain concise and maintainable.',
              videoUrl: 'https://www.youtube.com/watch?v=SqcY0GlETPk',
              duration: 18,
            },
            {
              title: 'Accessible Forms & Validation States',
              content:
                'Pair React Hook Form with clear inline error feedback, loading indicators, and keyboard accessibility.',
              duration: 24,
            },
          ],
        },
      ],
      quiz: {
        title: 'React Fundamentals Quiz',
        description: 'Test your knowledge of React hooks, Context API, and testing.',
        duration: 10,
        passingPercentage: 60,
        maxAttempts: 3,
        questions: [
          {
            questionText: 'What is the primary purpose of React Testing Library?',
            options: [
              'Testing internal private state directly',
              'Testing components the way users interact with them',
              'Compiling Tailwind CSS',
              'Managing database migrations',
            ],
            correctAnswer: 1,
            marks: 1,
          },
          {
            questionText: 'Which hook lets components subscribe to shared AuthContext state?',
            options: ['useEffect', 'useRef', 'useContext', 'useReducer'],
            correctAnswer: 2,
            marks: 1,
          },
        ],
      },
    },
    {
      title: 'Applied Data Analytics & Visualization',
      shortDescription: 'Transform raw operational datasets into clear metrics, cohorts, and executive dashboards.',
      description:
        'Learn how to clean datasets, write MongoDB aggregation pipelines, and present actionable enrollment and engagement insights.',
      category: dataCat._id,
      difficulty: 'INTERMEDIATE',
      instructor: instructor2._id,
      learningObjectives: [
        'Write multi-stage aggregation pipelines for KPIs and time series',
        'Avoid misleading chart scales and noisy metrics',
      ],
      prerequisites: ['Basic familiarity with JSON and spreadsheets'],
      estimatedDuration: '8 hours',
      status: 'PUBLISHED',
      publishedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      sections: [
        {
          title: 'Aggregation Pipelines & KPIs',
          description: 'Compute time-series trends and cohort completion rates.',
          lessons: [
            {
              title: 'Grouping & Lookup Stages in MongoDB',
              content:
                'Use $match, $lookup, and $group to summarize enrollments by category and month directly in the database.',
              duration: 20,
            },
          ],
        },
      ],
      quiz: {
        title: 'Analytics & Aggregation Quiz',
        description: 'Check your understanding of aggregation stages and chart design.',
        duration: 10,
        passingPercentage: 70,
        maxAttempts: 2,
        questions: [
          {
            questionText: 'Which MongoDB aggregation stage joins documents from another collection?',
            options: ['$join', '$lookup', '$mergeDocs', '$populate'],
            correctAnswer: 1,
            marks: 1,
          },
          {
            questionText: 'Why place $match early in an aggregation pipeline?',
            options: [
              'It formats dates into strings',
              'It reduces the number of documents processed by later stages',
              'It creates a new collection automatically',
              'It disables indexes',
            ],
            correctAnswer: 1,
            marks: 1,
          },
        ],
      },
    },
    {
      title: 'Cloud Deployment & Production Operations',
      shortDescription: 'Deploy full-stack Node.js and React apps cleanly using Render, Vercel, and MongoDB Atlas.',
      description:
        'Configure environment secrets, CORS policies, MongoDB Atlas network access, persistent media storage, and health checks for reliable deployments.',
      category: cloudCat._id,
      difficulty: 'INTERMEDIATE',
      instructor: instructor2._id,
      learningObjectives: [
        'Configure CORS and environment variables safely per environment',
        'Set up MongoDB Atlas clusters with least-privilege database users',
      ],
      prerequisites: ['Familiarity with Git and Node.js'],
      estimatedDuration: '7 hours',
      status: 'PUBLISHED',
      publishedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      sections: [
        {
          title: 'Environment & Database Readiness',
          description: 'Prepare your MERN app for cloud hosting.',
          lessons: [
            {
              title: 'Securing Secrets & Atlas Connections',
              content:
                'Never commit .env files. Use .env.example templates and platform secret managers across Vercel and Render.',
              duration: 16,
            },
          ],
        },
      ],
    },
    {
      title: 'Design Systems for Educational SaaS',
      shortDescription: 'Craft calm, legible learning dashboards with consistent spacing, typography, and themes.',
      description:
        'Learn how to build cohesive light and dark theme tokens, accessible contrast ratios, responsive navigation sidebars, and clear course card hierarchies.',
      category: designCat._id,
      difficulty: 'BEGINNER',
      instructor: instructor1._id,
      learningObjectives: [
        'Define scalable color, spacing, and typography tokens',
        'Design distraction-free course reading and quiz views',
      ],
      prerequisites: ['None'],
      estimatedDuration: '6 hours',
      status: 'PUBLISHED',
      publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      sections: [
        {
          title: 'Visual Hierarchy & Accessibility',
          description: 'Balance information density with clarity.',
          lessons: [
            {
              title: 'Designing Cards, Tables & Empty States',
              content:
                'Every empty state should explain what is missing and provide a clear next action rather than leaving blank whitespace.',
              duration: 19,
            },
          ],
        },
      ],
    },
    {
      title: 'Web Application Security Essentials',
      shortDescription: 'Protect APIs against broken access control, injection, unsafe file uploads, and token leaks.',
      description:
        'Practical security engineering for Node.js/Express developers covering bcrypt password hashing, JWT validation, Multer MIME checks, and ownership enforcement.',
      category: secCat._id,
      difficulty: 'ADVANCED',
      instructor: instructor2._id,
      learningObjectives: [
        'Prevent IDOR and privilege escalation with ownership checks',
        'Validate file uploads strictly by MIME type, extension, and size',
      ],
      prerequisites: ['Experience building REST APIs'],
      estimatedDuration: '9 hours',
      status: 'PUBLISHED',
      publishedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      sections: [
        {
          title: 'Authentication & Access Control',
          description: 'Eliminate common OWASP API vulnerabilities.',
          lessons: [
            {
              title: 'Defending Against Privilege Escalation',
              content:
                'Always inspect req.user loaded from the database rather than trusting role fields in request bodies or unverified payloads.',
              duration: 26,
            },
          ],
        },
      ],
    },
    {
      title: 'Automated Testing with Jest & Supertest (Draft)',
      shortDescription: 'Upcoming course covering integration testing and mocking strategies for Express APIs.',
      description: 'Draft curriculum currently being authored by Dr. Sarah Chen.',
      category: webCat._id,
      difficulty: 'INTERMEDIATE',
      instructor: instructor1._id,
      learningObjectives: ['Write isolated API integration tests'],
      prerequisites: ['Express.js fundamentals'],
      estimatedDuration: '5 hours',
      status: 'DRAFT',
      sections: [],
    },
  ];

  const createdCourses = [];
  const createdLessonsByCourse = new Map();
  const createdQuizzesByCourse = new Map();

  for (const spec of courseSpecs) {
    const course = await Course.create({
      title: spec.title,
      shortDescription: spec.shortDescription,
      description: spec.description,
      category: spec.category,
      difficulty: spec.difficulty,
      instructor: spec.instructor,
      learningObjectives: spec.learningObjectives,
      prerequisites: spec.prerequisites,
      estimatedDuration: spec.estimatedDuration,
      status: spec.status,
      publishedAt: spec.publishedAt || null,
    });
    createdCourses.push(course);

    const courseLessons = [];
    for (let sIdx = 0; sIdx < spec.sections.length; sIdx++) {
      const secSpec = spec.sections[sIdx];
      const section = await Section.create({
        course: course._id,
        title: secSpec.title,
        description: secSpec.description,
        order: sIdx + 1,
      });

      for (let lIdx = 0; lIdx < secSpec.lessons.length; lIdx++) {
        const lesSpec = secSpec.lessons[lIdx];
        const lesson = await Lesson.create({
          course: course._id,
          section: section._id,
          title: lesSpec.title,
          content: lesSpec.content,
          videoUrl: lesSpec.videoUrl || '',
          resourceUrl: lesSpec.resourceUrl || '',
          duration: lesSpec.duration || 15,
          order: lIdx + 1,
        });
        courseLessons.push(lesson);
      }
    }
    createdLessonsByCourse.set(course._id.toString(), courseLessons);

    if (spec.quiz) {
      const quiz = await Quiz.create({
        course: course._id,
        title: spec.quiz.title,
        description: spec.quiz.description,
        duration: spec.quiz.duration,
        passingPercentage: spec.quiz.passingPercentage,
        maxAttempts: spec.quiz.maxAttempts,
        questions: spec.quiz.questions,
      });
      createdQuizzesByCourse.set(course._id.toString(), quiz);
    }
  }

  // 4. Sample Enrollments & Quiz Attempts
  const mernCourse = createdCourses[0];
  const reactCourse = createdCourses[1];
  const dataCourse = createdCourses[2];
  const designCourse = createdCourses[4];

  const mernLessons = createdLessonsByCourse.get(mernCourse._id.toString());
  const reactLessons = createdLessonsByCourse.get(reactCourse._id.toString());

  await Enrollment.create({
    student: student1._id,
    course: mernCourse._id,
    enrolledAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
    status: 'ACTIVE',
    progressPercentage: 67,
    completedLessons: [mernLessons[0]._id, mernLessons[1]._id],
    lastAccessedLesson: mernLessons[2]._id,
  });

  await Enrollment.create({
    student: student1._id,
    course: reactCourse._id,
    enrolledAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
    status: 'COMPLETED',
    progressPercentage: 100,
    completedLessons: reactLessons.map((l) => l._id),
    lastAccessedLesson: reactLessons[reactLessons.length - 1]._id,
    completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
  });

  await Enrollment.create({
    student: student2._id,
    course: mernCourse._id,
    enrolledAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    status: 'ACTIVE',
    progressPercentage: 33,
    completedLessons: [mernLessons[0]._id],
    lastAccessedLesson: mernLessons[1]._id,
  });

  await Enrollment.create({
    student: student2._id,
    course: dataCourse._id,
    enrolledAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
    status: 'ACTIVE',
    progressPercentage: 0,
  });

  await Enrollment.create({
    student: student3._id,
    course: designCourse._id,
    enrolledAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    status: 'ACTIVE',
    progressPercentage: 0,
  });

  const reactQuiz = createdQuizzesByCourse.get(reactCourse._id.toString());
  if (reactQuiz) {
    await QuizAttempt.create({
      student: student1._id,
      quiz: reactQuiz._id,
      answers: reactQuiz.questions.map((q) => ({
        questionId: q._id,
        selectedOption: q.correctAnswer,
      })),
      score: 2,
      totalMarks: 2,
      percentage: 100,
      passed: true,
      attemptNumber: 1,
    });
  }

  // 5. Announcements
  await Announcement.insertMany([
    {
      title: 'Welcome to LearnHub!',
      message:
        'Explore our newly published MERN, Cloud, Design, and Security tracks. Track your progress and test your knowledge with interactive quizzes.',
      createdBy: admin._id,
      targetAudience: 'ALL',
    },
    {
      title: 'New Quiz Attempt History Available',
      message:
        'Students can now review question-by-question answer breakdowns after every quiz submission.',
      createdBy: admin._id,
      targetAudience: 'STUDENTS',
    },
    {
      title: 'Instructor Course Guidelines Updated',
      message:
        'Please include clear learning objectives and estimated duration before publishing new courses.',
      createdBy: admin._id,
      targetAudience: 'INSTRUCTORS',
    },
  ]);

  console.log('LearnHub database seeded successfully.');
  await mongoose.disconnect();
};

seedDatabase().catch(async (err) => {
  console.error('Seeding error:', err);
  await mongoose.disconnect();
  process.exit(1);
});
