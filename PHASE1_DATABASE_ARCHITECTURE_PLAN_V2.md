# CAMPUSBUZZ (CampusClick) — PHASE 1: DATABASE ARCHITECTURE & DATA INTEGRITY PLAN (V2)

> **Status:** **DESIGN-ONLY REVISION (V2) — NO CODE, SCHEMAS, INDEXES, OR DATABASE RECORDS MODIFIED.**
> Waiting for explicit review and approval of V2 before any implementation or migration begins.

---

## 1. Corrected Database Relationship Diagram

```mermaid
erDiagram
    Specialization ||--o{ ClassGroup : "defines"
    Specialization ||--o{ Subject : "defines"
    ClassGroup ||--o{ User : "enrolls students (classGroup)"
    ClassGroup ||--o{ CourseOffering : "classGroup"
    Subject ||--o{ CourseOffering : "subject"
    User ||--o{ CourseOffering : "teacher"

    CourseOffering ||--o{ Assignment : "courseOffering (REQUIRED on new)"
    ClassGroup ||--o{ Assignment : "classGroup (denormalized scope, REQUIRED on new)"
    Subject ||--o{ Assignment : "subject"
    User ||--o{ Assignment : "teacher"

    CourseOffering ||--o{ Attendance : "courseOffering (REQUIRED on new)"
    ClassGroup ||--o{ Attendance : "classGroup (REQUIRED on new)"
    Subject ||--o{ Attendance : "subject"
    User ||--o{ Attendance : "student / markedBy"

    CourseOffering ||--o{ StudyMaterial : "courseOffering (null iff visibilityScope=SUBJECT_SHARED)"
    ClassGroup ||--o{ StudyMaterial : "classGroup (null iff visibilityScope=SUBJECT_SHARED)"
    Subject ||--o{ StudyMaterial : "subject"
    User ||--o{ StudyMaterial : "uploadedBy"

    CourseOffering ||--o{ Performance : "courseOffering (optional for legacy/admin)"
    ClassGroup ||--o{ Performance : "classGroup (REQUIRED on new)"
    Subject ||--o{ Performance : "subject"
    User ||--o{ Performance : "student / gradedBy"

    Assignment ||--o{ Submission : "assignment"
    User ||--o{ Submission : "student / gradedBy"
    User ||--o{ GradeCard : "student"
    Subject ||--o{ GradeCard : "optional ref inside immutable subject snapshot"
    User ||--o{ Complaint : "student / resolvedBy"
    User ||--o{ Notification : "user"
    User ||--o{ Announcement : "author"
```

---

## 2. Final Proposed Model Changes & Null/Shared-Data Semantics

### Explicit `null` & Shared-Data Semantics (Addressing Review Point 5)
**Rule:** `null` NEVER automatically grants cross-class access.

| Model | Meaning of `classGroup: null` / `courseOffering: null` | Explicit Sharing Mechanism (if needed) |
|---|---|---|
| **`Assignment`** | **FORBIDDEN for new records.** Legacy `null` records must be 100% backfilled in Phase 1 before enabling strict filtering. Students never see `classGroup: null` assignments. | `visibilityScope: 'CLASS_ONLY' \| 'SUBJECT_SHARED'` (default `'CLASS_ONLY'`). Only Admin (or explicitly authorized multi-section workflow) could ever create `'SUBJECT_SHARED'`; teachers create `'CLASS_ONLY'` tied to a specific `courseOffering`. |
| **`StudyMaterial`** | **FORBIDDEN to grant cross-class access via bare `null`.** Instead, add `visibilityScope: 'CLASS_ONLY' \| 'SUBJECT_SHARED'` (default `'CLASS_ONLY'`). | Students only see materials where `(classGroup === user.classGroup)` OR `(visibilityScope === 'SUBJECT_SHARED' && subject ∈ curriculum.subjectIds)`. Legacy 4 seeded materials will be backfilled to their exact `CourseOffering` + `ClassGroup` (or explicitly marked `'SUBJECT_SHARED'` if intended for all sections of that subject). |
| **`Attendance`** | **FORBIDDEN.** Every attendance record belongs to one student, one `courseOffering`, one `classGroup`, one `subject`, one normalized UTC date, and one `sessionLabel`. | Not shareable across classes. |
| **`Performance`** | **FORBIDDEN for new records.** Every mark belongs to one student, one `subject`, and one `classGroup` (plus `courseOffering` when tied to a teacher offering). | Not shareable across classes; visibility to student is governed solely by `isVisibleToStudent` (`true` / `false`). |

