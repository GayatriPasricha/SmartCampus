# CAMPUSBUZZ (CampusClick) — PHASE 1 FINAL DATABASE PLAN (V3)

> **Status:** **DESIGN ONLY (FINAL V3) — NO SOURCE CODE, SCHEMAS, INDEXES, OR DATABASE RECORDS MODIFIED.**
> Preserves all validated V2 decisions and resolves the 7 final review items. Waiting for approval before implementation.

---

## 1. Final Relationship Diagram

```mermaid
erDiagram
    Specialization ||--o{ ClassGroup : "defines"
    Specialization ||--o{ Subject : "defines"
    ClassGroup ||--o{ User : "enrolls students (classGroup)"
    ClassGroup ||--o{ CourseOffering : "classGroup"
    Subject ||--o{ CourseOffering : "subject"
    User ||--o{ CourseOffering : "single teacher"

    CourseOffering ||--o{ Assignment : "courseOffering (required)"
    ClassGroup ||--o{ Assignment : "classGroup (required)"
    CourseOffering ||--o{ Attendance : "courseOffering (required)"
    ClassGroup ||--o{ Attendance : "classGroup (required)"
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

## 2. Resolution of the 7 Final Corrections

### 2.1 Performance Visibility (Fail-Closed)
- **Verified Fact (`smart_classroom`):** 6 of 10 `Performance` docs have explicit `isVisibleToStudent`; **4 docs** (`6b16ce3cb40c6672f5c1d8e0`..`d8e3`, seeded prior to field addition, `source` absent) lack `isVisibleToStudent`.
- **Rule:** Never auto-publish (`isVisibleToStudent: true`) records where `isVisibleToStudent` is missing.
  - Migration sets `isVisibleToStudent: false` and `visibilityNeedsReview: true` on any record lacking `isVisibleToStudent`, and writes those 4 IDs to `migration_report.json` for manual Admin/Teacher review.
  - Student queries (`getPerformanceOverview`, `getSubjectPerformance`) switch from `{ $ne: false }` to strict `{ isVisibleToStudent: true }` once migration & review complete.

### 2.2 Attendance Timezone & Day Uniqueness (`Asia/Kolkata`)
- **Institution Timezone:** `Asia/Kolkata` (`UTC+05:30`, no DST).
- **Date Storage & Normalization:**
  - Store `academicDateKey` (`String`, `'YYYY-MM-DD'` in `Asia/Kolkata`, e.g. `'2026-12-08'`) alongside normalized `date` (`Date`, UTC midnight of `academicDateKey`: `YYYY-MM-DDT00:00:00.000Z`).
  - Helper `toAcademicDateKey(input)` converts any `Date` or `'YYYY-MM-DD'` string using `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`.
  - Unique constraint `(student, courseOffering, academicDateKey, sessionLabel)` guarantees the same local `Asia/Kolkata` academic day cannot have duplicate attendance for a student + offering + session, even around UTC/IST midnight (`18:30 UTC`–`23:59 UTC`).
  - **Admin Overview Today Query:** Computes `todayKey` in `Asia/Kolkata` and queries `{ academicDateKey: todayKey }` (replacing server-local `setHours(0,0,0,0)`).

### 2.3 Shared Resources (`SUBJECT_SHARED` vs `CLASS_ONLY`)
- **Default:** `visibilityScope: 'CLASS_ONLY'` on `Assignment` and `StudyMaterial` (`classGroup` + `courseOffering` required).
- **Explicit Sharing (`SUBJECT_SHARED`):**
  - Permitted only when scoped by `subject`, `specialization`, `semester`, `academicYear`, and an explicit `eligibleClassGroups: [ObjectId -> ClassGroup]` array (plus `visibilityScope: 'SUBJECT_SHARED'`).
  - Student access rule: `(visibilityScope === 'CLASS_ONLY' && classGroup === user.classGroup)` OR `(visibilityScope === 'SUBJECT_SHARED' && subject ∈ curriculum.subjectIds && user.classGroup ∈ eligibleClassGroups)`.
  - `null` never grants cross-class access.

### 2.4 Soft Deletion, Reassignment, Restoration & Identifier Reuse
- **Students & Teachers:** `DELETE /api/admin/students/:id` and `DELETE /api/admin/teachers/:id` perform soft deletion (`isActive: false`, `deletedAt: new Date()`, `deletedBy: req.user._id`). All `Attendance`, `Submission`, `Performance`, `GradeCard`, and `Complaint` history is preserved.
- **Teacher Deactivation & CourseOfferings:** Before deactivating a teacher, check active `CourseOffering`s (`{ teacher: id, isActive: true }`). Flag/return those offerings (`requiresReassignment: true` / `reassignmentRequired: true` or block until reassigned, while never deactivating `ClassGroup`s or student enrollments).
- **Student Classes:** Never deactivated when a student or teacher is soft-deleted.
- **Restoration:** `PATCH /api/admin/users/:id/restore` clears `deletedAt: null`, `deletedBy: null`, sets `isActive: true`.
- **Identifier Reuse (`email`, `rollNumber`, `facultyId`):** Unique indexes remain enforced across all documents (including soft-deleted users) so historical academic identifiers are **never** reassigned to a different person (preventing identity collision in historical records).

### 2.5 Attendance Bulk Operations & Idempotency
- `POST /api/teacher/attendance` (`markClassAttendance`) accepts `{ offeringId, date, sessionLabel = 'Lecture 1', overwriteExisting = false, records: [{ studentId, status }] }`:
  - **Pre-validation:** Verify `offering` belongs to `req.user._id`, validate every `studentId` belongs to `offering.classGroup` and is `isActive: true`.
  - **No silent overwrites:** If an entry already exists for `(student, courseOffering, academicDateKey, sessionLabel)` and `overwriteExisting !== true` (explicit edit mode from UI), report it as `skipped_existing` (or update only when `overwriteExisting: true` is explicitly sent by the Attendance edit flow, returning `{ updated, inserted, skipped, failed }`).
  - **Per-student reporting & safe retries:** Execute via `Attendance.bulkWrite(..., { ordered: false })` or per-student controlled loop returning `{ summary: { inserted, updated, skipped, failed }, results: [{ studentId, status: 'inserted'|'updated'|'skipped'|'failed', reason? }] }`. Retrying the same payload is idempotent.

### 2.6 File Security (Immediate Security-Hardening Release)
- **Remove public static serving** of `/uploads` in `backend/server.js` (`app.use('/uploads', ...)` must be removed before production).
- **Add authenticated download endpoints** (with `protect` + ownership/classGroup checks):
  - `GET /api/files/submissions/:submissionId` -> allowed for `submission.student === req.user._id`, the assignment's `teacher`, or `ADMIN`.
  - `GET /api/files/assignments/:assignmentId` -> allowed for assignment's `teacher`, enrolled students matching assignment's `classGroup`/`eligibleClassGroups`, or `ADMIN`.
  - `GET /api/files/materials/:materialId` -> allowed for `uploadedBy`, enrolled students matching material's `classGroup`/`eligibleClassGroups`, or `ADMIN`.
- **Frontend changes required:** Replace direct `<a href={fileUrl}>` links in `AssignmentDetail.jsx`, `StudyMaterials.jsx`, `TeacherAssignments.jsx`, and `TeacherMaterials.jsx` with an authenticated `downloadFile(apiEndpoint, fileName)` helper (`axios` with `responseType: 'blob'` + `URL.createObjectURL`), so the JWT `Authorization` header is sent on every file download.

### 2.7 Other Finalized Decisions
- **Complaint Lifecycle & Permissions:** Allowed transitions: `Pending` -> `In Progress` -> `Resolved` (plus `Pending` -> `Resolved`). Only `ADMIN` (or assigned `TEACHER` if `assignedTo` is set) can update `status` and `adminResponse` (appending to `statusHistory` and setting `resolvedBy`/`resolvedAt` on `Resolved`). Students can only `GET` and `POST` their own complaints.
- **Notification Read Status:** `unreadCount` must be computed via `Notification.countDocuments({ user: req.user._id, isRead: false })` (never from the `.limit(15)` slice). Add `PATCH /api/teacher/notifications/:id/read` (and `PATCH /api/*/notifications/read-all`) for parity with Student.
- **CourseOffering Ownership:** Retain **single-teacher ownership** (`teacher: ObjectId`, 1 teacher per `CourseOffering`) — matches all existing UI, attendance, assignment, and grading flows with no co-teaching requirement.
- **Student Class Transfers & Semester Progression:** Updating `student.classGroup` / `student.semester` in `AdminStudents` moves active enrollment forward without mutating historical `Attendance`, `Submission`, `Performance`, or `GradeCard` records (because `Attendance`, `Performance`, and `GradeCard` store historical `classGroup`/`subject`/`semester` context).
- **Verified Backup & Per-Document Rollback:** Pre-migration export writes per-collection JSON + SHA-256/count manifest (`manifest.json`) and verifies restored counts on dry-run. `migratePhase1.js` records an audit log (`migration_audit_<ts>.json`) listing exact `{ collection, _id, addedFields }` per document so `rollbackPhase1.js` can `$unset` only fields added by that run.
- **Safe Index Removal:** Never run blind `syncIndexes()`. Build new compound indexes first, verify `READY` status, then explicitly `dropIndex` only the 5 verified redundant indexes (`attendances.student_1`, `gradecards.student_1`, `performances.student_1`, `complaints.student_1`, `notifications.user_1`).

---

## 3. Final Model Changes (Concise Summary)

- **`User`:** Add `deletedAt (Date, null)`, `deletedBy (ObjectId -> User, null)`. Retain `className`, `section` (deprecated display fallback).
- **`Specialization` / `Subject` / `CourseOffering`:** Add `isActive (Boolean, true)`. Add `reassignmentRequired (Boolean, false)` on `CourseOffering`.
- **`Assignment`:** Add `courseOffering (ObjectId, null on legacy / req on new)`, `classGroup (ObjectId, null on legacy / req on new)`, `visibilityScope ('CLASS_ONLY'|'SUBJECT_SHARED', default 'CLASS_ONLY')`, `eligibleClassGroups ([ObjectId])`, `deletedAt (Date, null)`. Enforce `maxMarks >= 1`, `allowedFileTypes`, `maxFileSizeMb`.
- **`Submission`:** Add `gradedBy (ObjectId, null)`, `gradedAt (Date, null)`. Add `marks: { min: 0 }`.
- **`Attendance`:** Add `courseOffering (ObjectId)`, `classGroup (ObjectId)`, `academicDateKey (String, 'YYYY-MM-DD' IST)`.
- **`StudyMaterial`:** Add `courseOffering (ObjectId, null)`, `visibilityScope ('CLASS_ONLY'|'SUBJECT_SHARED', default 'CLASS_ONLY')`, `eligibleClassGroups ([ObjectId])`, `deletedAt (Date, null)`.
- **`Performance`:** Add `courseOffering (ObjectId, null)`, `visibilityNeedsReview (Boolean, false)`.
- **`GradeCard`:** Add optional `subjects[].subject (ObjectId -> Subject, null)` inside immutable subject snapshot.
- **`Complaint`:** Add `assignedTo (ObjectId, null)`, `resolvedBy (ObjectId, null)`, `resolvedAt (Date, null)`.
- **`Announcement`:** Add optional `classGroup (ObjectId, null)`.
- **`ClassGroup` / `Notification`:** No field changes.

---

## 4. Index Changes & Query Justification

| Collection | New Index | Options | Explicit Drop | Query Justified |
|---|---|---|---|---|
| `users` | `{ role: 1, classGroup: 1, isActive: 1 }` | — | — | Active class rosters & admin student list |
| `courseofferings` | `{ teacher: 1, isActive: 1 }` | — | — | All teacher portal endpoints |
| `attendances` | `{ courseOffering: 1, academicDateKey: 1, sessionLabel: 1 }` | — | `student_1` | Teacher attendance date lookup |
| `attendances` | `{ courseOffering: 1, student: 1, academicDateKey: 1, sessionLabel: 1 }` | `unique: true`, `partialFilterExpression: { courseOffering: { $type: 'objectId' }, academicDateKey: { $type: 'string' } }` | — | Prevents duplicate IST-day attendance per session |
| `attendances` | `{ academicDateKey: 1, status: 1 }` | — | — | `AdminOverview` today's present/absent aggregation |
| `assignments` | `{ courseOffering: 1, deadline: -1 }`, `{ classGroup: 1, subject: 1, deadline: -1 }`, `{ teacher: 1, deadline: -1 }` | — | — | Teacher & student scoped assignment queries |
| `submissions` | `{ student: 1, submittedAt: -1 }` | — | — | Student submissions & performance overview |
| `studymaterials` | `{ subject: 1, classGroup: 1, createdAt: -1 }`, `{ uploadedBy: 1, createdAt: -1 }` | — | — | Student & teacher material feeds |
| `performances` | `{ student: 1, isVisibleToStudent: 1, date: -1 }`, `{ subject: 1, classGroup: 1, assessmentTitle: 1 }` | — | `student_1` | Student visible marks & teacher visibility toggle |
| `gradecards` | *(keep `student_1_semester_1` unique)* | — | `student_1` | Redundant prefix of unique index |
| `announcements` | `{ targetAudience: 1, isPinned: -1, publishedAt: -1 }` | — | — | Role-filtered announcement feed |
| `complaints` | `{ student: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }` | — | `student_1` | Student complaints & admin queue |
| `notifications` | `{ user: 1, isRead: 1, createdAt: -1 }` | — | `user_1` | Exact `unreadCount` + top-15 feed |

---

## 5. Transaction & Failure-Recovery Strategy

- **Replica Set (`rs0`) Recommended:** Enables true multi-document ACID transactions (`withTransaction`) for `createTeacherAssignment`, `createTeacherMaterial`, `createAdminAnnouncement`, `gradeSubmission`, and `softDeleteUser`.
- **Standalone Fallback (Explicitly Non-ACID):** Primary academic writes execute first with idempotent unique keys; `Notification` inserts execute second as non-blocking side effects (failures logged, never rolling back or corrupting primary records). Uploaded files (`req.file.path`) are deleted via `fs.unlink` in `catch` blocks if DB persistence fails.

---

## 6. Implementation Order & Essential Verification Tests

### Implementation Order
1. **Backup & Manifest:** Export `smart_classroom` to `backend/backups/pre_phase1_<ts>/` with counts & checksums.
2. **Schema Updates & Date/Auth Helpers:** Update Mongoose models + `toAcademicDateKey` (`Asia/Kolkata`) + `withTransaction` helper.
3. **Migration (`migratePhase1.js`):** Ambiguity check (`matches.length !== 1` aborts), backfill refs, set `academicDateKey`, flag 4 uncertain `Performance` docs (`isVisibleToStudent: false, visibilityNeedsReview: true`), write `migration_audit_<ts>.json`.
4. **Index Build & Explicit Drops:** Build new compound indexes -> verify -> drop the 5 redundant single-field indexes.
5. **Backend Authorization & File Security:** Enforce `classGroup`/`courseOffering`/`curriculum` checks across student/teacher routes, implement `overwriteExisting` + bulk reporting in attendance, add `/api/files/*` authenticated download routes, remove public `/uploads` static serving, add teacher notification mark-as-read & soft-delete user logic.
6. **Frontend Updates:** Update file links to authenticated blob downloads; add Admin/Teacher review indicator for flagged legacy `Performance` visibility if needed.

### Essential Verification Tests
1. **Cross-Class Isolation:** Student `G2` requesting `G1` assignment/material/submission/attendance -> `403` (including `?subject=` bypass attempt).
2. **Midnight & Timezone (`Asia/Kolkata`):** Marking attendance at `2026-12-08 23:55 IST` (`18:25 UTC`) and `2026-12-09 00:05 IST` (`18:35 UTC`) creates distinct `academicDateKey`s (`2026-12-08` vs `2026-12-09`); duplicate attempt for same IST day + session is rejected/reported cleanly.
3. **Performance Visibility:** Verify the 4 flagged legacy `Performance` docs remain hidden until explicitly published, and `ADMIN` marks remain non-editable by teachers.
4. **Authenticated File Downloads:** Unauthenticated `GET /uploads/...` -> `404`; authenticated student from wrong class requesting `/api/files/submissions/:id` or `/api/files/materials/:id` -> `403`; authorized student/teacher -> `200` file stream.
5. **Soft Delete & Teacher Reassignment:** Soft-deleted student retains `Attendance`/`GradeCard` history and cannot log in; deactivating a teacher flags active `CourseOffering`s for Admin reassignment without affecting student `ClassGroup`s.

---

## 7. Remaining Unresolved Decisions (Only 2)

1. **Legacy `Performance` Visibility (`4` records: `6b16ce3cb40c6672f5c1d8e0`–`d8e3`):** After migration flags them with `isVisibleToStudent: false, visibilityNeedsReview: true`, should we leave them hidden for the teacher/admin to publish via UI, or do you want those 4 seeded demo records marked `true` during review?
2. **Local MongoDB Replica Set:** Should we configure single-node `rs0` on your local MongoDB instance during Phase 1 so ACID transactions are active in dev, or keep Standalone with the idempotent fallback?
