# CAMPUSBUZZ (CampusClick) — PHASE 1: DATABASE ARCHITECTURE & DATA INTEGRITY IMPROVEMENT PLAN

> **Deliverable Status:** **DESIGN & MIGRATION PLAN ONLY — NO CODE OR DATABASE CHANGES MADE.**
> Waiting for user approval before modifying any Mongoose schemas, controllers, or executing migrations.

---

## 1. Live Database Inspection Summary (`smart_classroom`)

A read-only inspection of the live MongoDB database (`smart_classroom`) revealed:
- **MongoDB Topology:** `Standalone` (Important: multi-document ACID transactions via `session.startTransaction()` require a MongoDB **Replica Set**; on Standalone, operations must either use a `rs0` replica-set config or an idempotent/compensating wrapper).
- **Live Collection Counts & Integrity Findings:**

| Collection | Docs | Existing Indexes | Live Integrity Findings |
|---|---|---|---|
| `users` | 14 | `_id_`, `email_1[U]`, `rollNumber_1[U]`, `facultyId_1[U]` | 0 students missing `classGroup` or `specialization`. Redundant legacy strings `className`/`section` coexist with `classGroup` ref. |
| `specializations` | 1 | `_id_`, `code_1[U]` | Clean. |
| `classgroups` | 1 | `_id_`, `name_1_semester_1_specialization_1_academicYear_1[U]` | Clean. |
| `subjects` | 7 | `_id_`, `code_1[U]` | Clean. |
| `courseofferings` | 7 | `_id_`, `classGroup_1_subject_1_academicYear_1[U]` | Missing index on `{ teacher: 1 }` (every teacher portal query filters by `teacher`). |
| `assignments` | 5 | `_id_` | **5/5** lack `courseOffering` and `classGroup` refs. |
| `submissions` | 2 | `_id_`, `assignment_1_student_1[U]` | Clean. |
| `attendances` | 78 | `_id_`, `student_1`, `subject_1`, `date_1`, `student_1_subject_1_date_1_sessionLabel_1[U]` | **78/78** lack `courseOffering` and `classGroup` refs. `student_1` is a redundant prefix of the compound unique index. |
| `studymaterials` | 4 | `_id_` | **4/4** have `classGroup: null` (legacy seeded records). Missing `{ subject: 1, classGroup: 1 }` index. |
| `announcements` | 4 | `_id_` | Missing `{ targetAudience: 1, isPinned: -1, publishedAt: -1 }` index. |
| `performances` | 10 | `_id_`, `student_1` | **5/10** have `classGroup: null`; **4/10** lack `isVisibleToStudent` field (`undefined`). |
| `gradecards` | 4 | `_id_`, `student_1`, `student_1_semester_1[U]` | `student_1` is a **redundant prefix** of `student_1_semester_1`. 20 embedded subject rows use string `subjectCode`/`subjectName` without `subject` ref. |
| `complaints` | 2 | `_id_`, `student_1` | Missing `assignedTo` / `resolvedBy` ref and status/date index. |
| `notifications` | 49 | `_id_`, `user_1` | `user_1` should be replaced by `{ user: 1, isRead: 1, createdAt: -1 }`. |

---

## 2. Database Relationship Diagrams

### 2.1 Current Database Relationship Diagram

```mermaid
erDiagram
    Specialization ||--o{ ClassGroup : "defines"
    Specialization ||--o{ Subject : "defines"
    ClassGroup ||--o{ User : "classGroup (students)"
    ClassGroup ||--o{ CourseOffering : "classGroup"
    Subject ||--o{ CourseOffering : "subject"
    User ||--o{ CourseOffering : "teacher"
    Subject ||--o{ Attendance : "subject (NO classGroup/offering)"
    User ||--o{ Attendance : "student / markedBy"
    Subject ||--o{ Assignment : "subject (NO classGroup/offering)"
    User ||--o{ Assignment : "teacher"
    Assignment ||--o{ Submission : "assignment"
    User ||--o{ Submission : "student"
    Subject ||--o{ StudyMaterial : "subject"
    ClassGroup ||--o{ StudyMaterial : "classGroup (nullable)"
    User ||--o{ StudyMaterial : "uploadedBy"
    User ||--o{ Announcement : "author"
    User ||--o{ Performance : "student / gradedBy"
    Subject ||--o{ Performance : "subject"
    ClassGroup ||--o{ Performance : "classGroup (nullable)"
    User ||--o{ GradeCard : "student (embedded subject strings)"
    User ||--o{ Complaint : "student (no responder ref)"
    User ||--o{ Notification : "user"
```