### Final Proposed Model Changes (All 14 Models)

1. **`User`**:
   - **Add:** `deletedAt: { type: Date, default: null }`, `deletedBy: { type: ObjectId, ref: 'User', default: null }`.
   - **Retain (deprecated for display fallback):** `className`, `section`.
   - **Rule:** Soft-delete sets `isActive: false`, `deletedAt: new Date()`, `deletedBy: req.user._id`. Never hard-delete users with academic history.
2. **`Specialization`**:
   - **Add:** `isActive: { type: Boolean, default: true }`.
3. **`ClassGroup`**:
   - **No schema changes** (already has `name`, `semester`, `specialization`, `academicYear`, `isActive`, unique index).
4. **`Subject`**:
   - **Add:** `isActive: { type: Boolean, default: true }`.
5. **`CourseOffering`**:
   - **Add:** `isActive: { type: Boolean, default: true }`.
6. **`Assignment`**:
   - **Add:** `courseOffering: { type: ObjectId, ref: 'CourseOffering', default: null }` (required at API/controller level for all new creations), `classGroup: { type: ObjectId, ref: 'ClassGroup', default: null }` (required at API/controller level), `visibilityScope: { type: String, enum: ['CLASS_ONLY', 'SUBJECT_SHARED'], default: 'CLASS_ONLY' }`, `deletedAt: { type: Date, default: null }`.
   - **Modify:** `maxMarks: { type: Number, default: 20, min: 1 }`. Enforce `allowedFileTypes` & `maxFileSizeMb` at upload time.
7. **`Submission`**:
   - **Add:** `gradedBy: { type: ObjectId, ref: 'User', default: null }`, `gradedAt: { type: Date, default: null }`.
   - **Modify:** `marks: { type: Number, default: null, min: 0 }`.
8. **`Attendance`**:
   - **Add:** `courseOffering: { type: ObjectId, ref: 'CourseOffering', default: null }` (required on new), `classGroup: { type: ObjectId, ref: 'ClassGroup', default: null }` (required on new).
   - **Date Normalization Rule:** Always normalize `date` to UTC midnight (`YYYY-MM-DDT00:00:00.000Z`) in controller/service before querying or saving.
   - **Session Uniqueness:** Prevent duplicate attendance per `(student, courseOffering, date, sessionLabel)` AND retain legacy `(student, subject, date, sessionLabel)` protection.
9. **`StudyMaterial`**:
   - **Add:** `courseOffering: { type: ObjectId, ref: 'CourseOffering', default: null }`, `visibilityScope: { type: String, enum: ['CLASS_ONLY', 'SUBJECT_SHARED'], default: 'CLASS_ONLY' }`, `deletedAt: { type: Date, default: null }`.
10. **`Announcement`**:
    - **Add:** `classGroup: { type: ObjectId, ref: 'ClassGroup', default: null }` (optional; `null` means campus/role-wide for `targetAudience`).
11. **`Performance`**:
    - **Add:** `courseOffering: { type: ObjectId, ref: 'CourseOffering', default: null }`.
    - **Backfill:** Populate `classGroup` and `courseOffering` on all existing records; set `isVisibleToStudent: true` where `undefined`.
12. **`GradeCard`**:
    - **Add:** `subjects[].subject: { type: ObjectId, ref: 'Subject', default: null }` inside `subjectGradeSchema` while **retaining** `subjectCode`, `subjectName`, `credits`, `grade` as immutable historical snapshots.
13. **`Complaint`**:
    - **Add:** `assignedTo: { type: ObjectId, ref: 'User', default: null }`, `resolvedBy: { type: ObjectId, ref: 'User', default: null }`, `resolvedAt: { type: Date, default: null }`.
