# CAMPUSBUZZ (CampusClick) — PHASE 1 FINAL DATABASE PLAN

> **Status:** **DESIGN ONLY (FINAL) — NO SOURCE CODE, SCHEMAS, INDEXES, OR DATABASE RECORDS MODIFIED.**
> Incorporates all V3 resolutions, the 4 final corrections, and finalized decisions. Ready for implementation upon approval.

---

## 1. Final Relationship Diagram

```mermaid
erDiagram
    Specialization ||--o{ ClassGroup : "defines"
    Specialization ||--o{ Subject : "defines"
    ClassGroup ||--o{ User : "current classGroup + enrollmentHistory[]"
    ClassGroup ||--o{ CourseOffering : "classGroup"
    Subject ||--o{ CourseOffering : "subject"
    User ||--o{ CourseOffering : "single teacher"

    CourseOffering ||--o{ Assignment : "courseOffering (required on new)"
    ClassGroup ||--o{ Assignment : "classGroup (CLASS_ONLY)"
    ClassGroup }o--o{ Assignment : "eligibleClassGroups (SUBJECT_SHARED)"
    CourseOffering ||--o{ Attendance : "courseOffering (required on new)"
    ClassGroup ||--o{ Attendance : "classGroup (required on new)"
    CourseOffering ||--o{ StudyMaterial : "courseOffering (CLASS_ONLY)"
    ClassGroup ||--o{ StudyMaterial : "classGroup (CLASS_ONLY)"
    ClassGroup }o--o{ StudyMaterial : "eligibleClassGroups (SUBJECT_SHARED)"
    CourseOffering ||--o{ Performance : "courseOffering (optional for ADMIN)"
    ClassGroup ||--o{ Performance : "classGroup (required)"

    Assignment ||--o{ Submission : "assignment"
    User ||--o{ Submission : "student / gradedBy"
    User ||--o{ Attendance : "student / markedBy"
    User ||--o{ Performance : "student / gradedBy"
    User ||--o{ GradeCard : "student"
    Subject ||--o{ GradeCard : "optional ref in immutable snapshot"
    User ||--o{ Complaint : "student / assignedTo / resolvedBy"
    User ||--o{ Notification : "user"
    User ||--o{ Announcement : "author"
```

---

## 2. Finalized Decisions & Core Rules

1. **4 Uncertain `Performance` Records (`6b16ce3cb40c6672f5c1d8e0`–`d8e3`):** Kept hidden (`isVisibleToStudent: false, visibilityNeedsReview: true`) until explicitly reviewed and published by Teacher/Admin. Student queries enforce strict `{ isVisibleToStudent: true }`.
2. **Transaction Topology:** Enable local single-node MongoDB replica set (`rs0`) if supported in dev. At runtime, detect topology via `hello.setName` — **never assume production supports ACID transactions** unless production is also a replica set or sharded cluster. On Standalone, execute idempotent primary writes first, non-blocking notifications second, and `fs.unlink` cleanup on failed uploads.
3. **Student Enrollment History (Class Transfers & Semester Progression):**
   - Add `enrollmentHistory` to `User`:
     `[{ classGroup (ObjectId -> ClassGroup), semester (Number), academicYear (String), specialization (ObjectId -> Specialization), status ('ACTIVE'|'TRANSFERRED'|'COMPLETED'), startedAt (Date), endedAt (Date|null), changedBy (ObjectId -> User|null), reason (String) }]`.
   - Updating `student.classGroup` or `student.semester` closes the previous `'ACTIVE'` entry (`status: 'TRANSFERRED' | 'COMPLETED'`, `endedAt: new Date()`, `changedBy`) and appends a new `'ACTIVE'` entry. Historical `Attendance`, `Submission`, `Performance`, and `GradeCard` records remain untouched.
4. **Consistent `SUBJECT_SHARED` Authorization (Assignments & Materials):**
   - Default is `visibilityScope: 'CLASS_ONLY'` (`classGroup` + `courseOffering` required). `null` never grants cross-class access.
   - `SUBJECT_SHARED` requires `subject ∈ curriculum.subjectIds` AND `eligibleClassGroups` (explicit non-empty array of `ClassGroup` IDs) containing `student.classGroup`.
   - **Shared predicate `canStudentAccessAssignment(assignment, student, curriculum)` enforced identically across all 4 actions:**
     1. Listing (`GET /api/assignments`)
     2. Viewing (`GET /api/assignments/:id`)
     3. Downloading attachment (`GET /api/files/assignments/:assignmentId`)
     4. Submitting (`POST /api/assignments/:id/submit`)
