import React, { useEffect, useState } from 'react';
import {
  Plus,
  ClipboardList,
  Clock,
  Pencil,
  Trash2,
  X,
  Download,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { teacherService, downloadAuthenticatedFile } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';

export default function TeacherAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('');

  // Create / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [offeringId, setOfferingId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [maxMarks, setMaxMarks] = useState(20);
  const [attachment, setAttachment] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Submissions & Grading Overlay Modal State
  const [selectedAsg, setSelectedAsg] = useState(null);
  const [roster, setRoster] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [subFilter, setSubFilter] = useState('ALL');
  const [gradingRow, setGradingRow] = useState(null);
  const [gradeMarks, setGradeMarks] = useState('');
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [gradingSaving, setGradingSaving] = useState(false);
  const [gradeError, setGradeError] = useState('');

  const fetchAll = () => {
    setLoading(true);
    Promise.all([teacherService.getAssignments(), teacherService.getClasses()])
      .then(([asgRes, clsRes]) => {
        setAssignments(asgRes.data.data || []);
        const clsList = clsRes.data.data || [];
        setClasses(clsList);
        if (clsList.length > 0 && !offeringId) {
          setOfferingId(clsList[0]._id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openSubmissionsModal = (asg) => {
    setSelectedAsg(asg);
    setSubFilter('ALL');
    setGradingRow(null);
    setGradeError('');
    setRosterLoading(true);
    teacherService
      .getAssignmentSubmissions(asg._id)
      .then((res) => {
        setRoster(res.data.data?.roster || []);
      })
      .catch(() => setRoster([]))
      .finally(() => setRosterLoading(false));
  };

  const handleOpenGradeForm = (row) => {
    setGradingRow(row);
    const sub = row.submission;
    setGradeMarks(sub?.marks !== null && sub?.marks !== undefined ? String(sub.marks) : '');
    setGradeFeedback(sub?.feedback || '');
    setGradeError('');
  };

  const handleSaveGrade = async (e) => {
    e.preventDefault();
    setGradeError('');
    const maxM = selectedAsg?.maxMarks || 100;
    const num = Number(gradeMarks);
    if (gradeMarks === '' || Number.isNaN(num) || num < 0 || num > maxM) {
      setGradeError(`Marks must be between 0 and ${maxM}.`);
      return;
    }

    setGradingSaving(true);
    try {
      await teacherService.gradeSubmission(gradingRow.submission._id, {
        marks: num,
        feedback: gradeFeedback,
      });
      setGradingRow(null);
      setFeedbackMsg('Submission graded and student notified.');
      setTimeout(() => setFeedbackMsg(''), 4000);
      // Refresh both modal roster & background assignment counts
      openSubmissionsModal(selectedAsg);
      fetchAll();
    } catch (err) {
      setGradeError(err.response?.data?.message || 'Unable to save grade.');
    } finally {
      setGradingSaving(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    if (classes.length > 0) setOfferingId(classes[0]._id);
    setTitle('');
    setDescription('');
    setDeadline('');
    setMaxMarks(20);
    setAttachment(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (e, asg) => {
    e.stopPropagation();
    setEditingId(asg._id);
    setTitle(asg.title);
    setDescription(asg.description);
    const localDt = new Date(asg.deadline);
    const isoLocal = new Date(localDt.getTime() - localDt.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setDeadline(isoLocal);
    setMaxMarks(asg.maxMarks || 20);
    setAttachment(null);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim() || !description.trim() || !deadline) {
      setFormError('Title, description, and deadline are required.');
      return;
    }

    const formData = new FormData();
    if (!editingId) formData.append('offeringId', offeringId);
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('deadline', deadline);
    formData.append('maxMarks', String(maxMarks));
    if (attachment) formData.append('attachment', attachment);

    setSaving(true);
    try {
      if (editingId) {
        await teacherService.updateAssignment(editingId, formData);
        setFeedbackMsg('Assignment updated successfully.');
      } else {
        await teacherService.createAssignment(formData);
        setFeedbackMsg('Assignment published and students notified.');
      }
      setModalOpen(false);
      fetchAll();
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to save assignment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this assignment and its submissions?')) return;
    try {
      await teacherService.deleteAssignment(id);
      setFeedbackMsg('Assignment deleted.');
      fetchAll();
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to delete assignment.');
    }
  };

  const filtered = assignments.filter((a) => {
    if (statusFilter === 'ACTIVE' && !a.isActive) return false;
    if (statusFilter === 'CLOSED' && a.isActive) return false;
    if (subjectFilter && a.subject?._id !== subjectFilter) return false;
    return true;
  });

  const submittedCount = roster.filter((r) => r.submitted).length;
  const notSubmittedCount = roster.length - submittedCount;
  const reviewedCount = roster.filter((r) => r.status === 'Reviewed').length;

  const filteredRoster = roster.filter((r) => {
    if (subFilter === 'SUBMITTED') return r.submitted;
    if (subFilter === 'NOT_SUBMITTED') return !r.submitted;
    if (subFilter === 'REVIEWED') return r.status === 'Reviewed';
    return true;
  });

  if (loading) return <LoadingState message="Loading assignments..." />;

  return (
    <div className="space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-charcoal">Assignments</h1>
          <p className="text-xs text-muted mt-0.5">
            Click any assignment to view submissions, see who hasn&apos;t submitted, and grade work
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c._id} value={c.subject?._id}>
                {c.subject?.code} — {c.subject?.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active (Ongoing)</option>
            <option value="CLOSED">Closed (Past Deadline)</option>
          </select>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-forest hover:bg-forest-hover text-white text-xs font-semibold rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" /> Create Assignment
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3.5 rounded-md bg-[#E9F2EA] border border-[#C6DFCA] text-xs text-[#2D5A36] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {feedbackMsg}
        </div>
      )}

      {/* Assignments Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments found"
          description="Click Create Assignment to publish coursework for your students."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((asg) => (
            <div
              key={asg._id}
              onClick={() => openSubmissionsModal(asg)}
              className="bg-white border border-sand hover:border-forest/50 rounded-lg p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-colors group"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage-soft px-2 py-0.5 rounded">
                    {asg.subject?.code} &bull; {asg.subject?.name}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
                      asg.isActive
                        ? 'bg-[#E9F2EA] text-[#2D5A36] border-[#C6DFCA]'
                        : 'bg-ivory text-muted border-sand'
                    }`}
                  >
                    {asg.isActive ? 'Active' : 'Closed'}
                  </span>
                </div>

                <h2 className="font-display text-sm font-bold text-charcoal mt-3">{asg.title}</h2>
                <p className="text-xs text-muted mt-1.5 line-clamp-2 leading-relaxed">
                  {asg.description}
                </p>

                {asg.attachmentUrl && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadAuthenticatedFile(
                        `/files/assignments/${asg._id}`,
                        asg.attachmentName || 'attachment'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-forest hover:underline mt-2.5"
                  >
                    <Download className="w-3.5 h-3.5" /> {asg.attachmentName}
                  </button>
                )}
              </div>

              <div className="pt-3 border-t border-sand/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-muted space-y-0.5">
                  <div className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Due{' '}
                    {new Date(asg.deadline).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}{' '}
                    &bull; {asg.maxMarks} Marks
                  </div>
                  <div className="text-[11px]">
                    <strong className="text-charcoal">{asg.submissionCount}</strong> submitted
                    {asg.pendingReviewCount > 0 && (
                      <span className="text-[#9E2A2B] font-medium">
                        {' '}
                        &bull; {asg.pendingReviewCount} to review
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => openEditModal(e, asg)}
                    className="p-1.5 rounded-md border border-sand bg-ivory hover:bg-sand-light text-charcoal transition-colors"
                    title="Edit assignment"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, asg._id)}
                    className="p-1.5 rounded-md border border-terracotta/40 bg-terracotta-soft hover:bg-terracotta/20 text-[#9E2A2B] transition-colors"
                    title="Delete assignment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-forest font-semibold inline-flex items-center gap-1 pl-1 group-hover:translate-x-0.5 transition-transform">
                    Check <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assignment Submissions & Grading Overlay Modal */}
      {selectedAsg && (
        <div
          className="fixed inset-0 z-50 bg-charcoal/45 flex items-center justify-center p-4"
          onClick={() => setSelectedAsg(null)}
        >
          <div
            className="bg-white border border-sand rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-sand bg-ivory/60 flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage-soft px-2 py-0.5 rounded">
                  {selectedAsg.subject?.code} &bull; {selectedAsg.subject?.name}
                </span>
                <h2 className="font-display text-lg font-bold text-charcoal mt-1.5">
                  {selectedAsg.title}
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Max Marks: <strong className="text-charcoal">{selectedAsg.maxMarks}</strong> &bull;
                  Submitted: <strong className="text-[#2D5A36]">{submittedCount}</strong> &bull;
                  Not Submitted: <strong className="text-[#9E2A2B]">{notSubmittedCount}</strong> &bull;
                  Reviewed: <strong className="text-charcoal">{reviewedCount}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAsg(null)}
                className="p-1 rounded-md text-muted hover:text-charcoal hover:bg-sand-light transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="px-6 py-3 border-b border-sand bg-white flex flex-wrap items-center gap-2">
              {[
                { key: 'ALL', label: `All Students (${roster.length})` },
                { key: 'SUBMITTED', label: `Submitted (${submittedCount})` },
                { key: 'NOT_SUBMITTED', label: `Not Submitted (${notSubmittedCount})` },
                { key: 'REVIEWED', label: `Reviewed (${reviewedCount})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setSubFilter(tab.key);
                    setGradingRow(null);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
                    subFilter === tab.key
                      ? 'bg-forest text-white border-forest'
                      : 'bg-ivory text-charcoal border-sand hover:bg-sand-light'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Inline Grading Panel (when a student's submission is being graded) */}
            {gradingRow && (
              <div className="px-6 py-4 bg-ivory/70 border-b border-sand space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-charcoal">
                    Grading:{' '}
                    <span className="text-forest">
                      {gradingRow.student.rollNumber} — {gradingRow.student.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGradingRow(null)}
                    className="text-xs text-muted hover:text-charcoal"
                  >
                    Cancel
                  </button>
                </div>

                {gradingRow.submission?.notes && (
                  <p className="text-xs text-muted bg-white p-2.5 rounded border border-sand">
                    <strong>Student Notes:</strong> {gradingRow.submission.notes}
                  </p>
                )}

                {gradeError && (
                  <div className="p-2.5 rounded bg-terracotta-soft border border-terracotta/40 text-xs text-[#9E2A2B]">
                    {gradeError}
                  </div>
                )}

                <form
                  onSubmit={handleSaveGrade}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                >
                  <div>
                    <label className="block text-[11px] font-semibold text-charcoal mb-1">
                      Marks (/{selectedAsg.maxMarks})
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={selectedAsg.maxMarks}
                      value={gradeMarks}
                      onChange={(e) => setGradeMarks(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-sand rounded-md focus:outline-none focus:border-forest"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-charcoal mb-1">
                      Feedback
                    </label>
                    <input
                      type="text"
                      value={gradeFeedback}
                      onChange={(e) => setGradeFeedback(e.target.value)}
                      placeholder="Optional teacher feedback..."
                      className="w-full px-3 py-1.5 text-xs bg-white border border-sand rounded-md focus:outline-none focus:border-forest"
                    />
                  </div>
                  <div>
                    <button
                      type="submit"
                      disabled={gradingSaving}
                      className="w-full px-3 py-1.5 bg-forest hover:bg-forest-hover disabled:opacity-60 text-white text-xs font-semibold rounded-md"
                    >
                      {gradingSaving ? 'Saving...' : 'Save Grade'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Student Roster & Submission Status Table */}
            <div className="overflow-y-auto flex-1">
              {rosterLoading ? (
                <LoadingState message="Loading student submissions..." />
              ) : filteredRoster.length === 0 ? (
                <div className="p-10 text-center text-xs text-muted">
                  No students match this filter.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-ivory text-muted text-xs uppercase tracking-wider border-b border-sand sticky top-0">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Roll No</th>
                      <th className="px-5 py-3 font-semibold">Student Name</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">File</th>
                      <th className="px-5 py-3 font-semibold">Marks</th>
                      <th className="px-5 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/60">
                    {filteredRoster.map((row) => {
                      const sub = row.submission;
                      const isGraded =
                        sub && sub.marks !== null && sub.marks !== undefined;
                      return (
                        <tr key={row.student._id} className="hover:bg-ivory/40">
                          <td className="px-5 py-3 font-semibold text-forest whitespace-nowrap">
                            {row.student.rollNumber}
                          </td>
                          <td className="px-5 py-3 font-medium text-charcoal">
                            {row.student.name}
                          </td>
                          <td className="px-5 py-3">
                            {row.submitted ? (
                              <StatusBadge status={row.status} />
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold border bg-[#FBEAE8] text-[#9E2A2B] border-[#F3C5C0]">
                                Not Submitted
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            {sub ? (
                              <button
                                type="button"
                                onClick={() =>
                                  downloadAuthenticatedFile(
                                    `/files/submissions/${sub._id}`,
                                    sub.fileName || 'submission'
                                  )
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline"
                              >
                                <Download className="w-3.5 h-3.5 shrink-0" />
                                <span className="max-w-[140px] truncate">
                                  {sub.fileName}
                                </span>
                              </button>
                            ) : (
                              <span className="text-xs text-muted">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3 font-semibold text-charcoal whitespace-nowrap">
                            {isGraded ? `${sub.marks} / ${selectedAsg.maxMarks}` : '—'}
                          </td>
                          <td className="px-5 py-3 text-right">
                            {sub ? (
                              <button
                                type="button"
                                onClick={() => handleOpenGradeForm(row)}
                                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                                  isGraded
                                    ? 'bg-ivory border border-sand text-charcoal hover:bg-sand-light'
                                    : 'bg-forest hover:bg-forest-hover text-white'
                                }`}
                              >
                                {isGraded ? 'Edit Grade' : 'Check & Grade'}
                              </button>
                            ) : (
                              <span className="text-[11px] text-muted">Awaiting</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Assignment Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-charcoal/45 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-sand rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-charcoal">
                {editingId ? 'Edit Assignment' : 'Create New Assignment'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-muted hover:text-charcoal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-md bg-terracotta-soft border border-terracotta/40 text-xs text-[#9E2A2B] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              {!editingId && (
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1.5">
                    Class & Subject
                  </label>
                  <select
                    value={offeringId}
                    onChange={(e) => setOfferingId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-ivory border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
                    required
                  >
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.subject?.code} — {c.subject?.name} (Class {c.classGroup?.name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">
                  Assignment Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Multithreading & Concurrency Lab"
                  className="w-full px-3.5 py-2 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">
                  Description / Instructions
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the assignment requirements..."
                  className="w-full px-3.5 py-2 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1.5">
                    Submission Deadline
                  </label>
                  <input
                    type="datetime-local"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md focus:outline-none focus:border-forest"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1.5">
                    Max Marks
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md focus:outline-none focus:border-forest"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">
                  Optional Resource Attachment (PDF / PPT / DOC)
                </label>
                <label className="flex items-center justify-center gap-2 border border-dashed border-sand hover:border-forest rounded-md p-3 cursor-pointer bg-ivory/60 text-xs text-charcoal">
                  <UploadCloud className="w-4 h-4 text-forest" />
                  <span>{attachment ? attachment.name : 'Choose file to attach (optional)'}</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-charcoal bg-ivory border border-sand hover:bg-sand-light rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-forest hover:bg-forest-hover disabled:opacity-60 rounded-md"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