14. **`Notification`**:
    - **No field changes** (index improvement only).

---

## 3. Corrected Index Strategy (With Pre-Drop Verification & Query Justification)

### Exact Existing Indexes Verified in `smart_classroom`
Every existing index was inspected for `key`, `unique`, `sparse`, `partialFilterExpression`, and `collation` (all `partialFilterExpression` and `collation` are `null`):
- `users`: `_id_`, `email_1` (`unique`), `rollNumber_1` (`unique, sparse`), `facultyId_1` (`unique, sparse`)
- `specializations`: `_id_`, `code_1` (`unique`)
- `classgroups`: `_id_`, `name_1_semester_1_specialization_1_academicYear_1` (`unique`)
- `subjects`: `_id_`, `code_1` (`unique`)
- `courseofferings`: `_id_`, `classGroup_1_subject_1_academicYear_1` (`unique`)
- `assignments`: `_id_`
- `submissions`: `_id_`, `assignment_1_student_1` (`unique`)
- `attendances`: `_id_`, `student_1`, `subject_1`, `date_1`, `student_1_subject_1_date_1_sessionLabel_1` (`unique`)
- `studymaterials`: `_id_`
- `announcements`: `_id_`
- `performances`: `_id_`, `student_1`
- `gradecards`: `_id_`, `student_1`, `student_1_semester_1` (`unique`)
- `complaints`: `_id_`, `student_1`
- `notifications`: `_id_`, `user_1`

### Index Changes & Exact Query Justification
> **Safety Rule:** Do **NOT** blindly run `Model.syncIndexes()` without first reviewing the diff. Drop only explicitly verified redundant indexes via `collection.dropIndex(name)` after confirming their replacement compound index is built.

| Collection | Proposed Index | Unique / Options | Query Pattern Justifying Index | Redundant Index to Drop (Explicitly) |
|---|---|---|---|---|
| `users` | `{ role: 1, classGroup: 1, isActive: 1 }` | No | `User.find({ role: 'STUDENT', classGroup, isActive: true })`, `AdminStudents` & teacher rosters | None (keep `email_1`, `rollNumber_1` sparse, `facultyId_1` sparse) |
| `courseofferings` | `{ teacher: 1, isActive: 1 }` | No | `CourseOffering.find({ teacher: teacherId })` in `teacherController` | None (keep `classGroup_1_subject_1_academicYear_1` unique) |
| `attendances` | `{ courseOffering: 1, date: 1, sessionLabel: 1 }` | No | Teacher attendance date lookup (`offeringId` + `date` + `sessionLabel`) | Drop `student_1` (strict prefix of `student_1_subject_1_date_1_sessionLabel_1` unique index) |
| `attendances` | `{ courseOffering: 1, student: 1, date: 1, sessionLabel: 1 }` | **Unique** (`partialFilterExpression: { courseOffering: { $type: 'objectId' } }`) | Guarantees no duplicate attendance per student + offering + date + session once backfilled | Keep `student_1_subject_1_date_1_sessionLabel_1` unique index + `subject_1` + `date_1` (used by `AdminOverview` today-date query) |
| `assignments` | `{ courseOffering: 1, deadline: -1 }` | No | Student & teacher assignments scoped by `courseOffering` | None |
| `assignments` | `{ teacher: 1, deadline: -1 }` | No | `Assignment.find({ teacher: req.user._id }).sort({ deadline: -1 })` | None |
| `assignments` | `{ classGroup: 1, subject: 1, deadline: -1 }` | No | Student curriculum + classGroup assignment feed | None |
| `submissions` | `{ student: 1, submittedAt: -1 }` | No | `GET /api/submissions/my` & `GET /api/performance/overview` | None (keep `assignment_1_student_1` unique) |
| `studymaterials` | `{ subject: 1, classGroup: 1, createdAt: -1 }` | No | `GET /api/materials` student feed | None |
| `studymaterials` | `{ uploadedBy: 1, createdAt: -1 }` | No | `GET /api/teacher/materials` | None |
| `performances` | `{ student: 1, isVisibleToStudent: 1, date: -1 }` | No | `GET /api/performance/overview` & `/subjects` | Drop `student_1` after compound index is created |
| `performances` | `{ subject: 1, classGroup: 1, assessmentTitle: 1 }` | No | `GET /api/teacher/marks` & `toggleAssessmentVisibility` | — |
| `gradecards` | *(keep `student_1_semester_1` unique)* | Yes | `GradeCard.find({ student }).sort({ semester: 1 })` | Drop `student_1` (strict prefix of `student_1_semester_1`) |
| `announcements` | `{ targetAudience: 1, isPinned: -1, publishedAt: -1 }` | No | `GET /api/announcements` sorted feed | None |
| `complaints` | `{ student: 1, createdAt: -1 }` | No | `GET /api/complaints/my` | Drop `student_1` after compound index is created |
| `notifications` | `{ user: 1, isRead: 1, createdAt: -1 }` | No | `Notification.countDocuments({ user, isRead: false })` + top-15 feed | Drop `user_1` after compound index is created |