5. **Attendance Timezone (`Asia/Kolkata`) & Legacy Duplicate Protection:**
   - Store `academicDateKey` (`'YYYY-MM-DD'` in `Asia/Kolkata`) + UTC midnight `date` (`YYYY-MM-DDT00:00:00.000Z`).
   - **Legacy records without `courseOffering`:** Retain `{ student: 1, subject: 1, date: 1, sessionLabel: 1 }` unique index until 100% of records are backfilled and verified. `markClassAttendance` checks both `(courseOffering, student, academicDateKey, sessionLabel)` and legacy `(student, subject, date, sessionLabel)`, uses `overwriteExisting` (no silent overwrites), validates student class membership, and returns per-student `{ inserted, updated, skipped, failed }`.
6. **Soft Deletion & Identifier Reuse:**
   - Soft-delete `User`s (`isActive: false`, `deletedAt`, `deletedBy`); preserve all academic history; never deactivate student `ClassGroup`s; never reuse `email`, `rollNumber`, or `facultyId`.
   - Deactivating a teacher flags active `CourseOffering`s (`reassignmentRequired: true`) for Admin reassignment.
   - Restoration (`PATCH /api/admin/users/:id/restore`) clears `deletedAt`/`deletedBy` and sets `isActive: true`.
7. **File Security (Immediate Pre-Production Release):**
   - Remove public `app.use('/uploads', ...)` from `backend/server.js`.
   - Add authenticated, ownership/class-checked download endpoints: `GET /api/files/submissions/:submissionId`, `GET /api/files/assignments/:assignmentId`, `GET /api/files/materials/:materialId`.
   - Update frontend (`AssignmentDetail.jsx`, `StudyMaterials.jsx`, `TeacherAssignments.jsx`, `TeacherMaterials.jsx`) to download files via `axios` (`responseType: 'blob'`) with JWT `Authorization` header.
8. **Other Finalized Rules:** Single-teacher `CourseOffering`; Complaint transitions `Pending -> In Progress -> Resolved` (or `Pending -> Resolved`) by Admin/assigned responder; exact `Notification.countDocuments` unread count + teacher mark-as-read; immutable `GradeCard` subject snapshots with optional `subjects[].subject` ref.

---

## 3. Final Model Changes

| Model | Additions / Modifications |
|---|---|
| **`User`** | Add `deletedAt (Date, null)`, `deletedBy (ObjectId, null)`, `enrollmentHistory ([{ classGroup, semester, academicYear, specialization, status, startedAt, endedAt, changedBy, reason }])`. Retain `className`, `section` (deprecated fallback). |
| **`Specialization` / `Subject`** | Add `isActive (Boolean, true)`. |
| **`CourseOffering`** | Add `isActive (Boolean, true)`, `reassignmentRequired (Boolean, false)`. |
| **`Assignment`** | Add `courseOffering (ObjectId, null on legacy / req on new)`, `classGroup (ObjectId, null on legacy / req on new)`, `visibilityScope ('CLASS_ONLY'\|'SUBJECT_SHARED', default 'CLASS_ONLY')`, `eligibleClassGroups ([ObjectId])`, `deletedAt (Date, null)`. Enforce `maxMarks >= 1`, `allowedFileTypes`, `maxFileSizeMb`. |
| **`Submission`** | Add `gradedBy (ObjectId, null)`, `gradedAt (Date, null)`. Add `marks: { min: 0 }`. |
| **`Attendance`** | Add `courseOffering (ObjectId)`, `classGroup (ObjectId)`, `academicDateKey (String, 'YYYY-MM-DD' IST)`. |
| **`StudyMaterial`** | Add `courseOffering (ObjectId, null)`, `visibilityScope ('CLASS_ONLY'\|'SUBJECT_SHARED', default 'CLASS_ONLY')`, `eligibleClassGroups ([ObjectId])`, `deletedAt (Date, null)`. |
| **`Performance`** | Add `courseOffering (ObjectId, null)`, `visibilityNeedsReview (Boolean, false)`. |
| **`GradeCard`** | Add `subjects[].subject (ObjectId -> Subject, null)` inside immutable snapshot. |
| **`Complaint`** | Add `assignedTo (ObjectId, null)`, `resolvedBy (ObjectId, null)`, `resolvedAt (Date, null)`. |
| **`Announcement`** | Add `classGroup (ObjectId, null)`. |
| **`ClassGroup` / `Notification`** | No field changes. |

---

## 4. Index Strategy & Safe Removal Rule

> **Rule:** Never run blind `syncIndexes()`. Never drop any existing index until all new compound indexes are built, `explain()` / actual query usage is verified, and post-migration checks pass.

