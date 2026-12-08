import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, UploadCloud, CheckCircle2, Clock, FileCheck } from 'lucide-react';
import { assignmentService, downloadAuthenticatedFile } from '../services/api';
import LoadingState from '../components/LoadingState';
import StatusBadge from '../components/StatusBadge';

export default function AssignmentDetail() {
  const { id } = useParams();
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState('');
  const [submitErr, setSubmitErr] = useState('');

  const fetchDetail = () => {
    setLoading(true);
    assignmentService
      .getById(id)
      .then((res) => setAssignment(res.data.data))
      .catch(() => setError('Assignment not found.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitErr('');
    setSubmitMsg('');

    if (!file) {
      setSubmitErr('Please choose a file to upload.');
      return;
    }

    const maxBytes = (assignment.maxFileSizeMb || 5) * 1024 * 1024;
    if (file.size > maxBytes) {
      setSubmitErr(`File exceeds maximum allowed size of ${assignment.maxFileSizeMb || 5} MB.`);
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    if (notes.trim()) formData.append('notes', notes.trim());

    setSubmitting(true);
    try {
      const res = await assignmentService.submit(id, formData);
      setSubmitMsg(res.data.message);
      setFile(null);
      setNotes('');
      fetchDetail();
    } catch (err) {
      setSubmitErr(err.response?.data?.message || 'Submission failed. Please check file type.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading assignment details..." />;
  if (error || !assignment) {
    return (
      <div className="space-y-4">
        <Link to="/assignments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest">
          <ArrowLeft className="w-4 h-4" /> Back to Assignments
        </Link>
        <div className="p-4 rounded-lg bg-terracotta-soft border border-terracotta/40 text-[#7A3F25] text-sm">
          {error}
        </div>
      </div>
    );
  }

  const sub = assignment.submission;

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        to="/assignments"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Assignments
      </Link>

      {/* Assignment Card */}
      <div className="bg-white border border-sand rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest bg-sage-soft px-2.5 py-0.5 rounded">
            {assignment.subject?.code} — {assignment.subject?.name}
          </span>
          <StatusBadge status={assignment.computedStatus} />
        </div>

        <h1 className="font-display text-xl font-bold text-charcoal">{assignment.title}</h1>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
          <span>
            Teacher: <strong className="text-charcoal">{assignment.teacher?.name}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Deadline:{' '}
            <strong className="text-charcoal">
              {new Date(assignment.deadline).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </strong>
          </span>
          <span>
            Max Marks: <strong className="text-charcoal">{assignment.maxMarks}</strong>
          </span>
        </div>

        <p className="text-sm text-charcoal leading-relaxed pt-3 border-t border-sand/70">
          {assignment.description}
        </p>

        {assignment.attachmentUrl && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() =>
                downloadAuthenticatedFile(
                  `/files/assignments/${assignment._id}`,
                  assignment.attachmentName || 'resource'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-ivory hover:bg-sand-light border border-sand text-xs font-semibold text-charcoal transition-colors"
            >
              <Download className="w-4 h-4 text-forest" />
              Download Resource: {assignment.attachmentName}
            </button>
          </div>
        )}
      </div>

      {/* Submission / Upload Section */}
      {sub ? (
        <div className="bg-white border border-sand rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-forest" />
              <h2 className="font-display text-base font-semibold text-charcoal">
                Your Submission
              </h2>
            </div>
            <StatusBadge status={assignment.computedStatus} />
          </div>

          <div className="p-4 rounded-md bg-ivory border border-sand space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted">Submitted File</span>
              <button
                type="button"
                onClick={() =>
                  downloadAuthenticatedFile(
                    `/files/submissions/${sub._id}`,
                    sub.fileName || 'submission'
                  )
                }
                className="font-semibold text-forest hover:underline inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> {sub.fileName}
              </button>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Submitted At</span>
              <span className="font-medium text-charcoal">
                {new Date(sub.submittedAt).toLocaleString()}
              </span>
            </div>
            {sub.notes && (
              <div className="pt-2 border-t border-sand">
                <span className="text-muted block mb-1">Notes</span>
                <p className="text-charcoal">{sub.notes}</p>
              </div>
            )}
          </div>

          {sub.marks !== null && sub.marks !== undefined && (
            <div className="p-4 rounded-md bg-sage-soft border border-sage/60 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-forest">Marks Awarded</span>
                <span className="font-display text-lg font-bold text-forest">
                  {sub.marks} / {assignment.maxMarks}
                </span>
              </div>
              {sub.feedback && (
                <p className="text-xs text-charcoal">
                  <strong>Teacher Feedback:</strong> {sub.feedback}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-sand rounded-lg p-6">
          <h2 className="font-display text-base font-semibold text-charcoal mb-1">
            Upload Your Submission
          </h2>
          <p className="text-xs text-muted mb-4">
            Allowed formats: {assignment.allowedFileTypes?.join(', ').toUpperCase()} &bull; Max size:{' '}
            {assignment.maxFileSizeMb || 5} MB
          </p>

          {submitErr && (
            <div className="mb-4 p-3 rounded-md bg-terracotta-soft border border-terracotta/40 text-xs text-[#7A3F25]">
              {submitErr}
            </div>
          )}
          {submitMsg && (
            <div className="mb-4 p-3 rounded-md bg-sage-soft border border-sage/60 text-xs text-forest flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {submitMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="flex flex-col items-center justify-center border border-dashed border-sand hover:border-forest rounded-lg p-6 cursor-pointer bg-ivory/60 transition-colors">
              <UploadCloud className="w-6 h-6 text-forest mb-2" />
              <span className="text-xs font-semibold text-charcoal">
                {file ? file.name : 'Click to select your assignment file'}
              </span>
              {file && (
                <span className="text-[11px] text-muted mt-1">
                  {(file.size / 1024).toFixed(1)} KB
                </span>
              )}
              <input
                type="file"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>

            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1.5">
                Optional Notes for Teacher
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any comments about your submission..."
                className="w-full px-3.5 py-2 text-sm bg-white border border-sand rounded-md focus:outline-none focus:border-forest"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-forest hover:bg-forest-hover disabled:opacity-60 text-white text-xs font-medium rounded-md transition-colors"
            >
              {submitting ? 'Uploading...' : 'Submit Assignment'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