---

## 4. Migration Ambiguity Report (Live Database `smart_classroom`)

A read-only ambiguity scan was executed against all documents in `smart_classroom`:

| Collection | Total Docs | Exact 1-to-1 `CourseOffering` Match | Ambiguous (>1 Match) | Missing (0 Matches) | Notes / Action Required |
|---|---|---|---|---|---|
| `assignments` | **5** | **5** | **0** | **0** | All 5 match 1 `CourseOffering` via `(subject, teacher)`. |
| `attendances` | **78** | **78** | **0** | **0** | All 78 match 1 `CourseOffering` via `(student.classGroup, subject)`. All 78 dates are already normalized midnight UTC (`T00:00:00.000Z`); `0` duplicate `(student, subject, day)` rows exist. |
| `studymaterials` | **4** | **4** | **0** | **0** | All 4 currently have `classGroup: undefined` and match 1 `CourseOffering` via `(subject, uploadedBy)`. |
| `performances` | **10** | **10** | **0** | **0** | `5/10` have `classGroup: null`, `4/10` lack `isVisibleToStudent`. All 10 match 1 `CourseOffering` via `(student.classGroup, subject)`. |

**Strict Migration Rule (Even Though Current DB Has 0 Ambiguities):**
- The migration script MUST NEVER pick `matches[0]` blindly.
- For every record, it must verify `academicYear`, `classGroup`, `subject`, and `teacher` (where applicable), skip records that already have a valid non-null reference, and **write any `matches.length !== 1` record to an explicit `ambiguous` / `missing` JSON report and abort strict-mode enforcement until manually mapped**.

---

## 5. Transaction & Recovery Strategy

### 1. ACID Transactions vs. Compensating Operations
- **Actual MongoDB ACID Transactions** (`session.startTransaction()`): Provide all-or-nothing atomicity, snapshot isolation, and automatic server-side rollback across multiple collections. **Requirement:** MongoDB **Replica Set** (or sharded cluster).
- **Compensating Writes (on Standalone MongoDB):** Do **NOT** provide full ACID guarantees (no multi-document isolation; a process crash mid-flight can leave partial state requiring recovery). They must never be described as equivalent to ACID transactions.

### 2. Multi-Document Operations Requiring Atomicity
1. `createTeacherAssignment` / `createTeacherMaterial` / `createAdminAnnouncement`: Primary document insert + bulk `Notification` insert.
2. `gradeSubmission`: `Submission` update (`marks`, `feedback`, `status`) + `Notification` insert.
3. `deleteTeacherAssignment`: `Assignment` soft-delete/delete + `Submission` cleanup (only if 0 submissions, or soft-delete both).
4. `softDeleteUser` (`AdminStudents` / `AdminTeachers`): `User` archival (`isActive: false`, `deletedAt`) + `CourseOffering` deactivation check.