| Collection | New Index | Options | Candidate for Later Drop (Only After Verification) | Query Justified |
|---|---|---|---|---|
| `users` | `{ role: 1, classGroup: 1, isActive: 1 }` | — | — | Active class rosters & admin student list |
| `courseofferings` | `{ teacher: 1, isActive: 1 }` | — | — | All teacher portal queries |
| `attendances` | `{ courseOffering: 1, academicDateKey: 1, sessionLabel: 1 }` | — | `student_1` *(only after compound unique & query verification)* | Teacher date roster |
| `attendances` | `{ courseOffering: 1, student: 1, academicDateKey: 1, sessionLabel: 1 }` | `unique: true`, `partialFilterExpression: { courseOffering: { $type: 'objectId' }, academicDateKey: { $type: 'string' } }` | *(keep `student_1_subject_1_date_1_sessionLabel_1` until legacy backfill 100% verified)* | Prevents duplicate IST-day attendance per offering & session |
| `attendances` | `{ academicDateKey: 1, status: 1 }` | — | — | `AdminOverview` today's present/absent count |
| `assignments` | `{ courseOffering: 1, deadline: -1 }`, `{ classGroup: 1, subject: 1, deadline: -1 }`, `{ teacher: 1, deadline: -1 }` | — | — | Scoped assignment listing |
| `submissions` | `{ student: 1, submittedAt: -1 }` | — | — | Student submissions & performance |
| `studymaterials` | `{ subject: 1, classGroup: 1, createdAt: -1 }`, `{ uploadedBy: 1, createdAt: -1 }` | — | — | Student & teacher materials |
| `performances` | `{ student: 1, isVisibleToStudent: 1, date: -1 }`, `{ subject: 1, classGroup: 1, assessmentTitle: 1 }` | — | `student_1` *(after verification)* | Visible marks & teacher visibility toggle |
| `gradecards` | *(keep `student_1_semester_1` unique)* | — | `student_1` *(after verification)* | Student grade cards |
| `announcements` | `{ targetAudience: 1, isPinned: -1, publishedAt: -1 }` | — | — | Role-filtered announcements |
| `complaints` | `{ student: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }` | — | `student_1` *(after verification)* | Student complaints & admin queue |
| `notifications` | `{ user: 1, isRead: 1, createdAt: -1 }` | — | `user_1` *(after verification)* | Exact `unreadCount` + top-15 feed |

---

## 5. Migration, Backup & Real Restoration Sequence

1. **Backup & Real Restoration Test (Mandatory Before Migration):**
   - Export all 14 collections + `manifest.json` (counts + SHA-256 checksums) from `smart_classroom` to `backend/backups/pre_phase1_<ts>/`.
   - Restore the backup into a **separate temporary database** (`smart_classroom_restore_test`), verify all 14 collection counts, sample documents, and indexes match `smart_classroom`, then drop `smart_classroom_restore_test`.
2. **Pre-Migration Ambiguity Check:**
   - Verify `matches.length === 1` for every `Assignment`, `Attendance`, `StudyMaterial`, and `Performance` lacking `courseOffering`/`classGroup`. Abort on any `0` or `>1` match.
3. **Schema Updates & Helpers:**
   - Update Mongoose models, add `toAcademicDateKey` (`Asia/Kolkata`), `canStudentAccessAssignment`, and `withTransaction` (runtime `hello.setName` check).
4. **Idempotent Backfill (`migratePhase1.js`) + Per-Doc Audit Log:**
   - Never overwrite existing valid refs.
   - Seed `User.enrollmentHistory` (`ACTIVE`) for existing students.
   - Backfill `Assignment`, `Attendance` (incl. `academicDateKey`), `StudyMaterial`, `Performance`, `GradeCard.subjects[].subject`.
   - Flag the 4 uncertain `Performance` docs (`isVisibleToStudent: false, visibilityNeedsReview: true`).
   - Write `migration_audit_<ts>.json` (`{ collection, _id, addedFields }`) for exact per-document rollback (`rollbackPhase1.js`).
5. **Index Build, Query Verification & Deferred Drops:**
   - Build new compound indexes -> verify `explain()` & post-migration counts -> only then explicitly `dropIndex()` verified redundant single-field indexes.

---

## 6. Essential Verification Tests

1. **Cross-Class Isolation (`Assignment` & `StudyMaterial`):** Class `G2` student attempting list, detail, attachment download, or submission for `G1` (`CLASS_ONLY` or un-listed in `eligibleClassGroups`) -> `403`/excluded; `?subject=` bypass blocked.
2. **Attendance IST Midnight & Duplicate Protection:** `23:55 IST` (`18:25 UTC`) vs `00:05 IST` (`18:35 UTC`) produce distinct `academicDateKey`s; duplicate submit without `overwriteExisting: true` reports `skipped` without overwriting; partial failure returns per-student status.
3. **Legacy `Performance` Visibility:** 4 flagged records stay hidden until explicitly published; `ADMIN` marks remain non-editable by teachers.
4. **Authenticated File Downloads:** Unauthenticated `GET /uploads/...` -> `404`; wrong-class student on `/api/files/*` -> `403`; authorized student/teacher -> `200`.
5. **Enrollment History & Soft Delete:** Class transfer closes old `enrollmentHistory` entry and opens new one without altering historical `Attendance`/`GradeCard`; teacher deactivation flags `CourseOffering`s (`reassignmentRequired: true`) without affecting student `ClassGroup`s.