### 2.2 Proposed Improved Database Relationship Diagram

```mermaid
erDiagram
    Specialization ||--o{ ClassGroup : "defines"
    Specialization ||--o{ Subject : "defines"
    ClassGroup ||--o{ User : "enrolls students (classGroup)"
    ClassGroup ||--o{ CourseOffering : "classGroup"
    Subject ||--o{ CourseOffering : "subject"
    User ||--o{ CourseOffering : "teacher"

    CourseOffering ||--o{ Assignment : "courseOffering (primary academic link)"
    CourseOffering ||--o{ Attendance : "courseOffering (session link)"
    CourseOffering ||--o{ StudyMaterial : "courseOffering (optional section link)"
    CourseOffering ||--o{ Performance : "courseOffering (optional)"

    ClassGroup ||--o{ Assignment : "classGroup (denormalized query scope)"
    ClassGroup ||--o{ Attendance : "classGroup"
    ClassGroup ||--o{ StudyMaterial : "classGroup"
    ClassGroup ||--o{ Performance : "classGroup"

    Assignment ||--o{ Submission : "assignment"
    User ||--o{ Submission : "student"
    User ||--o{ Attendance : "student / markedBy"
    User ||--o{ Performance : "student / gradedBy"
    Subject ||--o{ GradeCard : "optional ref inside immutable snapshot"
    User ||--o{ GradeCard : "student"
    User ||--o{ Complaint : "student / resolvedBy"
    User ||--o{ Notification : "user"
    User ||--o{ Announcement : "author"
```

---

## 3. Specific Schema Problems & DBMS Design Decisions

### A. `Assignment` (Step 4A)
- **Problem:** Currently links only `subject` + `teacher` (no `courseOffering` or `classGroup`). If a teacher teaches `24CSE0302` to both `G1` and `G2`, students in `G1` see `G2` assignments, and `getAssignmentSubmissions` merges both rosters.
- **Decision:** Add `courseOffering` (`ObjectId` ref `CourseOffering`) and `classGroup` (`ObjectId` ref `ClassGroup`) — optional during Phase 1 migration, backfilled for all 5 existing assignments, and **required on new creations**.
- **Enforcement:**
  - `createTeacherAssignment` sets `courseOffering: offering._id`, `classGroup: offering.classGroup`, `subject: offering.subject`, `teacher: req.user._id`.
  - Student queries (`GET /api/assignments`, `GET /api/assignments/:id`, `POST /api/assignments/:id/submit`) filter by `{ subject: { $in: subjectIds }, $or: [{ classGroup: req.user.classGroup }, { classGroup: null }] }`.

### B. `Attendance` (Step 4B)
- **Problem:** Currently stores `student`, `subject`, `date`, `sessionLabel`, `status`, `markedBy`, with unique index `{ student: 1, subject: 1, date: 1, sessionLabel: 1 }`. It lacks `courseOffering` and `classGroup`, and `markClassAttendance` ignores `sessionLabel` when updating.
- **Decision:** Keep the **per-student-per-session document** model (do NOT embed 60+ students into a single session document, as per-student aggregations like `GET /api/attendance/overview` and `GET /api/admin/students` would become slow), and add:
  - `courseOffering` (`ObjectId` ref `CourseOffering`, backfilled from `student.classGroup` + `subject`).
  - `classGroup` (`ObjectId` ref `ClassGroup`, backfilled from `student.classGroup`).
  - `sessionDateKey` (`String`, `'YYYY-MM-DD'` UTC/normalized date string) or normalized midnight UTC `date` + `sessionLabel` so duplicate attendance for the same student + offering/subject + date + session is impossible.
  - Keep existing unique index `{ student: 1, subject: 1, date: 1, sessionLabel: 1 }` for backward compatibility and add `{ courseOffering: 1, date: 1, student: 1 }`.

