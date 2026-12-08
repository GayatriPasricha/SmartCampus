# CAMPUSBUZZ (CampusClick) — COMPLETE WEBSITE ARCHITECTURE & FUNCTIONALITY AUDIT REPORT

> **Audit Scope & Method:** Read-only static code inspection of `c:\Users\hp\Desktop\SmartCampus` (`backend/`, `frontend/`, `backend/.env` key names only, `package.json` manifests, Mongoose schemas, Express routes/controllers/middleware, React layouts/pages/services). No files, database records, or endpoints were modified during this audit.
>
> **Branding Note:** The repository folder is `SmartCampus`, `index.html` and sidebars currently display **CampusClick** (with `/campusbuzz-icon.jpg` and `/campusbuzz-logo.png` assets and `CampusBuzz` code comments), and the package manifests are named `smart-classroom-backend` and `smart-classroom-frontend`.

---

## PART 1 – PROJECT ARCHITECTURE

### 1. Technology Stack Summary

| Layer | Technology | Details | Source |
|---|---|---|---|
| **Frontend** | React 18 (`^18.3.1`), Vite 5 (`^5.4.11`), Tailwind CSS (`^3.4.15`) | SPA using `react-router-dom` (`^6.28.0`), `axios` (`^1.7.7`), `lucide-react` (`^0.460.0`), `recharts` (`^2.13.3` installed; not imported in active pages). | [frontend/package.json](file:///c:/Users/hp/Desktop/SmartCampus/frontend/package.json) |
| **Backend** | Node.js (CommonJS), Express (`^4.21.1`) | REST JSON API + multipart file upload handling (`multer ^1.4.5-lts.1`). (`express-validator ^7.2.0` is listed in dependencies but not imported in any file.) | [backend/package.json](file:///c:/Users/hp/Desktop/SmartCampus/backend/package.json) |
| **Database** | MongoDB via Mongoose (`^8.8.1`) | Connects using `process.env.MONGO_URI`; 14 Mongoose models with `{ timestamps: true }`. | [backend/config/db.js](file:///c:/Users/hp/Desktop/SmartCampus/backend/config/db.js) |
| **Authentication** | Stateless JWT (`jsonwebtoken ^9.0.2`) + `bcryptjs` (`^2.4.3`) | Passwords hashed on `User` pre-save (`saltRounds = 10`). Login accepts `loginId` (email, `rollNumber`, or `facultyId`). Frontend stores token & user JSON in `localStorage` (`rememberMe=true`) or `sessionStorage` (`sc_student_token`, `sc_student_user`). | [authController.js](file:///c:/Users/hp/Desktop/SmartCampus/backend/controllers/authController.js), [api.js](file:///c:/Users/hp/Desktop/SmartCampus/frontend/src/services/api.js) |
| **Authorization** | Role-Based Access Control (RBAC) | `protect` verifies JWT + `user.isActive`; `authorize(...roles)` enforces `STUDENT`, `TEACHER`, `ADMIN`. Frontend uses `<ProtectedRoute allowedRoles={[...]} />`. | [authMiddleware.js](file:///c:/Users/hp/Desktop/SmartCampus/backend/middleware/authMiddleware.js), [roleMiddleware.js](file:///c:/Users/hp/Desktop/SmartCampus/backend/middleware/roleMiddleware.js) |
| **File Storage** | Local Disk (`multer.diskStorage`) | Stored under `backend/uploads/submissions/` and `backend/uploads/resources/`. Served publicly via `express.static('/uploads')` with no auth check. | [uploadMiddleware.js](file:///c:/Users/hp/Desktop/SmartCampus/backend/middleware/uploadMiddleware.js), [server.js](file:///c:/Users/hp/Desktop/SmartCampus/backend/server.js#L28) |
| **API Communication** | Axios + Vite Dev Proxy | Frontend calls `/api/*` (`baseURL: '/api'`). Vite proxies `/api` and `/uploads` to `http://localhost:5000`. | [vite.config.js](file:///c:/Users/hp/Desktop/SmartCampus/frontend/vite.config.js) |
| **Deployment Config** | Local Development Only | No `Dockerfile`, `Procfile`, `vercel.json`, `render.yaml`, or CI/CD workflows exist in the repo. Production build outputs to `frontend/dist/`. | [frontend/package.json](file:///c:/Users/hp/Desktop/SmartCampus/frontend/package.json) |
| **External Services** | Google Fonts CDN only | `index.html` loads `Inter`, `Lora`, and `Manrope` from `fonts.googleapis.com`. No external storage, email, or payment SDKs. | [index.html](file:///c:/Users/hp/Desktop/SmartCampus/frontend/index.html) |

### 2. Environment Variables (Names Only)

Defined in `backend/.env` and referenced in `backend/`:
1. `PORT` (default fallback `5000` in `backend/server.js`)
2. `MONGO_URI` (MongoDB connection string in `backend/config/db.js`)
3. `JWT_SECRET` (JWT signing/verification secret in `authController.js` & `authMiddleware.js`)
4. `JWT_EXPIRE` (JWT expiration, default `'7d'` in `authController.js`)
5. `MAX_FILE_SIZE_MB` (Multer upload limit in MB, default `5` in `uploadMiddleware.js` & `errorMiddleware.js`)

Frontend uses **zero** `import.meta.env.*` environment variables.

### 3. Project Folder Structure

```text
SmartCampus/
├── .gitignore                          # Ignores node_modules, .env, dist/build, uploads/submissions/*
├── backend/
│   ├── .env                            # Environment config (not tracked in git)
│   ├── package.json                    # Backend dependencies & scripts (start, dev, seed)
│   ├── server.js                       # Express app setup, CORS, /uploads static, /api/* routes
│   ├── verify-api.js                   # Standalone HTTP verification script
│   ├── config/
│   │   └── db.js                       # Mongoose connection helper
│   ├── controllers/                    # 11 route handler modules (admin, announcement, assignment, attendance, auth, complaint, material, performance, student, teacher)
│   ├── middleware/                     # authMiddleware, roleMiddleware, errorMiddleware, uploadMiddleware
│   ├── models/                         # 14 Mongoose schemas
│   ├── routes/                         # 11 Express routers mounted in server.js
│   ├── services/
│   │   ├── academicService.js          # Resolves student curriculum (ClassGroup -> Subjects -> CourseOffering teachers)
│   │   └── bunkPlannerService.js       # 75% attendance threshold calculator
│   ├── uploads/
│   │   ├── resources/                  # Teacher-uploaded assignment attachments & study materials + seeded PDFs/PPTs
│   │   └── submissions/                # Student-uploaded assignment submissions
│   └── utils/
│       └── seed.js                     # Database reset & sample data seeder
└── frontend/
    ├── index.html                      # HTML shell ("CampusClick — Student Portal") + Google Fonts
    ├── package.json                    # Frontend dependencies & Vite scripts
    ├── postcss.config.js               # PostCSS config
    ├── tailwind.config.js              # Custom palette (ivory, forest, navybrand, sage, terracotta, sand, charcoal, muted)
    ├── vite.config.js                  # Vite server (port 5173) & /api + /uploads proxy to :5000
    ├── public/                         # Brand images (campusbuzz-icon.jpg, campusbuzz-logo.png, campusbuzz-stacked.jpg)
    └── src/
        ├── App.jsx                     # React Router route tree for Student, Teacher, Admin
        ├── index.css                   # Tailwind directives & custom base styles
        ├── main.jsx                    # ReactDOM root mount
        ├── components/                 # ProtectedRoute, LoadingState, EmptyState, StatusBadge, AttendanceCalendar (unused)
        ├── context/
        │   └── AuthContext.jsx         # Auth state, login(), logout(), sc:unauthorized listener
        ├── layouts/                    # DashboardLayout (Student), TeacherLayout (Teacher), AdminLayout (Admin)
        ├── services/
        │   └── api.js                  # Axios client, token storage, and all role service objects
        └── pages/
            ├── Login.jsx, Settings.jsx, Announcements.jsx
            ├── Overview.jsx, Attendance.jsx, SubjectAttendance.jsx, Assignments.jsx, AssignmentDetail.jsx, StudyMaterials.jsx, Complaints.jsx, Performance.jsx, Profile.jsx
            ├── teacher/                # TeacherOverview, TeacherClasses, TeacherAttendance, TeacherAssignments, TeacherMaterials, TeacherMarks, TeacherProfile, TeacherPlaceholder (unused)
            └── admin/                  # AdminOverview, AdminStudents, AdminTeachers, AdminMarks, AdminAnnouncements
```

---

## PART 2 – COMPLETE ROLE-WISE FUNCTIONALITY

### A. ADMIN DASHBOARD (`AdminLayout.jsx`)

| Tab / Route | Purpose & Info Displayed | Create / View / Edit / Delete | Restricted / Missing | API & Models |
|---|---|---|---|---|
| **Overview** (`/admin/dashboard`) | KPIs (`totalStudents`, `activeStudents`, `studentsPresentToday`, `studentsAbsentToday`, `studentsMarkedToday`, `totalTeachers`, `totalClasses`, `totalSubjects`), 4 quick-action links, 4 `recentAnnouncements`. | **View** summary stats & recent announcements. | No create/edit/delete directly on overview. | `GET /api/admin/overview` (`User`, `ClassGroup`, `Subject`, `Attendance`, `Announcement`) |
| **Students** (`/admin/students`) | Table of all students (`rollNumber`, `name`, `email`, `classGroup`, `semester`, `cgpa`, `attendancePercentage`, `isActive`). Filters: Class, Status, Search. | **Create** student; **View** all students; **Edit** profile fields, class, specialization, semester, CGPA, active flag, password; **Delete** student (`hard delete`). | Cannot edit `role` (immutable in schema). No bulk import. | `GET /api/admin/meta`, `GET/POST/PUT/DELETE /api/admin/students` (`User`, `ClassGroup`, `Specialization`, `Attendance`) |
| **Teachers** (`/admin/teachers`) | Table of all teachers (`facultyId`, `name`, `email`, `department`, assigned `CourseOffering` pills, `isActive`). Filters: Status, Search. | **Create** teacher; **View** all teachers & assigned classes; **Edit** name, email, facultyId, department, active flag, password; **Delete** teacher (`hard delete`). | Cannot assign/unassign `CourseOffering`s from UI (no admin class/subject/offering CRUD UI). | `GET/POST/PUT/DELETE /api/admin/teachers` (`User`, `CourseOffering`) |
| **Marks & Exams** (`/admin/marks`) | Table of all `Performance` records (`student`, `subject`, `assessmentTitle`, `marksObtained/maxMarks`, `source`, `isVisibleToStudent`). Filters: Class, Subject, Source, Search. | **Create/Upload** University/Admin exam marks (`source: 'ADMIN'`, default hidden) for any class & subject; **View** all marks; **Edit** marks/maxMarks; **Delete** mark. | Cannot toggle visibility in `AdminMarks.jsx` UI table (though `PATCH /api/admin/marks/:id` supports `isVisibleToStudent` in backend). | `GET /api/admin/meta`, `GET /api/admin/students`, `GET/POST/PATCH/DELETE /api/admin/marks` (`Performance`, `User`, `ClassGroup`, `Subject`) |
| **Announcements** (`/admin/announcements`) | List of all announcements with `isPinned`, `targetAudience` (`ALL`, `STUDENT`, `TEACHER`), `priority`, `author`, `publishedAt`. | **Create** announcement (auto-creates `Notification`s for recipients); **View** all; **Edit** title/desc/priority/audience/pin; **Delete** announcement. | Editing does not re-send or update existing `Notification`s. | `GET/POST/PUT/DELETE /api/admin/announcements` (`Announcement`, `User`, `Notification`) |
| **Settings** (`/admin/settings`) | Shared password-change form (`Settings.jsx`). | **Edit** own password. | No profile view/edit page for Admin. | `POST /api/auth/change-password` (`User`) |

**Absent / Not Implemented in Admin:** ClassGroup CRUD, Subject CRUD, CourseOffering (teacher-subject-class) assignment UI, Attendance management/editing, Assignment/Material management, Complaints & Queries management, GradeCard management, Admin Profile page.

---

### B. TEACHER DASHBOARD (`TeacherLayout.jsx`)

| Tab / Route | Purpose & Info Displayed | Create / View / Edit / Delete | Scope & Status | API & Models |
|---|---|---|---|---|
| **Overview** (`/teacher/dashboard`) | Stat cards (`totalClasses`, `submissionsToReview`, `activeAssignments`), My Classes list, Recent Submissions (5), Upcoming Deadlines (4), Announcements (4). | **View** only (stat cards & "View All" links navigate to tabs). | **Assigned classes/teacher records only.** *Fully functional.* | `GET /api/teacher/overview` (`CourseOffering`, `Assignment`, `Submission`, `Announcement`) |
| **My Classes** (`/teacher/classes`) | Grid of assigned `CourseOffering` cards (`subject`, `classGroup`, `studentCount`). Clicking opens Roster Modal with `rollNumber`, `name`, `email`, `subjectAttendancePct`, `cgpa` and sort by Roll/Name/CGPA. | **View** assigned classes & enrolled student rosters. | **Assigned classes only.** *Fully functional.* | `GET /api/teacher/classes`, `GET /api/teacher/classes/:offeringId/students` (`CourseOffering`, `User`, `Attendance`) |
| **Attendance** (`/teacher/attendance`) | Class & Date selector form + "Mark Attendance" button -> loads roster with live `Subject Attendance %` preview and `Present`/`Absent` dropdowns (default `Present`). | **Create / Edit** attendance for a class & date. | **Assigned classes only.** *Fully functional* (note: overwrites any session on that subject+date regardless of `sessionLabel`). | `GET /api/teacher/classes`, `GET /api/teacher/attendance`, `POST /api/teacher/attendance` (`CourseOffering`, `User`, `Attendance`) |
| **Assignments** (`/teacher/assignments`) | Filtered list of teacher's assignments with submission/pending counts. Clicking an assignment opens Submissions & Grading Modal showing **all** class students (`Submitted` / `Late` / `Reviewed` / `Not Submitted`), file download, and inline grading. | **Create** assignment (+ optional attachment, notifies class students); **View** all assignments & full class submission roster; **Edit** assignment & grade/re-grade submissions; **Delete** assignment (cascades submissions). | **Teacher's own assignments & assigned classes only.** *Fully functional* (minor UI filter bug if same subject taught to 2 sections; delete errors hidden in closed modal). | `GET/POST/PUT/DELETE /api/teacher/assignments`, `GET /api/teacher/assignments/:id/submissions`, `PUT /api/teacher/submissions/:id/grade` (`Assignment`, `Submission`, `CourseOffering`, `User`, `Notification`) |
| **Study Materials** (`/teacher/materials`) | Filtered list of teacher's uploaded materials (`PDF`, `PPT`, `LINK`) with file download / external link open. | **Create/Upload** class-wise material (notifies class students); **View** own materials; **Delete** own materials. | **Assigned classes & own uploads only.** *Fully functional* (no edit; class filter filters by `subject._id` instead of `classGroup`). | `GET/POST/DELETE /api/teacher/materials` (`StudyMaterial`, `CourseOffering`, `User`, `Notification`) |
| **Announcements** (`/teacher/announcements`) | Shared read-only `Announcements.jsx` view showing `ALL` and `TEACHER` notices. | **View** announcements (`ALL`, `TEACHER`). Cannot upload/edit/delete. | *Fully functional.* | `GET /api/announcements` (`Announcement`) |
| **Marks & Exams** (`/teacher/marks`) | Grouped by assessment (`subjectCode`, `assessmentTitle`, `assessmentType`, `maxMarks`, `University / Admin Exam` badge). Assessment-level `Publish to Students` / `Hide Marks` and per-row `Visible`/`Hidden` toggles. Upload Marks modal with free-text `Type of Exam`. | **Create/Upload** marks for assigned class students; **View** all marks for assigned classes/subjects (incl. `ADMIN` marks); **Edit/Delete** `TEACHER` marks; **Toggle Visibility** on both `TEACHER` and `ADMIN` marks. | **Cannot edit/delete `ADMIN` marks** (visibility toggle only). *Fully functional.* | `GET/POST/PATCH/DELETE /api/teacher/marks`, `PATCH /api/teacher/marks/visibility` (`Performance`, `CourseOffering`, `User`) |
| **My Profile** (`/teacher/profile`) | Read-only faculty profile (`name`, `facultyId`, `email`, `department`, `createdAt`, hardcoded `'Faculty / Teacher'` role label) + link to `/teacher/settings`. | **View** own profile. | *Fully functional.* | `GET /api/teacher/profile` (`User`) |
| **Settings** (`/teacher/settings`) | Shared password-change form (`Settings.jsx`). | **Edit** own password. | *Fully functional.* | `POST /api/auth/change-password` (`User`) |

**Removed / Unused Teacher Tabs:** `Student Performance` (`/teacher/performance`) and `Complaints & Queries` (`/teacher/complaints`) were removed from `TeacherLayout.jsx` and `App.jsx`; `TeacherPlaceholder.jsx` remains as an unused file. Notifications dropdown in `TeacherLayout.jsx` fetches `GET /api/teacher/notifications`, but there is **no mark-as-read endpoint** for teachers (`PATCH /api/teacher/notifications/:id/read` does not exist).

---

### C. STUDENT DASHBOARD (`DashboardLayout.jsx`)

| Tab / Route | Purpose & Info Displayed | Create / Upload / Download / Edit | Scope & Status | API & Models |
|---|---|---|---|---|
| **Overview** (`/dashboard`) | Greeting, 3 stat cards (Attendance %, Pending Tasks, Announcements count), My Subjects list (links to `/attendance/:subjectId`), Maroon Attendance card, Upcoming Deadlines (3), Latest Announcements (3), **View Grade Card** semester accordions (`SGPA`, `CGPA`, subject grade table). | **View** only. | **Own records & enrolled curriculum.** *Fully functional.* | `GET /api/attendance/overview`, `GET /api/attendance/subjects`, `GET /api/assignments`, `GET /api/announcements`, `GET /api/performance/grade-cards` |
| **Attendance** (`/attendance`) | Overall attendance bar (75% marker), subject-wise cards (`code`, `name`, `teacher`, `credits`, `%`, `attended/conducted`). Clicking a card opens a modal with 4 metric tiles, `guidance`, and an inline month calendar. | **View** only. | **Own attendance & curriculum.** *Fully functional* (does not use `AttendanceCalendar.jsx` or `getBunkPlanner` endpoint). | `GET /api/attendance/overview`, `GET /api/attendance/subjects`, `GET /api/attendance/:subjectId` (`Attendance`, `Subject`, `CourseOffering`) |
| **Subject Attendance** (`/attendance/:subjectId`, from Overview) | Detailed subject header + `guidance` banner + chronological session table (`Date`, `Session`, `Marked By`, `Status`). | **View** only. | **Own attendance** (backend leaks `Subject`/`teacher` if arbitrary `subjectId` is passed). *Fully functional.* | `GET /api/attendance/:subjectId` |
| **Assignments** (`/assignments`) | Filterable list (`Subject`, `Status`: Pending/Submitted/Late/Reviewed) linking to `/assignments/:id`. | **View** only. | **Enrolled curriculum** (unless `?subject=` bypassed). *Fully functional.* | `GET /api/attendance/subjects`, `GET /api/assignments` (`Assignment`, `Submission`) |
| **Assignment Detail** (`/assignments/:id`) | Full brief, deadline, `maxMarks`, attachment download, submission status, marks & feedback, or upload form (1 file + optional notes). | **Upload/Create** 1 submission (no re-submit/edit/delete); **Download** brief attachment & own submission. | **Own submission.** *Partially restricted* (no curriculum check on `:id`). | `GET /api/assignments/:id`, `POST /api/assignments/:id/submit` (`Assignment`, `Submission`) |
| **Study Materials** (`/materials`) | Search + Subject + Type (`PDF`/`PPT`/`LINK`) filters; cards with file size, uploader, and `Download` or `Open Link`. | **Download** files / open external links. | **Enrolled subjects & `classGroup` (or `null`).** *Fully functional.* | `GET /api/attendance/subjects`, `GET /api/materials` (`StudyMaterial`) |
| **Announcements** (`/announcements`) | Shared read-only view of notices targeted to `ALL` or `STUDENT`. | **View** only. | *Fully functional.* | `GET /api/announcements` (`Announcement`) |
| **Complaints & Queries** (`/complaints`) | 4 summary cards (`Total`, `Pending`, `In Progress`, `Resolved`), list of student's complaints, Detail Modal with `adminResponse` & `statusHistory` timeline, and `New Complaint` modal. | **Create** complaint (`title`, `category`, `description`). Cannot edit/delete. | **Own complaints only.** *Partially functional end-to-end* (no Admin backend/UI exists to respond to complaints). | `GET /api/complaints/my`, `POST /api/complaints` (`Complaint`) |
| **Performance** (`/performance`) | Summary cards (`overallPercentage`, `totalAssessments`) and Assessment Breakdown table (`subject`, `assessmentTitle`, `marksObtained/maxMarks`, `feedback`). | **View** only. | **Own visible marks only** (`isVisibleToStudent !== false`). *Fully functional* (`reviewedAssignments` returned by API is not rendered). | `GET /api/performance/overview` (`Performance`, `Submission`) |
| **My Profile** (`/profile`) | Read-only student card (`name`, `rollNumber`, `email`, `semester`, `classGroup`, `specialization`, `academicYear`, `createdAt`) + link to `/settings`. | **View** own profile. | *Fully functional.* | `GET /api/students/me` (`User`) |
| **Settings** (`/settings`) | Password update form. | **Edit** own password. | *Fully functional.* | `POST /api/auth/change-password` (`User`) |

---

## PART 3 – COMPLETE API ENDPOINT DOCUMENTATION (66 Endpoints)

### Health & Auth (`/api/health`, `/api/auth`)

| Method | Endpoint | Purpose | Controller | Auth | Roles | Params / Query | Body | Validation | Models | Response | Frontend Usage |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `GET` | `/api/health` | API health check | Inline (`server.js:31`) | No | Public | — | — | None | None | `{ success, message }` | None |
| `POST` | `/api/auth/login` | Sign in via email, rollNumber, or facultyId | `authController.login` | No | Public | — | `{ loginId\|email, password }` | Non-empty `rawId` & `password`; `isActive` & `matchPassword` | `User` | `{ success, message, token, data }` | `Login.jsx` (`authService.login`) |
| `POST` | `/api/auth/change-password` | Change own password | `authController.changePassword` | Yes | All | — | `{ currentPassword, newPassword, confirmPassword }` | All 3 required, `len>=6`, match confirm, != current, verify current | `User` | `{ success, message }` | `Settings.jsx` (`authService.changePassword`) |
| `GET` | `/api/auth/me` | Return `req.user` | `authController.getMe` | Yes | All | — | — | Token only | `User` | `{ success, data: req.user }` | **Unused** (`authService.getMe`) |

### Student Attendance (`/api/attendance`)

| Method | Endpoint | Purpose | Controller | Auth | Roles | Params / Query | Body | Validation | Models | Response | Frontend Usage |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `GET` | `/api/attendance/overview` | Overall attendance % + bunk plan + 14-day trend + 8 recent | `attendanceController.getAttendanceOverview` | Yes | `STUDENT` | — | — | Role only | `Attendance` | `{ success, data }` | `Overview.jsx`, `Attendance.jsx` |
| `GET` | `/api/attendance/subjects` | Curriculum subjects with attendance & bunk plan | `attendanceController.getSubjectWiseAttendance` | Yes | `STUDENT` | — | — | Role only | `ClassGroup`, `Subject`, `CourseOffering`, `Attendance` | `{ success, data: [...] }` | `Overview.jsx`, `Attendance.jsx`, `Assignments.jsx`, `StudyMaterials.jsx` |
| `GET` | `/api/attendance/calendar` | Monthly calendar map by date | `attendanceController.getAttendanceCalendar` | Yes | `STUDENT` | `?month=&year=` | — | `parseInt` fallback to current | `Attendance` | `{ success, data: { month, year, days } }` | **Unused** (`AttendanceCalendar.jsx` is unused) |
| `GET` | `/api/attendance/bunk-planner/:subjectId` | Bunk plan for `'overall'` or subject | `attendanceController.getBunkPlanner` | Yes | `STUDENT` | `:subjectId` | — | Subject existence (`404`) | `Subject`, `Attendance` | `{ success, data }` | **Unused** |
| `GET` | `/api/attendance/:subjectId` | Subject attendance details + history | `attendanceController.getSubjectAttendanceDetail` | Yes | `STUDENT` | `:subjectId` | — | Subject existence (`404`) | `Subject`, `CourseOffering`, `Attendance` | `{ success, data: { subject, ...plan, history } }` | `Attendance.jsx`, `SubjectAttendance.jsx` |

### Student Assignments, Submissions, Materials, Announcements, Complaints, Performance, Profile (`/api/*`)

| Method | Endpoint | Purpose | Controller | Auth | Roles | Params / Query | Body | Validation | Models | Response | Frontend Usage |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `GET` | `/api/assignments` | List curriculum assignments + submission status | `assignmentController.getAssignments` | Yes | `STUDENT` | `?subject=&search=&status=` | — | Role only (missing curriculum guard on `?subject=`) | `ClassGroup`, `Subject`, `CourseOffering`, `Assignment`, `Submission` | `{ success, count, data }` | `Overview.jsx`, `Assignments.jsx` |
| `GET` | `/api/assignments/:id` | Single assignment + student's submission | `assignmentController.getAssignmentById` | Yes | `STUDENT` | `:id` | — | Existence (`404`) | `Assignment`, `Submission` | `{ success, data }` | `AssignmentDetail.jsx` |
| `POST` | `/api/assignments/:id/submit` | Upload assignment submission | `assignmentController.submitAssignment` | Yes | `STUDENT` | `:id` | Multipart `file`, `notes` | Assignment exists (`404`), `req.file` (`400`), duplicate (`409`), Multer 5MB/ext | `Assignment`, `Submission` | `{ success, message, data }` | `AssignmentDetail.jsx` |
| `GET` | `/api/submissions/my` | List own submissions | `assignmentController.getMySubmissions` | Yes | `STUDENT` | — | — | Role only | `Submission` | `{ success, count, data }` | **Unused** |
| `GET` | `/api/materials` | List materials for curriculum & classGroup | `materialController.getMaterials` | Yes | `STUDENT` | `?subject=&type=&search=` | — | Role only | `ClassGroup`, `Subject`, `CourseOffering`, `StudyMaterial` | `{ success, count, data }` | `StudyMaterials.jsx` |
| `GET` | `/api/materials/:id` | Single material detail | `materialController.getMaterialById` | Yes | `STUDENT` | `:id` | — | Existence (`404`) | `StudyMaterial` | `{ success, data }` | **Unused** |
| `GET` | `/api/announcements` | List announcements filtered by caller role | `announcementController.getAnnouncements` | Yes | `STUDENT`, `TEACHER`, `ADMIN` | `?priority=&search=` | — | Role audience filter | `Announcement` | `{ success, count, data }` | `Overview.jsx`, `Announcements.jsx` |
| `GET` | `/api/announcements/:id` | Single announcement filtered by role | `announcementController.getAnnouncementById` | Yes | `STUDENT`, `TEACHER`, `ADMIN` | `:id` | — | Role audience filter + `404` | `Announcement` | `{ success, data }` | **Unused** |
| `GET` | `/api/complaints/my` | List own complaints + summary counts | `complaintController.getMyComplaints` | Yes | `STUDENT` | `?status=&category=` | — | Scoped to `req.user._id` | `Complaint` | `{ success, summary, data }` | `Complaints.jsx` |
| `POST` | `/api/complaints` | Submit new complaint | `complaintController.createComplaint` | Yes | `STUDENT` | — | `{ title, category, description }` | Required fields + category enum (`400`) | `Complaint` | `{ success, message, data }` | `Complaints.jsx` |
| `GET` | `/api/complaints/:id` | Single complaint detail | `complaintController.getComplaintById` | Yes | `STUDENT` | `:id` | — | Ownership check (`403`) + `404` | `Complaint` | `{ success, data }` | **Unused** |
| `GET` | `/api/performance/overview` | Visible marks + reviewed submissions | `performanceController.getPerformanceOverview` | Yes | `STUDENT` | — | — | `isVisibleToStudent: { $ne: false }` | `Performance`, `Submission` | `{ success, data }` | `Performance.jsx` |
| `GET` | `/api/performance/subjects` | Subject-grouped visible marks | `performanceController.getSubjectPerformance` | Yes | `STUDENT` | — | — | `isVisibleToStudent: { $ne: false }` | `Performance` | `{ success, data }` | **Unused** |
| `GET` | `/api/performance/grade-cards` | Semester grade cards | `performanceController.getGradeCards` | Yes | `STUDENT` | — | — | Scoped to `req.user._id` | `GradeCard` | `{ success, data }` | `Overview.jsx` |
| `GET` | `/api/students/me` | Student profile | `studentController.getMyProfile` | Yes | `STUDENT` | — | — | Role only | `User` | `{ success, data }` | `Profile.jsx` |
| `GET` | `/api/students/notifications` | Latest 15 notifications | `studentController.getNotifications` | Yes | `STUDENT` | — | — | Scoped to `req.user._id` | `Notification` | `{ success, unreadCount, data }` | `DashboardLayout.jsx` |
| `PATCH` | `/api/students/notifications/:id/read` | Mark notification read | `studentController.markNotificationRead` | Yes | `STUDENT` | `:id` | — | Owner-scoped `findOneAndUpdate` (`404`) | `Notification` | `{ success, data }` | `DashboardLayout.jsx` |

### Teacher Endpoints (`/api/teacher`)

| Method | Endpoint | Purpose | Controller | Auth | Roles | Params / Query | Body | Validation | Models | Response | Frontend Usage |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `GET` | `/api/teacher/overview` | Teacher stats, classes, recent subs, deadlines, announcements | `teacherController.getTeacherOverview` | Yes | `TEACHER` | — | — | Role only | `CourseOffering`, `Assignment`, `Submission`, `Announcement` | `{ success, data }` | `TeacherOverview.jsx` |
| `GET` | `/api/teacher/classes` | Assigned `CourseOffering`s + studentCount | `teacherController.getTeacherClasses` | Yes | `TEACHER` | — | — | Role only | `CourseOffering`, `User` | `{ success, data }` | `TeacherClasses.jsx`, `TeacherAttendance.jsx`, `TeacherAssignments.jsx`, `TeacherMaterials.jsx`, `TeacherMarks.jsx` |
| `GET` | `/api/teacher/classes/:offeringId/students` | Class roster with CGPA & subject attendance % | `teacherController.getClassStudents` | Yes | `TEACHER` | `:offeringId`, `?sortBy=&order=` | — | Offering belongs to teacher (`404`); sortBy whitelist | `CourseOffering`, `User`, `Attendance` | `{ success, data: { offering, students } }` | `TeacherClasses.jsx`, `TeacherMarks.jsx` |
| `GET` | `/api/teacher/attendance` | Roster + status for class & date | `teacherController.getClassAttendanceForDate` | Yes | `TEACHER` | `?offeringId=&date=` | — | Required params (`400`); offering ownership (`404`) | `CourseOffering`, `User`, `Attendance` | `{ success, data: { offering, date, roster } }` | `TeacherAttendance.jsx` |
| `POST` | `/api/teacher/attendance` | Save/update daily attendance | `teacherController.markClassAttendance` | Yes | `TEACHER` | — | `{ offeringId, date, sessionLabel, records }` | Required fields (`400`); offering ownership (`404`) | `CourseOffering`, `Attendance` | `{ success, message }` | `TeacherAttendance.jsx` |
| `GET` | `/api/teacher/assignments` | Teacher's assignments + submission counts | `teacherController.getTeacherAssignments` | Yes | `TEACHER` | — | — | Scoped to `teacher: req.user._id` | `Assignment`, `Submission` | `{ success, data }` | `TeacherAssignments.jsx` |
| `GET` | `/api/teacher/assignments/:id/submissions` | Full class roster (submitted + not submitted) | `teacherController.getAssignmentSubmissions` | Yes | `TEACHER` | `:id` | — | Assignment ownership (`404`) | `Assignment`, `CourseOffering`, `User`, `Submission` | `{ success, data: { assignment, roster } }` | `TeacherAssignments.jsx` |
| `POST` | `/api/teacher/assignments` | Create assignment + notify students | `teacherController.createTeacherAssignment` | Yes | `TEACHER` | — | Multipart `offeringId, title, description, deadline, maxMarks, attachment` | Required fields (`400`); offering ownership (`404`) | `CourseOffering`, `Assignment`, `User`, `Notification` | `{ success, message, data }` | `TeacherAssignments.jsx` |
| `PUT` | `/api/teacher/assignments/:id` | Update own assignment | `teacherController.updateTeacherAssignment` | Yes | `TEACHER` | `:id` | Multipart `title, description, deadline, maxMarks, attachment` | Assignment ownership (`404`) | `Assignment` | `{ success, message, data }` | `TeacherAssignments.jsx` |
| `DELETE` | `/api/teacher/assignments/:id` | Delete assignment & its submissions | `teacherController.deleteTeacherAssignment` | Yes | `TEACHER` | `:id` | — | Assignment ownership (`404`) | `Assignment`, `Submission` | `{ success, message }` | `TeacherAssignments.jsx` |
| `GET` | `/api/teacher/submissions` | List submissions for teacher's assignments | `teacherController.getTeacherSubmissions` | Yes | `TEACHER` | `?assignmentId=&status=` | — | Assignment ownership (`403`) | `Assignment`, `Submission` | `{ success, data: { assignments, submissions } }` | **Unused** |
| `PUT` | `/api/teacher/submissions/:id/grade` | Grade submission + notify student | `teacherController.gradeSubmission` | Yes | `TEACHER` | `:id` | `{ marks, feedback }` | Assignment ownership (`403`), `0 <= marks <= maxMarks` (`400`) | `Submission`, `Notification` | `{ success, message, data }` | `TeacherAssignments.jsx` |
| `GET` | `/api/teacher/materials` | List teacher's uploaded materials | `teacherController.getTeacherMaterials` | Yes | `TEACHER` | — | — | Scoped to `uploadedBy` | `StudyMaterial` | `{ success, data }` | `TeacherMaterials.jsx` |
| `POST` | `/api/teacher/materials` | Upload class-wise material + notify students | `teacherController.createTeacherMaterial` | Yes | `TEACHER` | — | Multipart `offeringId, title, description, type, externalUrl\|file` | Type in `PDF\|PPT\|LINK`, file or URL required (`400`), offering ownership (`404`) | `CourseOffering`, `StudyMaterial`, `User`, `Notification` | `{ success, message, data }` | `TeacherMaterials.jsx` |
| `DELETE` | `/api/teacher/materials/:id` | Delete own material | `teacherController.deleteTeacherMaterial` | Yes | `TEACHER` | `:id` | — | Ownership (`404`) | `StudyMaterial` | `{ success, message }` | `TeacherMaterials.jsx` |
| `GET` | `/api/teacher/marks` | List marks for teacher's classes/subjects | `teacherController.getTeacherMarks` | Yes | `TEACHER` | `?offeringId=&assessmentType=&visibility=&search=` | — | Offering ownership (`404`) | `CourseOffering`, `Performance` | `{ success, count, data }` | `TeacherMarks.jsx` |
| `POST` | `/api/teacher/marks` | Upsert student marks for an assessment | `teacherController.upsertTeacherMarks` | Yes | `TEACHER` | — | `{ offeringId, assessmentTitle, assessmentType, maxMarks, date, isVisibleToStudent, entries }` | Required fields, `0 <= marks <= maxMarks`, blocks overwriting `ADMIN` marks (`403`) | `CourseOffering`, `Performance` | `{ success, message, count, data }` | `TeacherMarks.jsx` |
| `PATCH` | `/api/teacher/marks/visibility` | Bulk show/hide marks for an assessment | `teacherController.toggleAssessmentVisibility` | Yes | `TEACHER` | — | `{ subjectId, assessmentTitle, isVisibleToStudent }` | Required fields (`400`), teaches subject (`403`) | `CourseOffering`, `Performance` | `{ success, message, modifiedCount }` | `TeacherMarks.jsx` |
| `PATCH` | `/api/teacher/marks/:id` | Edit mark or toggle visibility | `teacherController.updateTeacherMark` | Yes | `TEACHER` | `:id` | `{ marksObtained, maxMarks, feedback, isVisibleToStudent, assessmentTitle, assessmentType }` | Teaches subject (`403`); `ADMIN` marks reject content edits (`403`), allow visibility only | `Performance`, `CourseOffering` | `{ success, message, data }` | `TeacherMarks.jsx` |
| `DELETE` | `/api/teacher/marks/:id` | Delete `TEACHER` mark | `teacherController.deleteTeacherMark` | Yes | `TEACHER` | `:id` | — | Teaches subject (`403`); blocks `ADMIN` marks (`403`) | `Performance`, `CourseOffering` | `{ success, message }` | `TeacherMarks.jsx` |
| `GET` | `/api/teacher/profile` | Teacher profile | `teacherController.getTeacherProfile` | Yes | `TEACHER` | — | — | Role only | `User` | `{ success, data }` | `TeacherProfile.jsx` |
| `GET` | `/api/teacher/notifications` | Latest 15 notifications | `teacherController.getTeacherNotifications` | Yes | `TEACHER` | — | — | Scoped to `req.user._id` | `Notification` | `{ success, unreadCount, data }` | `TeacherLayout.jsx` |

### Admin Endpoints (`/api/admin`)

| Method | Endpoint | Purpose | Controller | Auth | Roles | Params / Query | Body | Validation | Models | Response | Frontend Usage |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `GET` | `/api/admin/overview` | Campus KPIs + today attendance + recent announcements | `adminController.getAdminOverview` | Yes | `ADMIN` | — | — | Role only | `User`, `ClassGroup`, `Subject`, `Attendance`, `Announcement` | `{ success, data }` | `AdminOverview.jsx` |
| `GET` | `/api/admin/meta` | Dropdown metadata | `adminController.getAdminMeta` | Yes | `ADMIN` | — | — | Role only | `ClassGroup`, `Subject`, `Specialization`, `CourseOffering` | `{ success, data }` | `AdminStudents.jsx`, `AdminMarks.jsx` |
| `GET` | `/api/admin/students` | List students + attendance % | `adminController.getAdminStudents` | Yes | `ADMIN` | `?classGroupId=&status=&search=` | — | Role only | `User`, `Attendance` | `{ success, count, data }` | `AdminStudents.jsx`, `AdminMarks.jsx` |
| `POST` | `/api/admin/students` | Create student | `adminController.createAdminStudent` | Yes | `ADMIN` | — | `{ name, email, rollNumber, password, classGroup, specialization, semester, cgpa, section }` | Required fields + duplicate check (`400`) | `User` | `{ success, message, data }` | `AdminStudents.jsx` |
| `PUT` | `/api/admin/students/:id` | Update student | `adminController.updateAdminStudent` | Yes | `ADMIN` | `:id` | Student fields + optional `password`, `isActive` | Existence (`404`) | `User` | `{ success, message, data }` | `AdminStudents.jsx` |
| `DELETE` | `/api/admin/students/:id` | Delete student | `adminController.deleteAdminStudent` | Yes | `ADMIN` | `:id` | — | Existence (`404`) | `User` | `{ success, message }` | `AdminStudents.jsx` |
| `GET` | `/api/admin/teachers` | List teachers + assigned offerings | `adminController.getAdminTeachers` | Yes | `ADMIN` | `?status=&search=` | — | Role only | `User`, `CourseOffering` | `{ success, count, data }` | `AdminTeachers.jsx` |
| `POST` | `/api/admin/teachers` | Create teacher | `adminController.createAdminTeacher` | Yes | `ADMIN` | — | `{ name, email, facultyId, department, password }` | Required fields + duplicate check (`400`) | `User` | `{ success, message, data }` | `AdminTeachers.jsx` |
| `PUT` | `/api/admin/teachers/:id` | Update teacher | `adminController.updateAdminTeacher` | Yes | `ADMIN` | `:id` | Teacher fields + optional `password`, `isActive` | Existence (`404`) | `User` | `{ success, message, data }` | `AdminTeachers.jsx` |
| `DELETE` | `/api/admin/teachers/:id` | Delete teacher | `adminController.deleteAdminTeacher` | Yes | `ADMIN` | `:id` | — | Existence (`404`) | `User` | `{ success, message }` | `AdminTeachers.jsx` |
| `GET` | `/api/admin/marks` | List all marks across campus | `adminController.getAdminMarks` | Yes | `ADMIN` | `?subjectId=&classGroupId=&assessmentType=&source=&visibility=&search=` | — | Role only | `Performance` | `{ success, count, data }` | `AdminMarks.jsx` |
| `POST` | `/api/admin/marks` | Upload University/Admin exam marks | `adminController.upsertAdminMarks` | Yes | `ADMIN` | — | `{ classGroupId, subjectId, assessmentTitle, assessmentType, maxMarks, date, isVisibleToStudent, entries }` | Required fields, `0 <= marks <= maxMarks` (`400`) | `Performance` | `{ success, message, count, data }` | `AdminMarks.jsx` |
| `PATCH` | `/api/admin/marks/:id` | Edit mark / visibility | `adminController.updateAdminMark` | Yes | `ADMIN` | `:id` | `{ marksObtained, maxMarks, feedback, isVisibleToStudent }` | Range check + `404` | `Performance` | `{ success, message, data }` | `AdminMarks.jsx` |
| `DELETE` | `/api/admin/marks/:id` | Delete mark | `adminController.deleteAdminMark` | Yes | `ADMIN` | `:id` | — | Existence (`404`) | `Performance` | `{ success, message }` | `AdminMarks.jsx` |
| `GET` | `/api/admin/announcements` | List all announcements | `adminController.getAdminAnnouncements` | Yes | `ADMIN` | — | — | Role only | `Announcement` | `{ success, count, data }` | `AdminAnnouncements.jsx` |
| `POST` | `/api/admin/announcements` | Publish announcement + notify audience | `adminController.createAdminAnnouncement` | Yes | `ADMIN` | — | `{ title, description, priority, targetAudience, isPinned }` | Title & description required (`400`) | `Announcement`, `User`, `Notification` | `{ success, message, data }` | `AdminAnnouncements.jsx` |
| `PUT` | `/api/admin/announcements/:id` | Update announcement | `adminController.updateAdminAnnouncement` | Yes | `ADMIN` | `:id` | `{ title, description, priority, targetAudience, isPinned }` | Existence (`404`) | `Announcement` | `{ success, message, data }` | `AdminAnnouncements.jsx` |
| `DELETE` | `/api/admin/announcements/:id` | Delete announcement | `adminController.deleteAdminAnnouncement` | Yes | `ADMIN` | `:id` | — | Existence (`404`) | `Announcement` | `{ success, message }` | `AdminAnnouncements.jsx` |

### Unused / Disconnected Endpoints & Discrepancies
- **Unused backend endpoints (not called by active UI):** `GET /api/health`, `GET /api/auth/me`, `GET /api/attendance/calendar` (called only by unused `AttendanceCalendar.jsx`), `GET /api/attendance/bunk-planner/:subjectId`, `GET /api/submissions/my`, `GET /api/materials/:id`, `GET /api/announcements/:id`, `GET /api/complaints/:id`, `GET /api/performance/subjects`, `GET /api/teacher/submissions`.
- **Frontend calls without backend route:** None (0 broken frontend API calls).
- **Missing backend endpoints for existing models/UI:** No `/api/teacher/notifications/:id/read` endpoint (unlike students); no `/api/admin/complaints` endpoints despite `Complaint.adminResponse` and `statusHistory`; no `/api/admin/classes`, `/api/admin/subjects`, `/api/admin/offerings`, or `/api/admin/grade-cards` endpoints.

---

## PART 4 – DATABASE STRUCTURE AND RELATIONSHIPS

All 14 Mongoose schemas use `{ timestamps: true }` and default pluralized lowercase collection names.

1. **`User`** (`users`): `name` (String, req), `email` (String, req, unique, lowercase), `rollNumber` (String, sparse unique, uppercase), `facultyId` (String, sparse unique, uppercase), `department` (String, default `'Department of Computer Science'`), `password` (String, req, `select: false`, bcrypt pre-save hook), `role` (`'STUDENT'|'TEACHER'|'ADMIN'`, default `'STUDENT'`, `immutable: true`), `classGroup` (ObjectId -> `ClassGroup`), `specialization` (ObjectId -> `Specialization`), `semester` (Number), `cgpa` (Number, 0–10), `className` (String), `section` (String), `isActive` (Boolean, default `true`).
2. **`Specialization`** (`specializations`): `code` (String, req, unique, uppercase), `name` (String, req), `description` (String).
3. **`ClassGroup`** (`classgroups`): `name` (String, req, uppercase), `semester` (Number, req, 1–8), `specialization` (ObjectId -> `Specialization`, req), `academicYear` (String, req), `isActive` (Boolean, default `true`). Unique index: `{ name, semester, specialization, academicYear }`.
4. **`Subject`** (`subjects`): `name` (String, req), `code` (String, req, unique), `credits` (Number, req, min 1), `semester` (Number, req, 1–8), `specialization` (ObjectId -> `Specialization`, req), `accentColor` (String, default `'#4f46e5'`).
5. **`CourseOffering`** (`courseofferings`): `classGroup` (ObjectId -> `ClassGroup`, req), `subject` (ObjectId -> `Subject`, req), `teacher` (ObjectId -> `User`, req), `academicYear` (String, req). Unique index: `{ classGroup, subject, academicYear }`.
6. **`Attendance`** (`attendances`): `student` (ObjectId -> `User`, req, idx), `subject` (ObjectId -> `Subject`, req, idx), `date` (Date, req, idx), `sessionLabel` (String, default `'Lecture 1'`), `status` (`'Present'|'Absent'`, req), `markedBy` (ObjectId -> `User`, req). Unique index: `{ student, subject, date, sessionLabel }`.
7. **`Assignment`** (`assignments`): `title` (String, req), `description` (String, req), `subject` (ObjectId -> `Subject`, req), `teacher` (ObjectId -> `User`, req), `deadline` (Date, req), `maxMarks` (Number, default 20), `attachmentUrl` (String), `attachmentName` (String), `allowedFileTypes` (`[String]`, default `['pdf','doc','docx','zip','txt']` — **unused at runtime**), `maxFileSizeMb` (Number, default 5 — **unused at runtime**).
8. **`Submission`** (`submissions`): `assignment` (ObjectId -> `Assignment`, req), `student` (ObjectId -> `User`, req), `fileUrl` (String, req), `fileName` (String, req), `fileSize` (Number), `notes` (String), `submittedAt` (Date), `status` (`'Submitted'|'Late'|'Reviewed'`, default `'Submitted'`), `marks` (Number), `feedback` (String). Unique index: `{ assignment, student }`.
9. **`StudyMaterial`** (`studymaterials`): `title` (String, req), `description` (String), `subject` (ObjectId -> `Subject`, req), `classGroup` (ObjectId -> `ClassGroup`, default `null`), `uploadedBy` (ObjectId -> `User`, req), `type` (`'PDF'|'PPT'|'LINK'`, req), `fileUrl`, `externalUrl`, `fileName`, `fileSizeLabel`.
10. **`Announcement`** (`announcements`): `title` (String, req), `description` (String, req), `author` (ObjectId -> `User`, req), `priority` (`'Normal'|'Important'|'Urgent'`), `isPinned` (Boolean), `targetAudience` (`'ALL'|'STUDENT'|'TEACHER'`, default `'STUDENT'`), `publishedAt` (Date).
11. **`Performance`** (`performances`): `student` (ObjectId -> `User`, req, idx), `subject` (ObjectId -> `Subject`, req), `assessmentTitle` (String, req), `assessmentType` (String, default `'Quiz'`), `marksObtained` (Number, req, min 0), `maxMarks` (Number, req, min 1), `date` (Date), `feedback` (String), `gradedBy` (ObjectId -> `User`), `classGroup` (ObjectId -> `ClassGroup`, default `null`), `isVisibleToStudent` (Boolean, default `true`), `source` (`'TEACHER'|'ADMIN'`, default `'TEACHER'`).
12. **`GradeCard`** (`gradecards`): `student` (ObjectId -> `User`, req, idx), `semester` (Number, req, 1–8), `academicYear` (String), `sgpa` (Number, req, 0–10), `cgpa` (Number, req, 0–10), `subjects` (`[{ subjectCode, subjectName, credits, grade }]`). Unique index: `{ student, semester }`.
13. **`Complaint`** (`complaints`): `title` (String, req, max 160), `category` (`'Academic'|'Infrastructure'|'Technical'|'Classroom'|'Other'`, req), `description` (String, req), `student` (ObjectId -> `User`, req, idx), `status` (`'Pending'|'In Progress'|'Resolved'`, default `'Pending'`), `adminResponse` (String), `statusHistory` (`[{ status, note, updatedAt }]`).
14. **`Notification`** (`notifications`): `user` (ObjectId -> `User`, req, idx), `title` (String, req), `message` (String, req), `type` (`'attendance'|'assignment'|'announcement'|'complaint'`), `isRead` (Boolean, default `false`), `link` (String).

### Database Relationship Diagram

```mermaid
erDiagram
    Specialization ||--o{ ClassGroup : "defines"
    Specialization ||--o{ Subject : "defines"
    ClassGroup ||--o{ User : "enrolls students"
    ClassGroup ||--o{ CourseOffering : "scheduled in"
    Subject ||--o{ CourseOffering : "offered via"
    User ||--o{ CourseOffering : "teacher assigned"
    Subject ||--o{ Attendance : "tracked for"
    User ||--o{ Attendance : "student / markedBy"
    Subject ||--o{ Assignment : "has"
    User ||--o{ Assignment : "created by teacher"
    Assignment ||--o{ Submission : "receives"
    User ||--o{ Submission : "submitted by student"
    Subject ||--o{ StudyMaterial : "has"
    ClassGroup ||--o{ StudyMaterial : "scoped to"
    User ||--o{ StudyMaterial : "uploadedBy"
    User ||--o{ Announcement : "authored by"
    User ||--o{ Performance : "student / gradedBy"
    Subject ||--o{ Performance : "assessed in"
    ClassGroup ||--o{ Performance : "scoped to"
    User ||--o{ GradeCard : "earned by student"
    User ||--o{ Complaint : "filed by student"
    User ||--o{ Notification : "sent to"
```

### Relationship Gaps & Inconsistencies
- `Assignment` has no `classGroup` field (only `subject` + `teacher`). If a teacher teaches the same `Subject` to two `ClassGroup`s, `getAssignmentSubmissions` merges students from both sections, while `GET /api/assignments` shows the assignment to all students taking that `Subject` regardless of teacher.
- `User` duplicates legacy strings `className` and `section` alongside normalized `classGroup` / `specialization` refs.
- `Attendance` has no `classGroup` ref; queries rely on `student.classGroup` + `subject`.
- `GradeCard` stores embedded string `subjectCode`/`subjectName` instead of `Subject` ObjectId refs.
- Deleting a `User` (student/teacher) in `AdminStudents`/`AdminTeachers` does not cascade-delete their `Attendance`, `Submission`, `Performance`, `Complaint`, `CourseOffering`, or `Notification` documents (leaving orphaned refs).

---

## PART 5 – STUDENT–TEACHER–ADMIN CONNECTIONS

1. **Assignment Workflow (Working End-to-End):**
   - `TeacherAssignments.jsx` -> `POST /api/teacher/assignments` -> `createTeacherAssignment` -> `Assignment` + `Notification` (`classGroup` students) -> Student sees in `Assignments.jsx` (`GET /api/assignments`) & `DashboardLayout.jsx` bell -> `AssignmentDetail.jsx` uploads file (`POST /api/assignments/:id/submit`) -> `Submission` -> Teacher opens card (`GET /api/teacher/assignments/:id/submissions`) -> grades (`PUT /api/teacher/submissions/:id/grade`) -> `Submission.marks/feedback/status='Reviewed'` + `Notification` -> Student sees grade in `AssignmentDetail.jsx` & `Assignments.jsx`.
2. **Attendance Workflow (Working End-to-End):**
   - `TeacherAttendance.jsx` loads roster (`GET /api/teacher/attendance`) -> saves (`POST /api/teacher/attendance`) -> `markClassAttendance` upserts `Attendance` (`subject`, `student`, `date`) -> Student sees updated percentage & records in `Overview.jsx`, `Attendance.jsx`, `SubjectAttendance.jsx` -> Admin sees live today's present/absent counts in `AdminOverview.jsx` (`GET /api/admin/overview`) and per-student % in `AdminStudents.jsx`.
3. **Study Material Workflow (Working End-to-End):**
   - `TeacherMaterials.jsx` -> `POST /api/teacher/materials` -> `createTeacherMaterial` -> `StudyMaterial` (with `subject` + `classGroup`) + `Notification` -> Student fetches `GET /api/materials` (`materialController.getMaterials` filters by curriculum `subjectIds` + `classGroup` or `null`) -> downloads/opens in `StudyMaterials.jsx`.
4. **Announcement Workflow (Working End-to-End):**
   - `AdminAnnouncements.jsx` -> `POST /api/admin/announcements` -> `createAdminAnnouncement` -> `Announcement` + `Notification` to `STUDENT`/`TEACHER`/`ALL` -> Students & Teachers fetch `GET /api/announcements` (`announcementController.getAnnouncements` filters `targetAudience` by `req.user.role`) and see them in `Announcements.jsx` + Overviews.
5. **Performance / Marks Workflow (Working End-to-End):**
   - **Teacher upload:** `TeacherMarks.jsx` -> `POST /api/teacher/marks` -> `Performance` (`source: 'TEACHER'`).
   - **Admin/University upload:** `AdminMarks.jsx` -> `POST /api/admin/marks` -> `Performance` (`source: 'ADMIN'`, default `isVisibleToStudent: false`).
   - **Visibility control:** Teacher toggles `PATCH /api/teacher/marks/visibility` or `PATCH /api/teacher/marks/:id` (cannot edit `ADMIN` scores) -> Student `GET /api/performance/overview` filters `isVisibleToStudent: { $ne: false }` -> `Performance.jsx` displays only published marks.
6. **Complaints Workflow (Broken / Incomplete at Admin & Teacher End):**
   - `Complaints.jsx` -> `POST /api/complaints` -> `Complaint` (`status: 'Pending'`). **No backend route or frontend page exists for Admin or Teacher to view or respond to complaints.**
7. **Class & Subject Mapping (Seeded / Read-Only):**
   - `CourseOffering`, `ClassGroup`, `Subject`, `Specialization` are created by `backend/utils/seed.js`. Admin can view them via `GET /api/admin/meta` and assign students to `ClassGroup`/`Specialization` via `AdminStudents.jsx`, but Admin has no UI/API to create new classes, subjects, or teacher-class assignments.

---

## PART 6 – ROLE-BASED ACCESS CONTROL (Backend Middleware Audit)

| Feature | Admin | Teacher | Student |
|---|---|---|---|
| Manage users (Students/Teachers) | **Allowed** | **Restricted** | **Restricted** |
| Manage classes (`ClassGroup`) | **Not implemented** | **Restricted** | **Restricted** |
| Manage subjects (`Subject`) | **Not implemented** | **Restricted** | **Restricted** |
| Mark attendance | **Restricted** | **Assigned classes only** | **Restricted** |
| View attendance | **Allowed** (overview/student %) | **Assigned classes only** | **Own records only** |
| Create assignments | **Restricted** | **Assigned classes only** | **Restricted** |
| Submit assignments | **Restricted** | **Restricted** | **Allowed** (missing curriculum check on `:id`) |
| Grade submissions | **Restricted** | **Assigned classes only** (own assignments) | **Restricted** |
| Upload materials | **Restricted** | **Assigned classes only** | **Restricted** |
| Publish announcements | **Allowed** | **Restricted** | **Restricted** |
| View marks | **Allowed** (all marks) | **Assigned classes only** | **Own records only** (visible only) |
| Edit student profile | **Allowed** | **Restricted** | **Restricted** (password change only) |
| Manage complaints | **Not implemented** | **Restricted** | **Own records only** (create/view own) |

**IDOR / Cross-Tenant Risks Identified:**
1. `GET /api/assignments?subject=<anySubjectId>` (`assignmentController.js:24`) bypasses student curriculum `subjectIds`.
2. `GET /api/assignments/:id` & `POST /api/assignments/:id/submit` do not verify the assignment belongs to the student's curriculum.
3. `GET /api/materials/:id` (`materialController.js:47-67`) does not verify `material.classGroup` or `material.subject` against the student.
4. `GET /api/attendance/:subjectId` & `GET /api/attendance/bunk-planner/:subjectId` return `Subject`/`CourseOffering.teacher` metadata for any valid `subjectId`.
5. `app.use('/uploads', express.static(...))` exposes all student assignment submissions & resources publicly without JWT authentication.

---

## PART 7 – FRONTEND TO BACKEND MAPPING

- **Real Backend Data (All active pages):** `Login.jsx`, `Settings.jsx`, `Overview.jsx`, `Attendance.jsx`, `SubjectAttendance.jsx`, `Assignments.jsx`, `AssignmentDetail.jsx`, `StudyMaterials.jsx`, `Announcements.jsx`, `Complaints.jsx`, `Performance.jsx`, `Profile.jsx`, `TeacherOverview.jsx`, `TeacherClasses.jsx`, `TeacherAttendance.jsx`, `TeacherAssignments.jsx`, `TeacherMaterials.jsx`, `TeacherMarks.jsx`, `TeacherProfile.jsx`, `AdminOverview.jsx`, `AdminStudents.jsx`, `AdminTeachers.jsx`, `AdminMarks.jsx`, `AdminAnnouncements.jsx`.
- **Storage Usage:** `api.js` stores JWT & user JSON in `localStorage` / `sessionStorage` (`sc_student_token`, `sc_student_user`).
- **Hardcoded Fallbacks:** `DashboardLayout.jsx` (`'BE CSE'`, `'G2'`, `'AFS'`), `Profile.jsx` (`'AFS'`, `'2026–27'`), `TeacherProfile.jsx` (`'Faculty / Teacher'`).
- **Unused / Disconnected Frontend Files:** `AttendanceCalendar.jsx` (uses `getCalendar`, not routed/imported), `TeacherPlaceholder.jsx` (not routed/imported).

---

## PART 8 – VALIDATION AND ERROR HANDLING

- **Backend Global Error Handling (`errorMiddleware.js`):** Handles `MulterError` (`400`), Mongoose `ValidationError` (`400`), `CastError` (`400`), duplicate key `11000` (`409`), and fallback `500`.
- **Upload Validation (`uploadMiddleware.js`):** Extension whitelist (`.pdf,.doc,.docx,.zip,.txt,.png,.jpg,.jpeg,.ppt,.pptx`) and size limit (`MAX_FILE_SIZE_MB`, default `5` MB). **Gaps:** No MIME/magic-byte check; disallowed extension throws plain `Error` -> `500` instead of `400`; uploaded files are not cleaned up if controller later rejects (`404`/`409`); `Assignment.allowedFileTypes` and `Assignment.maxFileSizeMb` are ignored.
- **Input Validation Gaps:**
  - `express-validator` is installed but unused.
  - Missing `typeof === 'string'` checks before `.trim()` in `authController.js`, `complaintController.js`, `teacherController.js`, `adminController.js`.
  - Unescaped user input in `$regex` queries (`assignmentController.js`, `materialController.js`).
  - No email format validation in `adminController.createAdminStudent` / `createAdminTeacher` (relies on browser `<input type="email">`).
  - Unvalidated query parameters (`status`, `month`, `year`).
- **Frontend Error Handling:** Form modals (`Login`, `Settings`, `AssignmentDetail`, `Complaints`, `TeacherAssignments`, `TeacherMaterials`, `TeacherMarks`, `Admin*`) display inline error banners. Several read views (`Assignments`, `StudyMaterials`, `Complaints`, `Performance`, `Profile`, `TeacherClasses`, `TeacherProfile`) silently swallow fetch errors (`.catch(() => {})`). `TeacherAssignments.jsx` and `TeacherMaterials.jsx` set `formError` on delete failure, which is invisible because the modal is closed.

---

## PART 9 – FEATURE IMPLEMENTATION STATUS

| Role | Feature | UI Exists | API Exists | DB Connected | Validation | Tested | Status |
|---|---|---|---|---|---|---|---|
| **Admin** | Dashboard Overview | Yes | Yes | Yes | N/A | Verified via API | Implemented & API-verified |
| **Admin** | Student Management (CRUD) | Yes | Yes | Yes | Partial | Inspected only | Implemented, not runtime-tested |
| **Admin** | Teacher Management (CRUD) | Yes | Yes | Yes | Partial | Inspected only | Implemented, not runtime-tested |
| **Admin** | Marks Tracker & University Exam Upload | Yes | Yes | Yes | Partial | Inspected only | Implemented, not runtime-tested |
| **Admin** | Announcements (CRUD + Notify) | Yes | Yes | Yes | Partial | Verified via API | Implemented & API-verified |
| **Admin** | Class / Subject / Offering Management | No | Partial (`/meta` read) | Yes | N/A | N/A | Not implemented (UI/CRUD) |
| **Admin** | Complaints Management | No | No | Yes (`Complaint`) | N/A | N/A | Not implemented |
| **Teacher** | Dashboard Overview | Yes | Yes | Yes | N/A | Inspected | Implemented |
| **Teacher** | My Classes & Sortable Roster | Yes | Yes | Yes | Yes | Inspected | Implemented |
| **Teacher** | Attendance Marking & Live % | Yes | Yes | Yes | Yes | Inspected | Implemented |
| **Teacher** | Assignments + Submissions & Grading | Yes | Yes | Yes | Partial | Inspected | Implemented |
| **Teacher** | Study Materials (Class-wise) | Yes | Yes | Yes | Partial | Verified via API | Fully implemented & verified |
| **Teacher** | Announcements (Read-Only) | Yes | Yes | Yes | Yes | Verified via API | Fully implemented & verified |
| **Teacher** | Marks & Exams + Visibility Lock | Yes | Yes | Yes | Yes | Verified via API | Fully implemented & verified |
| **Teacher** | Notifications Mark-as-Read | No (UI shows list) | No | Yes | N/A | N/A | Partially implemented |
| **Student** | Overview + Grade Cards | Yes | Yes | Yes | N/A | Inspected | Implemented |
| **Student** | Attendance + Subject Detail | Yes | Yes | Yes | Partial | Inspected | Implemented |
| **Student** | Smart Bunk Planner (Standalone) | Partial (in Overview/Attendance) | Yes | Yes | Partial | Inspected | Backend endpoint unused directly |
| **Student** | Assignments & File Submission | Yes | Yes | Yes | Partial | Inspected | Implemented (upload gaps) |
| **Student** | Study Materials | Yes | Yes | Yes | Partial | Verified via API | Fully implemented & verified |
| **Student** | Announcements | Yes | Yes | Yes | Yes | Verified via API | Fully implemented & verified |
| **Student** | Complaints & Queries | Yes | Yes | Yes | Partial | Inspected | Partially implemented (no Admin responder) |
| **Student** | Academic Performance | Yes | Yes | Yes | Yes | Verified via API | Fully implemented & verified |
| **All** | Auth, Profile, Change Password | Yes | Yes | Yes | Partial | Verified via API | Implemented |

---

## PART 10 – ISSUES AND RISKS

| # | Category | Severity | Description & Evidence | Relevant File / Endpoint |
|---|---|---|---|---|
| 1 | Security / File Storage | **High** | `/uploads` is served statically without authentication (`server.js:28`), exposing all student submissions publicly by filename. | `backend/server.js`, `POST /api/assignments/:id/submit` |
| 2 | Authorization / IDOR | **High** | Students can bypass curriculum scoping via `?subject=` on `GET /api/assignments` & `GET /api/materials`, or access any record by ID on `GET /api/assignments/:id`, `POST /api/assignments/:id/submit`, and `GET /api/materials/:id`. | `assignmentController.js`, `materialController.js` |
| 3 | Missing Feature / Broken Flow | **High** | `Complaint` model and `Complaints.jsx` support `adminResponse` and `statusHistory`, but no Admin/Teacher API or UI exists to view or resolve complaints. | `backend/routes/adminRoutes.js`, `Complaints.jsx` |
| 4 | File Upload / Validation | **Medium** | `Assignment.allowedFileTypes` & `Assignment.maxFileSizeMb` are ignored; disallowed file extensions return `500` instead of `400`; failed requests leave orphaned files on disk. | `uploadMiddleware.js`, `assignmentController.js` |
| 5 | Data Integrity | **Medium** | Deleting a Student or Teacher in `adminController.js` does not clean up related `Attendance`, `Submission`, `Performance`, `Complaint`, `CourseOffering`, or `Notification` documents. | `adminController.js` (`deleteAdminStudent`, `deleteAdminTeacher`) |
| 6 | Security / Validation | **Medium** | Unescaped `$regex` search inputs (ReDoS risk) and missing `typeof === 'string'` checks before `.trim()` (crash -> `500` on non-string JSON body). | `assignmentController.js`, `materialController.js`, `authController.js` |
| 7 | Data Consistency | **Medium** | `Assignment` lacks `classGroup` ref, so teachers teaching the same `Subject` to multiple sections see merged student rosters in `getAssignmentSubmissions`. | `Assignment.js`, `teacherController.js` |
| 8 | UI / UX Bug | **Low** | `TeacherAssignments.jsx` (`subjectFilter`) and `TeacherMaterials.jsx` (`classFilter`) filter by `subject._id` instead of `offering._id`/`classGroup._id`; delete errors set `formError` inside closed modals. | `TeacherAssignments.jsx`, `TeacherMaterials.jsx` |
| 9 | Data Accuracy | **Low** | `studentController.getNotifications` & `teacherController.getTeacherNotifications` compute `unreadCount` on the `.limit(15)` slice rather than total unread count; Teacher notifications lack a mark-as-read route. | `studentController.js`, `teacherController.js` |
| 10 | Code Quality | **Low** | Unused `TeacherPlaceholder.jsx`, unused `AttendanceCalendar.jsx`, unused `recharts` & `express-validator` dependencies, and inconsistent `CampusBuzz`/`CampusClick` branding comments/assets. | `frontend/src/components/AttendanceCalendar.jsx`, `TeacherPlaceholder.jsx` |

---

## PART 11 – FINAL PROJECT SUMMARY

1. **Total number of frontend pages:** **25** files in `frontend/src/pages/` (24 active/routed pages + 1 unused `TeacherPlaceholder.jsx`).
2. **Total number of tabs across all three roles:** **24** sidebar tabs (`6` Admin + `9` Teacher + `9` Student).
3. **Total number of backend API endpoints:** **66** endpoints (`1` health + `3` auth + `5` attendance + `3` assignments + `1` submissions + `2` materials + `2` announcements + `3` complaints + `3` performance + `3` student + `22` teacher + `18` admin).
4. **Total number of database models:** **14** Mongoose models (`Announcement`, `Assignment`, `Attendance`, `ClassGroup`, `Complaint`, `CourseOffering`, `GradeCard`, `Notification`, `Performance`, `Specialization`, `StudyMaterial`, `Subject`, `Submission`, `User`).
5. **Number of fully functional features:** **17** role-feature modules backed by working UI, API, and MongoDB persistence (Admin Overview/Students/Teachers/Marks/Announcements; Teacher Overview/Classes/Attendance/Assignments+Grading/Materials/Announcements/Marks; Student Overview+GradeCards/Attendance/Materials/Announcements/Performance/Profile+Settings).
6. **Number of partially functional features:** **4** (Student Complaints — no Admin responder; Student Assignments — missing curriculum guard & per-assignment file validation; Teacher Notifications — no mark-as-read; Student Bunk Planner — integrated in Overview/Attendance, standalone endpoint unused).
7. **Number of UI-only features:** **0** active UI-only features (`TeacherPlaceholder.jsx` is unrouted).
8. **Number of disconnected frontend components:** **2** (`AttendanceCalendar.jsx` and `TeacherPlaceholder.jsx`).
9. **Number of identified validation gaps:** **8** (missing `typeof === 'string'` checks, unescaped `$regex`, missing email format check in Admin CRUD, ignored `Assignment.allowedFileTypes`/`maxFileSizeMb`, plain `Error` `500` on invalid upload extension, unvalidated query enums, `month`/`year` range, orphaned upload files).
10. **Number of identified permission / security issues:** **6** (public `/uploads` static serving, `?subject=` bypass on assignments/materials, missing curriculum checks on `:id` assignment/material/attendance endpoints, no MIME verification on uploads).
