import React, { useEffect, useMemo, useState } from 'react';
import { Award, Plus, Search, Eye, EyeOff, Pencil, Trash2, Check, X } from 'lucide-react';
import { adminService } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';

export default function AdminMarks() {
  const [meta, setMeta] = useState({ classGroups: [], subjects: [] });
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filterClass, setFilterClass] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterSource, setFilterSource] = useState('ALL');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ marksObtained: '', maxMarks: '', feedback: '' });

  // Upload University / Admin Exam Marks Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalClassId, setModalClassId] = useState('');
  const [modalSubjectId, setModalSubjectId] = useState('');
  const [modalStudents, setModalStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [assessmentTitle, setAssessmentTitle] = useState('');
  const [assessmentType, setAssessmentType] = useState('Midterm');
  const [maxMarks, setMaxMarks] = useState('50');
  const [examDate, setExamDate] = useState(new Date().toISOString().slice(0, 10));
  const [isVisibleToStudent, setIsVisibleToStudent] = useState(false);
  const [entries, setEntries] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchMarks = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterClass) params.classGroupId = filterClass;
      if (filterSubject) params.subjectId = filterSubject;
      if (filterSource !== 'ALL') params.source = filterSource;
      const res = await adminService.getMarks(params);
      setMarks(res.data.data || []);
    } catch {
      setMarks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    adminService
      .getMeta()
      .then((res) => {
        const d = res.data.data || { classGroups: [], subjects: [] };
        setMeta(d);
        if (d.classGroups.length > 0) setModalClassId(d.classGroups[0]._id);
        if (d.subjects.length > 0) setModalSubjectId(d.subjects[0]._id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchMarks();
  }, [filterClass, filterSubject, filterSource]);

  useEffect(() => {
    if (!modalOpen || !modalClassId) return;
    setLoadingStudents(true);
    adminService
      .getStudents({ classGroupId: modalClassId, status: 'ACTIVE' })
      .then((res) => {
        const list = res.data.data || [];
        setModalStudents(list);
        const init = {};
        for (const s of list) init[s._id] = { marksObtained: '', feedback: '' };
        setEntries(init);
      })
      .catch(() => setModalStudents([]))
      .finally(() => setLoadingStudents(false));
  }, [modalOpen, modalClassId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return marks;
    return marks.filter(
      (m) =>
        m.assessmentTitle?.toLowerCase().includes(q) ||
        m.student?.name?.toLowerCase().includes(q) ||
        m.student?.rollNumber?.toLowerCase().includes(q) ||
        m.subject?.code?.toLowerCase().includes(q) ||
        m.subject?.name?.toLowerCase().includes(q)
    );
  }, [marks, search]);

  const startEdit = (m) => {
    setEditingId(m._id);
    setEditForm({
      marksObtained: String(m.marksObtained),
      maxMarks: String(m.maxMarks),
      feedback: m.feedback || '',
    });
  };

  const saveEdit = async (m) => {
    try {
      const res = await adminService.updateMark(m._id, {
        marksObtained: Number(editForm.marksObtained),
        maxMarks: Number(editForm.maxMarks),
        feedback: editForm.feedback,
      });
      const updated = res.data.data;
      setMarks((prev) =>
        prev.map((item) =>
          item._id === m._id
            ? {
                ...item,
                marksObtained: updated.marksObtained,
                maxMarks: updated.maxMarks,
                feedback: updated.feedback,
              }
            : item
        )
      );
      setEditingId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update mark.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this mark record?')) return;
    try {
      await adminService.deleteMark(id);
      setMarks((prev) => prev.filter((m) => m._id !== id));
    } catch {
      // ignore
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const list = modalStudents
      .map((s) => ({
        studentId: s._id,
        marksObtained: entries[s._id]?.marksObtained ?? '',
        feedback: entries[s._id]?.feedback ?? '',
      }))
      .filter((x) => x.marksObtained !== '');

    if (list.length === 0) {
      setErrorMsg('Please enter marks for at least one student.');
      return;
    }

    setSubmitting(true);
    try {
      await adminService.upsertMarks({
        classGroupId: modalClassId,
        subjectId: modalSubjectId,
        assessmentTitle: assessmentTitle.trim(),
        assessmentType: assessmentType.trim() || 'Midterm',
        maxMarks: Number(maxMarks),
        date: examDate,
        isVisibleToStudent,
        entries: list,
      });
      setModalOpen(false);
      setAssessmentTitle('');
      fetchMarks();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to upload exam marks.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-charcoal">Marks & Exams</h1>
          <p className="text-xs text-muted mt-0.5">
            Track all student marks across classes and send university/online exam marks to teachers
          </p>
        </div>
        <button
          onClick={() => {
            setErrorMsg('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90"
        >
          <Plus className="w-4 h-4" />
          Upload University Exam Marks
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-sand rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          value={filterClass}
          onChange={(e) => setFilterClass(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white"
        >
          <option value="">All Classes</option>
          {meta.classGroups.map((cg) => (
            <option key={cg._id} value={cg._id}>
              {cg.name} (Sem {cg.semester})
            </option>
          ))}
        </select>

        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white"
        >
          <option value="">All Subjects</option>
          {meta.subjects.map((sub) => (
            <option key={sub._id} value={sub._id}>
              {sub.code} — {sub.name}
            </option>
          ))}
        </select>

        <select
          value={filterSource}
          onChange={(e) => setFilterSource(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white"
        >
          <option value="ALL">All Sources</option>
          <option value="ADMIN">University / Admin</option>
          <option value="TEACHER">Teacher</option>
        </select>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, exam, or subject..."
            className="w-full pl-8 pr-3 py-2 text-xs border border-sand rounded-md"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading marks..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No marks found"
          description="No marks match the current filters."
        />
      ) : (
        <div className="bg-white border border-sand rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-ivory text-muted text-[11px] uppercase tracking-wider border-b border-sand">
                <tr>
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Subject</th>
                  <th className="px-5 py-3 font-semibold">Exam / Assessment</th>
                  <th className="px-5 py-3 font-semibold">Marks</th>
                  <th className="px-5 py-3 font-semibold">Source</th>
                  <th className="px-5 py-3 font-semibold">Visibility</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {filtered.map((m) => {
                  const isEditing = editingId === m._id;
                  const isVisible = m.isVisibleToStudent !== false;
                  return (
                    <tr key={m._id} className="hover:bg-ivory/40">
                      <td className="px-5 py-3">
                        <div className="text-xs font-semibold text-charcoal">{m.student?.name}</div>
                        <div className="text-[11px] text-forest font-medium">
                          {m.student?.rollNumber}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-charcoal">
                        <span className="font-semibold text-forest">{m.subject?.code}</span> —{' '}
                        {m.subject?.name}
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-xs font-semibold text-charcoal">{m.assessmentTitle}</div>
                        <div className="text-[11px] text-muted">{m.assessmentType}</div>
                      </td>
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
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
                            <span>/</span>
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
                            {m.marksObtained} / {m.maxMarks}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            m.source === 'ADMIN'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-ivory border border-sand text-charcoal'
                          }`}
                        >
                          {m.source === 'ADMIN' ? 'University' : 'Teacher'}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            isVisible
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          {isVisible ? 'Visible' : 'Hidden'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(m)}
                              className="p-1.5 rounded bg-forest text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1.5 rounded border border-sand text-muted"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(m)}
                              className="p-1.5 rounded border border-sand text-charcoal hover:bg-ivory"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(m._id)}
                              className="p-1.5 rounded border border-sand text-red-600 hover:bg-red-50"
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
        </div>
      )}

      {/* Upload University Exam Marks Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-charcoal">
                Upload University / Admin Exam Marks
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpload} className="flex-1 overflow-y-auto p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Class</label>
                  <select
                    value={modalClassId}
                    onChange={(e) => setModalClassId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                    required
                  >
                    {meta.classGroups.map((cg) => (
                      <option key={cg._id} value={cg._id}>
                        {cg.name} (Sem {cg.semester})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Subject</label>
                  <select
                    value={modalSubjectId}
                    onChange={(e) => setModalSubjectId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                    required
                  >
                    {meta.subjects.map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.code} — {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Exam Title</label>
                  <input
                    type="text"
                    required
                    value={assessmentTitle}
                    onChange={(e) => setAssessmentTitle(e.target.value)}
                    placeholder="e.g., End-Term Exam"
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">
                    Type of Exam
                  </label>
                  <input
                    type="text"
                    required
                    value={assessmentType}
                    onChange={(e) => setAssessmentType(e.target.value)}
                    placeholder="e.g., Midterm, Final, Online Exam"
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Max Marks</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Date</label>
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-ivory border border-sand cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVisibleToStudent}
                  onChange={(e) => setIsVisibleToStudent(e.target.checked)}
                />
                <span className="text-xs font-medium text-charcoal">
                  Make visible to students immediately (leave unchecked to send to teacher first)
                </span>
              </label>

              <div className="border border-sand rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-ivory border-b border-sand text-xs font-semibold text-charcoal">
                  Students ({modalStudents.length})
                </div>
                {loadingStudents ? (
                  <div className="p-6 text-center text-xs text-muted">Loading students...</div>
                ) : modalStudents.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted">No students in this class.</div>
                ) : (
                  <div className="max-h-60 overflow-y-auto divide-y divide-sand/60">
                    {modalStudents.map((s) => (
                      <div key={s._id} className="px-4 py-2.5 grid grid-cols-12 items-center gap-3 text-xs">
                        <div className="col-span-3 font-semibold text-forest">{s.rollNumber}</div>
                        <div className="col-span-4 text-charcoal truncate">{s.name}</div>
                        <div className="col-span-2">
                          <input
                            type="number"
                            min="0"
                            max={maxMarks || undefined}
                            placeholder={`0-${maxMarks}`}
                            value={entries[s._id]?.marksObtained ?? ''}
                            onChange={(e) =>
                              setEntries((prev) => ({
                                ...prev,
                                [s._id]: { ...prev[s._id], marksObtained: e.target.value },
                              }))
                            }
                            className="w-full px-2 py-1.5 border border-sand rounded text-xs"
                          />
                        </div>
                        <div className="col-span-3">
                          <input
                            type="text"
                            placeholder="Remarks"
                            value={entries[s._id]?.feedback ?? ''}
                            onChange={(e) =>
                              setEntries((prev) => ({
                                ...prev,
                                [s._id]: { ...prev[s._id], feedback: e.target.value },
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
                  className="px-4 py-2 rounded-lg border border-sand text-xs font-semibold text-charcoal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90"
                >
                  {submitting ? 'Uploading...' : 'Send Marks'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