### C. `GradeCard` (Step 4C)
- **Problem:** `subjects` subdocuments store `{ subjectCode, subjectName, credits, grade }` as raw strings only.
- **Decision (Hybrid Snapshot + Optional Ref):** **Retain** `subjectCode`, `subjectName`, `credits`, `grade` as an **immutable historical snapshot** (critical DBMS rule: if a subject is renamed or its credits change in Semester 5 next year, Semester 1's historical GradeCard must NOT mutate!), and **add** an optional `subject: { type: ObjectId, ref: 'Subject', default: null }` field inside `subjectGradeSchema` to link to current `Subject` records where codes match.

### D. `User` (Step 4D)
- **Problem:** `className` and `section` strings duplicate `classGroup` / `specialization` / `department`.
- **Decision:**
  - **Retain** `className` and `section` as optional/legacy display fields (with comment marking them `@deprecated — use classGroup/department`) so `DashboardLayout.jsx` fallbacks and Admin display never break.
  - **Add** `deletedAt: { type: Date, default: null }` and `deletedBy: { type: ObjectId, ref: 'User', default: null }` for soft deletion.

### E. Referential Integrity & Soft Deletion (Step 4E)
- **Problem:** `adminController.deleteAdminStudent` and `deleteAdminTeacher` hard-delete `User` documents, orphaning `Attendance`, `Submission`, `Performance`, `GradeCard`, `Complaint`, `CourseOffering`, and `Notification` records.
- **Decision:**
  - Replace hard `deleteOne()` with **soft-delete / archival** (`isActive: false`, `deletedAt: new Date()`, `deletedBy: req.user._id`), preserving all historical academic records (`Attendance`, `Submission`, `Performance`, `GradeCard`).
  - For Teachers, block deactivation/deletion if they are still assigned to active `CourseOffering`s unless reassigned first (or surface a clear `409` warning).
  - Add `deletedAt` (`Date`, default `null`) to `Assignment` and `StudyMaterial` (or keep cascade only when an assignment has 0 submissions).

---

## 4. Model-by-Model Comparison (Existing vs. Proposed)

| Model | Existing Key Fields | Fields to ADD | Fields to MODIFY / DEPRECATE |
|---|---|---|---|
| **1. `User`** | `name, email, rollNumber, facultyId, department, password, role, classGroup, specialization, semester, cgpa, className, section, isActive` | `deletedAt (Date, null)`, `deletedBy (ObjectId -> User, null)` | **Deprecate (retain for compat):** `className`, `section`. Filter `isActive: true` / `deletedAt: null` in active rosters. |
| **2. `Specialization`** | `code, name, description` | `isActive (Boolean, true)` | Retain all. |
| **3. `ClassGroup`** | `name, semester, specialization, academicYear, isActive` | None | Retain all. |
| **4. `Subject`** | `name, code, credits, semester, specialization, accentColor` | `isActive (Boolean, true)` | Retain all. |
| **5. `CourseOffering`** | `classGroup, subject, teacher, academicYear` | `isActive (Boolean, true)` | Add index `{ teacher: 1, isActive: 1 }`. |
| **6. `Assignment`** | `title, description, subject, teacher, deadline, maxMarks, attachmentUrl, attachmentName, allowedFileTypes, maxFileSizeMb` | `courseOffering (ObjectId -> CourseOffering, null)`, `classGroup (ObjectId -> ClassGroup, null)`, `deletedAt (Date, null)` | **Modify:** `maxMarks: { min: 1 }`. Keep `allowedFileTypes`/`maxFileSizeMb` and enforce them in upload validation. |
| **7. `Submission`** | `assignment, student, fileUrl, fileName, fileSize, notes, submittedAt, status, marks, feedback` | `gradedBy (ObjectId -> User, null)`, `gradedAt (Date, null)` | **Modify:** `marks: { min: 0 }`. Retain unique `{ assignment: 1, student: 1 }`. |
| **8. `Attendance`** | `student, subject, date, sessionLabel, status, markedBy` | `courseOffering (ObjectId -> CourseOffering, null)`, `classGroup (ObjectId -> ClassGroup, null)` | Retain `{ student, subject, date, sessionLabel }` unique index; drop redundant `student_1` single-field index. |
| **9. `StudyMaterial`** | `title, description, subject, classGroup, uploadedBy, type, fileUrl, externalUrl, fileName, fileSizeLabel` | `courseOffering (ObjectId -> CourseOffering, null)`, `deletedAt (Date, null)` | Retain all. |
| **10. `Announcement`** | `title, description, author, priority, isPinned, targetAudience, publishedAt` | `classGroup (ObjectId -> ClassGroup, null)` *(optional future section notices)* | Retain all. |
| **11. `Performance`** | `student, subject, assessmentTitle, assessmentType, marksObtained, maxMarks, date, feedback, gradedBy, classGroup, isVisibleToStudent, source` | `courseOffering (ObjectId -> CourseOffering, null)` | Backfill `isVisibleToStudent: true` on 4 legacy docs and `classGroup` on 5 legacy docs. |
| **12. `GradeCard`** | `student, semester, academicYear, sgpa, cgpa, subjects[{ subjectCode, subjectName, credits, grade }]` | `subjects[].subject (ObjectId -> Subject, null)` | Drop redundant `student_1` single-field index (covered by `{ student: 1, semester: 1 }`). |
| **13. `Complaint`** | `title, category, description, student, status, adminResponse, statusHistory` | `assignedTo (ObjectId -> User, null)`, `resolvedBy (ObjectId -> User, null)`, `resolvedAt (Date, null)` | Retain all. |
| **14. `Notification`** | `user, title, message, type, isRead, link` | None | Replace `user_1` index with `{ user: 1, isRead: 1, createdAt: -1 }`. |

---

## 5. Indexing & Unique Constraint Strategy

| Collection | Keep / Add Index | Unique? | Drop Redundant Index | Query Pattern Supported |
|---|---|---|---|---|
| `users` | `{ email: 1 }`, `{ rollNumber: 1 }` (sparse), `{ facultyId: 1 }` (sparse), `{ role: 1, classGroup: 1, isActive: 1 }` | First 3 Yes | — | Login, active student/teacher rosters by class |
| `courseofferings` | `{ classGroup: 1, subject: 1, academicYear: 1 }`, `{ teacher: 1, isActive: 1 }` | First Yes | — | Teacher classes, curriculum lookup |
| `attendances` | `{ student: 1, subject: 1, date: 1, sessionLabel: 1 }`, `{ courseOffering: 1, date: 1 }`, `{ subject: 1, date: 1 }` | First Yes | Drop `{ student: 1 }` (prefix of unique index) | Student subject attendance, teacher date roster, admin today's attendance |
| `assignments` | `{ courseOffering: 1, deadline: -1 }`, `{ teacher: 1, deadline: -1 }`, `{ subject: 1, classGroup: 1, deadline: -1 }` | No | — | Teacher assignment list, student curriculum assignments |
| `submissions` | `{ assignment: 1, student: 1 }`, `{ student: 1, submittedAt: -1 }` | First Yes | — | Prevent duplicate submission, teacher grading roster |
| `studymaterials` | `{ subject: 1, classGroup: 1, createdAt: -1 }`, `{ uploadedBy: 1, createdAt: -1 }` | No | — | Student curriculum materials, teacher uploads |
| `performances` | `{ student: 1, isVisibleToStudent: 1, date: -1 }`, `{ subject: 1, classGroup: 1, assessmentTitle: 1 }` | No | Replace `{ student: 1 }` | Student visible marks, teacher assessment grouping & visibility toggle |
| `gradecards` | `{ student: 1, semester: 1 }` | Yes | Drop `{ student: 1 }` (prefix of unique index) | Student grade card accordion |
| `announcements` | `{ targetAudience: 1, isPinned: -1, publishedAt: -1 }` | No | — | Role-filtered announcement feed |
| `complaints` | `{ student: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }` | No | — | Student complaints, future admin complaint queue |
| `notifications` | `{ user: 1, isRead: 1, createdAt: -1 }` | No | Replace `{ user: 1 }` | Unread count (`countDocuments`) + top 15 feed |

---

## 6. Performance & System Design Improvements (Step 7)

1. **Eliminate N+1 Queries:**
   - `teacherController.getTeacherClasses` currently runs `User.countDocuments(...)` in a `Promise.all` loop per offering -> replace with a single `User.aggregate([{ $match: { role: 'STUDENT', isActive: true } }, { $group: { _id: '$classGroup', count: { $sum: 1 } } }])`.
   - `adminController.getAdminOverview` loads all today's `Attendance` docs into memory -> use `Attendance.aggregate` with `$group` / `$addToSet`.
   - `teacherController.markClassAttendance` loops `findOne` + `save`/`create` sequentially -> replace with `Attendance.bulkWrite` (`updateOne` with `upsert: true`).
2. **Fix Unbounded Queries & Unread Counts:**
   - `studentController.getNotifications` & `teacherController.getTeacherNotifications` should compute `unreadCount` via `Notification.countDocuments({ user: req.user._id, isRead: false })` instead of counting only the `.limit(15)` slice.
   - Add optional `?page=&limit=` pagination support on list endpoints (`admin/students`, `admin/marks`, `teacher/marks`, `notifications`).
3. **Transaction Boundary Plan:**
   - Multi-document writes (e.g., creating Assignment + Notifications, or grading Submission + Notification, or soft-deleting User + deactivating CourseOfferings) should use a `withTransaction` helper. Because the local MongoDB instance is currently **Standalone**, the helper will check topology and either use a MongoDB session transaction (when Replica Set is enabled) or execute ordered idempotent writes with rollback/cleanup on error.

---

## 7. Data Migration Risks, Compatibility & Sequence

### Migration Risks (Based on Live Data)
- **5 `Assignment` docs & 78 `Attendance` docs** lack `courseOffering` and `classGroup`: backfillable deterministically via `student.classGroup` + `subject` -> `CourseOffering` lookup (for `Attendance`) and `teacher` + `subject` -> `CourseOffering` lookup (for `Assignment`).
- **4 `StudyMaterial` docs** have `classGroup: null`: keep `null` (means shared across classes for that subject) so existing student visibility is unchanged.
- **4 `Performance` docs** lack `isVisibleToStudent`: explicitly set `isVisibleToStudent: true` so existing student marks stay visible.
- **5 `Performance` docs** have `classGroup: null`: backfill from `student.classGroup`.

### API & Frontend Compatibility Impact
- **Zero breaking changes:** All new reference fields (`courseOffering`, `classGroup`, `deletedAt`, `subjects[].subject`) are additive. Existing JSON response shapes remain intact.
- Student queries will match `{ $or: [{ classGroup: user.classGroup }, { classGroup: null }] }` during transition so legacy `null` records remain accessible.
- Soft-deleted `User`s (`isActive: false`) will continue to fail login (`authMiddleware` & `authController` already check `user.isActive`) while preserving their `Attendance`, `Submission`, `Performance`, and `GradeCard` history.

### Ordered Migration Sequence (To Execute After Approval)
1. **Backup:** Run `mongodump` (or export JSON snapshots of all 14 collections) to `backend/backups/<timestamp>/`.
2. **Schema Updates:** Add new optional fields & index definitions to Mongoose models (no breaking removals).
3. **Idempotent Backfill Script (`backend/utils/migratePhase1.js`):**
   - Backfill `Assignment.courseOffering` & `Assignment.classGroup`.
   - Backfill `Attendance.courseOffering` & `Attendance.classGroup`.
   - Backfill `Performance.classGroup` & `Performance.isVisibleToStudent: true` (where missing).
   - Backfill `GradeCard.subjects[].subject` by matching `subjectCode` to `Subject.code`.
4. **Index Sync:** Drop redundant `student_1` on `attendances` and `gradecards`, then run `Model.syncIndexes()`.
5. **Post-Migration Validation:** Verify document counts are unchanged, 0 broken ObjectId refs, and all queries/APIs pass.

### Backup & Rollback Strategy
- **Backup before migration:** Full JSON + BSON dump of `smart_classroom` stored in `backend/backups/` before any write.
- **Reversible down-migration:** Every backfill script only `$set`s newly added fields; a companion `rollbackPhase1.js` can `$unset` those fields or restore from the pre-migration snapshot if needed.

---

**Awaiting your approval to proceed with Phase 1 schema updates, index optimization, and non-destructive migration.**
