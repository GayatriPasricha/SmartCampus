import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Plus,
  Search,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Lock,
} from 'lucide-react';
import { teacherService } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';

const ASSESSMENT_TYPES = ['Quiz', 'Midterm', 'Lab', 'Assignment', 'Final'];

export default function TeacherMarks() {
  const [classes, setClasses] = useState([]);
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filterOffering, setFilterOffering] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterVisibility, setFilterVisibility] = useState('ALL');
  const [search, setSearch] = useState('');

  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ marksObtained: '', maxMarks: '', feedback: '' });
  const [savingId, setSavingId] = useState(null);

  // Upload modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalOfferingId, setModalOfferingId] = useState('');
  const [modalStudents, setModalStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [assessmentTitle, setAssessmentTitle] = useState('');
  const [assessmentType, setAssessmentType] = useState('Quiz');
  const [maxMarks, setMaxMarks] = useState('20');
  const [assessmentDate, setAssessmentDate] = useState(new Date().toISOString().slice(0, 10));
  const [isVisibleToStudent, setIsVisibleToStudent] = useState(true);
  const [studentEntries, setStudentEntries] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchMarks = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterOffering) params.offeringId = filterOffering;
      if (filterType !== 'ALL') params.assessmentType = filterType;
      if (filterVisibility !== 'ALL') params.visibility = filterVisibility;
      if (search.trim()) params.search = search.trim();
      const res = await teacherService.getMarks(params);
      setMarks(res.data.data || []);
    } catch {
      setMarks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    teacherService
      .getClasses()
      .then((res) => {
        const list = res.data.data || [];
        setClasses(list);
        if (list.length > 0) setModalOfferingId(list[0]._id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchMarks();
  }, [filterOffering, filterType, filterVisibility]);

  useEffect(() => {
    if (!modalOpen || !modalOfferingId) return;
    setLoadingStudents(true);
    teacherService
      .getClassStudents(modalOfferingId, { sortBy: 'rollNumber', order: 'asc' })
      .then((res) => {
        const students = res.data.data?.students || [];
        setModalStudents(students);
        const initial = {};
        for (const s of students) {
          initial[s._id] = { marksObtained: '', feedback: '' };
        }
        setStudentEntries(initial);
      })
      .catch(() => setModalStudents([]))
      .finally(() => setLoadingStudents(false));
  }, [modalOpen, modalOfferingId]);

  const groupedAssessments = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = new Map();

    for (const m of marks) {
      if (
        q &&
        !m.assessmentTitle?.toLowerCase().includes(q) &&
        !m.student?.name?.toLowerCase().includes(q) &&
        !m.student?.rollNumber?.toLowerCase().includes(q) &&
        !m.subject?.code?.toLowerCase().includes(q) &&
        !m.subject?.name?.toLowerCase().includes(q)
      ) {
        continue;
      }
      const sid = m.subject?._id || 'unknown';
      const key = `${sid}::${m.assessmentTitle}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          subjectId: sid,
          subjectCode: m.subject?.code || '',
          subjectName: m.subject?.name || '',
          assessmentTitle: m.assessmentTitle,
          assessmentType: m.assessmentType,
          maxMarks: m.maxMarks,
          date: m.date,
          source: m.source || 'TEACHER',
          records: [],
        });
      }
      groups.get(key).records.push(m);
    }

    return Array.from(groups.values());
  }, [marks, search]);

  const availableTypes = useMemo(() => {
    const set = new Set(ASSESSMENT_TYPES);
    for (const m of marks) {
      if (m.assessmentType) set.add(m.assessmentType);
    }
    return Array.from(set);
  }, [marks]);

  const handleToggleGroupVisibility = async (group, makeVisible) => {
    try {
      await teacherService.toggleMarksVisibility({
        subjectId: group.subjectId,
        assessmentTitle: group.assessmentTitle,
        isVisibleToStudent: makeVisible,
      });
      setMarks((prev) =>
        prev.map((m) =>
          m.subject?._id === group.subjectId && m.assessmentTitle === group.assessmentTitle
            ? { ...m, isVisibleToStudent: makeVisible }
            : m
        )
      );
    } catch {
      // ignore
    }
  };

  const handleToggleSingleVisibility = async (record) => {
    const nextVisible = record.isVisibleToStudent === false;
    setSavingId(record._id);
    try {
      await teacherService.updateMark(record._id, { isVisibleToStudent: nextVisible });
      setMarks((prev) =>
        prev.map((m) => (m._id === record._id ? { ...m, isVisibleToStudent: nextVisible } : m))
      );
    } finally {
      setSavingId(null);
    }
  };

  const startEdit = (record) => {
    setEditingId(record._id);
    setEditForm({
      marksObtained: String(record.marksObtained),
      maxMarks: String(record.maxMarks),
      feedback: record.feedback || '',
    });
  };

  const saveEdit = async (record) => {
    setSavingId(record._id);
    try {
      const res = await teacherService.updateMark(record._id, {
        marksObtained: Number(editForm.marksObtained),
        maxMarks: Number(editForm.maxMarks),
        feedback: editForm.feedback,
      });
      const updated = res.data.data;
      setMarks((prev) =>
        prev.map((m) =>
          m._id === record._id
            ? {
                ...m,
                marksObtained: updated.marksObtained,
                maxMarks: updated.maxMarks,
                feedback: updated.feedback,
              }
            : m
        )
      );
      setEditingId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update mark.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteMark = async (id) => {
    if (!window.confirm('Delete this student mark record?')) return;
    try {
      await teacherService.deleteMark(id);
      setMarks((prev) => prev.filter((m) => m._id !== id));
    } catch {
      // ignore
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!modalOfferingId || !assessmentTitle.trim() || !maxMarks) {
      setErrorMsg('Please select a class and enter an assessment title and max marks.');
      return;
    }

    const entries = modalStudents
      .map((s) => ({
        studentId: s._id,
        marksObtained: studentEntries[s._id]?.marksObtained ?? '',
        feedback: studentEntries[s._id]?.feedback ?? '',
      }))
      .filter((entry) => entry.marksObtained !== '');

    if (entries.length === 0) {
      setErrorMsg('Please enter marks for at least one student.');
      return;
    }

    setSubmitting(true);
    try {
      await teacherService.upsertMarks({
        offeringId: modalOfferingId,
        assessmentTitle: assessmentTitle.trim(),
        assessmentType,
        maxMarks: Number(maxMarks),
        date: assessmentDate,
        isVisibleToStudent,
        entries,
      });
      setModalOpen(false);
      setAssessmentTitle('');
      fetchMarks();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save marks.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-charcoal">Marks & Exams</h1>
          <p className="text-xs text-muted mt-0.5">
            Upload marks, edit student scores, and control when exam results are visible to students
          </p>
        </div>
        <button
          onClick={() => {
            setErrorMsg('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Upload Marks
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-sand rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          value={filterOffering}
          onChange={(e) => setFilterOffering(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white text-charcoal focus:outline-none focus:border-forest"
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c._id} value={c._id}>
              {c.subject?.code} — {c.subject?.name} ({c.classGroup?.name})
            </option>
          ))}
        </select>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white text-charcoal focus:outline-none focus:border-forest"
        >
          <option value="ALL">All Assessment Types</option>
          {availableTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={filterVisibility}
          onChange={(e) => setFilterVisibility(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white text-charcoal focus:outline-none focus:border-forest"
        >
          <option value="ALL">All Visibility</option>
          <option value="VISIBLE">Visible to Students</option>
          <option value="HIDDEN">Hidden from Students</option>
        </select>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or exam..."
            className="w-full pl-8 pr-3 py-2 text-xs border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
          />
        </div>
      </div>

      {/* Marks Grouped by Assessment */}
      {loading ? (
        <LoadingState message="Loading marks..." />
      ) : groupedAssessments.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No marks uploaded yet"
          description="Click Upload Marks to record quiz, lab, or exam marks for your classes."
        />
      ) : (
        <div className="space-y-4">
          {groupedAssessments.map((group) => {
            const visibleCount = group.records.filter((r) => r.isVisibleToStudent !== false).length;
            const allVisible = visibleCount === group.records.length;
            const allHidden = visibleCount === 0;
            const isCollapsed = Boolean(collapsedGroups[group.key]);

            return (
              <div key={group.key} className="bg-white border border-sand rounded-lg overflow-hidden">
                <div className="px-5 py-4 bg-ivory/60 border-b border-sand flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))
                      }
                      className="p-1 rounded hover:bg-sand/50 text-charcoal"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-forest">{group.subjectCode}</span>
                        <h2 className="font-display text-sm font-semibold text-charcoal">
                          {group.assessmentTitle}
                        </h2>
                        <span className="px-2 py-0.5 rounded bg-sand/60 text-charcoal text-[11px] font-medium">
                          {group.assessmentType}
                        </span>
                        {group.source === 'ADMIN' && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-semibold">
                            University / Admin Exam
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-0.5">
                        {group.subjectName} • Max Marks: {group.maxMarks} •{' '}
                        {group.records.length} student(s)
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        allVisible
                          ? 'bg-emerald-50 text-emerald-700'
                          : allHidden
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {allVisible ? (
                        <>
                          <Eye className="w-3 h-3" /> Visible to Students
                        </>
                      ) : allHidden ? (
                        <>
                          <EyeOff className="w-3 h-3" /> Hidden from Students
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3" /> {visibleCount}/{group.records.length} Visible
                        </>
                      )}
                    </span>

                    {!allVisible && (
                      <button
                        type="button"
                        onClick={() => handleToggleGroupVisibility(group, true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-forest text-white text-xs font-semibold hover:bg-forest/90"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Publish to Students
                      </button>
                    )}
                    {!allHidden && (
                      <button
                        type="button"
                        onClick={() => handleToggleGroupVisibility(group, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-sand bg-white text-charcoal text-xs font-semibold hover:bg-ivory"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        Hide Marks
                      </button>
                    )}
                  </div>
                </div>

                {!isCollapsed && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-ivory/40 text-muted text-[11px] uppercase tracking-wider border-b border-sand">
                        <tr>
                          <th className="px-5 py-2.5 font-semibold">Roll No</th>
                          <th className="px-5 py-2.5 font-semibold">Student</th>
                          <th className="px-5 py-2.5 font-semibold">Marks</th>
                          <th className="px-5 py-2.5 font-semibold">Feedback</th>
                          <th className="px-5 py-2.5 font-semibold">Student Visibility</th>
                          <th className="px-5 py-2.5 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand/60">
                        {group.records.map((rec) => {
                          const isEditing = editingId === rec._id;
                          const isVisible = rec.isVisibleToStudent !== false;
                          return (
                            <tr key={rec._id} className="hover:bg-ivory/40">
                              <td className="px-5 py-3 font-semibold text-forest whitespace-nowrap text-xs">
                                {rec.student?.rollNumber || '—'}
                              </td>
                              <td className="px-5 py-3 text-charcoal font-medium text-xs">
                                {rec.student?.name || 'Student'}
                              </td>
                              <td className="px-5 py-3 whitespace-nowrap text-xs">
                                {isEditing ? (
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="number"
                                      min="0"
                                      value={editForm.marksObtained}
                                      onChange={(e) =>
                                        setEditForm((f) => ({ ...f, marksObtained: e.target.value }))
                                      }
                                      className="w-16 px-2 py-1 border border-sand rounded text-xs"
                                    />
                                    <span className="text-muted">/</span>
                                    <input
                                      type="number"
                                      min="1"
                                      value={editForm.maxMarks}
                                      onChange={(e) =>
                                        setEditForm((f) => ({ ...f, maxMarks: e.target.value }))
                                      }
                                      className="w-16 px-2 py-1 border border-sand rounded text-xs"
                                    />
                                  </div>
                                ) : (
                                  <span className="font-semibold text-charcoal">
                                    {rec.marksObtained} / {rec.maxMarks}
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-3 text-xs text-muted max-w-xs">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editForm.feedback}
                                    onChange={(e) =>
                                      setEditForm((f) => ({ ...f, feedback: e.target.value }))
                                    }
                                    placeholder="Optional feedback"
                                    className="w-full px-2 py-1 border border-sand rounded text-xs text-charcoal"
                                  />
                                ) : (
                                  rec.feedback || '—'
                                )}
                              </td>
                              <td className="px-5 py-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  disabled={savingId === rec._id}
                                  onClick={() => handleToggleSingleVisibility(rec)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                                    isVisible
                                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                  }`}
                                >
                                  {isVisible ? (
                                    <>
                                      <Eye className="w-3 h-3" /> Visible
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="w-3 h-3" /> Hidden
                                    </>
                                  )}
                                </button>
                              </td>
                              <td className="px-5 py-3 text-right whitespace-nowrap">
                                {rec.source === 'ADMIN' ? (
                                  <span
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sand/40 text-muted text-[11px] font-medium"
                                    title="Marks sent by University/Admin cannot be edited"
                                  >
                                    <Lock className="w-3 h-3" /> Locked
                                  </span>
                                ) : isEditing ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={savingId === rec._id}
                                      onClick={() => saveEdit(rec)}
                                      className="p-1.5 rounded bg-forest text-white hover:bg-forest/90"
                                      title="Save"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingId(null)}
                                      className="p-1.5 rounded border border-sand text-muted hover:text-charcoal"
                                      title="Cancel"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => startEdit(rec)}
                                      className="p-1.5 rounded border border-sand text-charcoal hover:bg-ivory"
                                      title="Edit mark"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteMark(rec._id)}
                                      className="p-1.5 rounded border border-sand text-red-600 hover:bg-red-50"
                                      title="Delete mark"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Marks Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-charcoal">Upload Student Marks</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-muted hover:text-charcoal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Class</label>
                  <select
                    value={modalOfferingId}
                    onChange={(e) => setModalOfferingId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white text-charcoal focus:outline-none focus:border-forest"
                    required
                  >
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.subject?.code} — {c.subject?.name} ({c.classGroup?.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">
                    Assessment / Exam Title
                  </label>
                  <input
                    type="text"
                    value={assessmentTitle}
                    onChange={(e) => setAssessmentTitle(e.target.value)}
                    placeholder="e.g., Mid-Term Exam or Quiz 2"
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">
                    Type of Exam
                  </label>
                  <input
                    type="text"
                    list="exam-type-suggestions"
                    value={assessmentType}
                    onChange={(e) => setAssessmentType(e.target.value)}
                    placeholder="e.g., Quiz, Midterm, Sessional, Viva"
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white text-charcoal focus:outline-none focus:border-forest"
                    required
                  />
                  <datalist id="exam-type-suggestions">
                    {ASSESSMENT_TYPES.map((t) => (
                      <option key={t} value={t} />
                    ))}
                    <option value="Sessional" />
                    <option value="Viva" />
                    <option value="Class Test" />
                  </datalist>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">
                      Max Marks
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Date</label>
                    <input
                      type="date"
                      value={assessmentDate}
                      onChange={(e) => setAssessmentDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-ivory border border-sand cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVisibleToStudent}
                  onChange={(e) => setIsVisibleToStudent(e.target.checked)}
                  className="rounded border-sand text-forest focus:ring-forest"
                />
                <span className="text-xs font-medium text-charcoal">
                  Make these marks visible to students immediately (uncheck to keep hidden until you publish)
                </span>
              </label>

              {/* Student list */}
              <div className="border border-sand rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-ivory border-b border-sand text-xs font-semibold text-charcoal">
                  Students ({modalStudents.length})
                </div>
                {loadingStudents ? (
                  <div className="p-6 text-center text-xs text-muted">Loading students...</div>
                ) : modalStudents.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted">No students in this class.</div>
                ) : (
                  <div className="max-h-64 overflow-y-auto divide-y divide-sand/60">
                    {modalStudents.map((s) => (
                      <div
                        key={s._id}
                        className="px-4 py-2.5 grid grid-cols-12 items-center gap-3 text-xs"
                      >
                        <div className="col-span-3 font-semibold text-forest">{s.rollNumber}</div>
                        <div className="col-span-3 text-charcoal truncate">{s.name}</div>
                        <div className="col-span-2">
                          <input
                            type="number"
                            min="0"
                            max={maxMarks || undefined}
                            placeholder={`0-${maxMarks}`}
                            value={studentEntries[s._id]?.marksObtained ?? ''}
                            onChange={(e) =>
                              setStudentEntries((prev) => ({
                                ...prev,
                                [s._id]: {
                                  ...prev[s._id],
                                  marksObtained: e.target.value,
                                },
                              }))
                            }
                            className="w-full px-2 py-1.5 border border-sand rounded text-xs"
                          />
                        </div>
                        <div className="col-span-4">
                          <input
                            type="text"
                            placeholder="Feedback (optional)"
                            value={studentEntries[s._id]?.feedback ?? ''}
                            onChange={(e) =>
                              setStudentEntries((prev) => ({
                                ...prev,
                                [s._id]: {
                                  ...prev[s._id],
                                  feedback: e.target.value,
                                },
                              }))
                            }
                            className="w-full px-2 py-1.5 border border-sand rounded text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-sand text-xs font-semibold text-charcoal hover:bg-ivory"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Marks'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