### 3. Recommended Development & Failure-Recovery Strategy
- **Preferred:** Enable a single-node local Replica Set (`mongod --replSet rs0` + `rs.initiate()`) in local/staging/prod so `mongoose.startSession()` provides genuine ACID transactions.
- **Fallback when Topology is Standalone (current local state):**
  - Primary academic record writes (`Assignment`, `Submission`, `Attendance`, `Performance`) execute **first** with idempotent `upsert` / unique keys.
  - Secondary `Notification` writes execute **after** the primary write succeeds; a notification failure is logged and flagged rather than corrupting the primary academic record (or retried safely since notifications are non-blocking side effects).
  - For `markClassAttendance`: use `Attendance.bulkWrite` with `ordered: false` and unique `{ courseOffering, student, date, sessionLabel }` so re-running after a partial failure is 100% idempotent.
  - For file uploads (`POST /api/assignments/:id/submit`, `POST /api/teacher/assignments`, `POST /api/teacher/materials`): wrap DB write in `try/catch` and `fs.unlink` `req.file.path` on any DB/validation failure so no orphaned files remain on disk.

---

## 6. Authorization Review (Backend Read & Write Rules)

Every student and teacher endpoint must enforce ownership and class membership **on the backend** (never relying on frontend filtering):

| Domain | Student Authorization Rule (Backend) | Teacher Authorization Rule (Backend) |
|---|---|---|
| **`Assignment`** | `GET /api/assignments`: ignore arbitrary `?subject=` outside `curriculum.subjectIds` (return `403` or intersect with `curriculum.subjectIds`). Require `(classGroup === req.user.classGroup)` OR `(visibilityScope === 'SUBJECT_SHARED' && subject ∈ curriculum.subjectIds)`. Same check on `GET /api/assignments/:id` and `POST /api/assignments/:id/submit`. | `GET/POST/PUT/DELETE`: Verify `CourseOffering` belongs to `teacher: req.user._id` (on create) and `assignment.teacher === req.user._id` (on read/update/delete/submissions). Roster in `getAssignmentSubmissions` must query ONLY `assignment.classGroup` (not all sections of that subject). |
| **`Submission`** | Only view/create own submissions (`student: req.user._id`) for assignments passing the assignment class/curriculum check above. | Only view/grade submissions for assignments where `assignment.teacher === req.user._id`. |
| **`Attendance`** | `GET /api/attendance/:subjectId` & `/bunk-planner/:subjectId`: verify `subjectId` is in `req.user`'s `getStudentCurriculum()` (`403` otherwise). Only query `student: req.user._id`. | `GET/POST /api/teacher/attendance`: verify `CourseOffering` belongs to `teacher: req.user._id` AND every `studentId` in `records` belongs to `offering.classGroup` (`400`/`403` otherwise). |
| **`StudyMaterial`** | `GET /api/materials` & `GET /api/materials/:id`: verify `subject ∈ curriculum.subjectIds` AND `(classGroup === req.user.classGroup \|\| visibilityScope === 'SUBJECT_SHARED')`. | `POST`: verify `CourseOffering` belongs to `req.user._id`. `DELETE`: verify `uploadedBy === req.user._id`. |
| **`Performance`** | `GET /api/performance/overview` & `/subjects`: filter `student: req.user._id, isVisibleToStudent: { $ne: false }`. | `GET/POST/PATCH/DELETE`: verify teacher teaches the `CourseOffering` / `(subject, classGroup)`. Block edits/deletes on `source === 'ADMIN'` (visibility toggle only). |
| **`/uploads` Static Files** | **Current Gap:** `/uploads` is public. Proposed follow-up (Phase 2): replace public `express.static('/uploads')` with authenticated download routes checking role + assignment/material ownership. | Same as Student. |

**Cross-Class Access Tests Required Post-Implementation:**
1. Student in Class `G2` attempting `GET /api/assignments/:id`, `POST /api/assignments/:id/submit`, `GET /api/materials/:id`, or `GET /api/assignments?subject=<otherSubjectId>` for a Class `G1` / other-semester resource -> must receive `403` or empty set.
2. Teacher `FAC101` attempting to mark attendance, upload marks, or grade submissions for a `CourseOffering` assigned to `FAC102` -> must receive `403`/`404`.
3. Teacher attempting to edit `marksObtained` on an `ADMIN`-sourced `Performance` record -> must receive `403`.

---

## 7. Migration & Rollback Sequence

1. **Pre-Migration Backup:**
   - Export all 14 collections of `smart_classroom` to `backend/backups/pre_phase1_<timestamp>/` (JSON + BSON via `mongodump` or Node export script) and verify document counts.
2. **Pre-Migration Validation Check:**
   - Run read-only ambiguity script; abort if any `Assignment`, `Attendance`, `StudyMaterial`, or `Performance` record has `0` or `>1` `CourseOffering` matches.
3. **Schema Deployment (Additive Only):**
   - Add new optional fields (`courseOffering`, `classGroup`, `visibilityScope`, `deletedAt`, `deletedBy`, `gradedBy`, `gradedAt`, `subjects[].subject`, `assignedTo`, `resolvedBy`, `resolvedAt`) without removing legacy fields.
4. **Idempotent Backfill Script (`migratePhase1.js`):**
   - Only `$set` fields that are currently `null`/`undefined` (never overwrite existing valid refs):
     - `Assignment`: set `courseOffering`, `classGroup`, `visibilityScope: 'CLASS_ONLY'`.
     - `Attendance`: normalize `date` to UTC midnight if needed, set `courseOffering`, `classGroup`.
     - `StudyMaterial`: set `courseOffering`, `classGroup`, `visibilityScope: 'CLASS_ONLY'` (or `'SUBJECT_SHARED'` if flagged).
     - `Performance`: set `courseOffering`, `classGroup`, and `isVisibleToStudent: true` where missing.
     - `GradeCard`: set `subjects[].subject` by `Subject.code` lookup (keeping snapshot strings intact).
   - Output JSON migration report (`mapped`, `skippedExisting`, `ambiguous`, `missing`).
5. **Controlled Index Creation & Explicit Redundant Index Removal:**
   - Create all new compound indexes first (`createIndexes()`).
   - Verify new indexes are `READY`, then explicitly `dropIndex()` only `attendances.student_1`, `gradecards.student_1`, `performances.student_1`, `complaints.student_1`, `notifications.user_1`. (Do **not** run blind `syncIndexes()`.)
6. **Post-Migration Validation:**
   - Re-verify all 14 collection document counts match pre-migration backup.
   - Verify `0` `Assignment`s, `0` `Attendance`s, `0` `Performance`s have `null` `classGroup` (and `0` `StudyMaterial`s have bare `null` without `visibilityScope: 'SUBJECT_SHARED'`).
   - Run cross-class access tests and existing API verification suite.
7. **Rollback Strategy:**
   - **Data rollback:** Run `rollbackPhase1.js` to `$unset` newly added fields (for documents touched by `migratePhase1.js`), or restore `smart_classroom` from `backend/backups/pre_phase1_<timestamp>/`.
   - **Index rollback:** Recreate dropped single-field indexes and drop newly added compound indexes if needed.

---

## 8. Risks Requiring Manual Decisions Before Implementation

1. **Legacy `StudyMaterial` Scope (`4` docs):** Should the 4 seeded `StudyMaterial` documents be scoped strictly to Class `G2` (`visibilityScope: 'CLASS_ONLY'`, `classGroup: G2`) or marked `visibilityScope: 'SUBJECT_SHARED'` across all sections of those subjects?
2. **Replica Set vs. Standalone in Local Dev:** Should we enable a single-node MongoDB Replica Set (`rs0`) locally so ACID transactions are active in dev, or keep Standalone with idempotent primary writes + post-commit notifications?
3. **`/uploads` Static Serving:** Protecting `/uploads` behind JWT download endpoints requires changing `<a href={fileUrl}>` in `AssignmentDetail.jsx`, `StudyMaterials.jsx`, `TeacherAssignments.jsx`, `TeacherMaterials.jsx` to authenticated blob downloads or signed URLs. Confirm whether `/uploads` auth protection should be included in Phase 1 or deferred to Phase 2 (Security Hardening).
4. **Hard Delete vs. Soft Delete UX:** When Admin soft-deletes a student (`isActive: false`, `deletedAt`), should the Admin Students table hide soft-deleted students by default (with an "Archived" filter) or show them under "Inactive"?

---

**Waiting for your review and explicit approval of V2 (and decisions on Section 8) before making any code, schema, index, or database changes.**
