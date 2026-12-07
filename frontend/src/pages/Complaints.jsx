import React, { useEffect, useState } from 'react';
import { Plus, MessageSquareWarning, X, CheckCircle2, Clock } from 'lucide-react';
import { complaintService } from '../services/api';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const CATEGORIES = ['Academic', 'Infrastructure', 'Technical', 'Classroom', 'Other'];

export default function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);

  const [showNewModal, setShowNewModal] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Academic');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [selectedComplaint, setSelectedComplaint] = useState(null);

  const fetchComplaints = () => {
    setLoading(true);
    complaintService
      .getMy()
      .then((res) => {
        setComplaints(res.data.data || []);
        setSummary(res.data.summary || { total: 0, pending: 0, inProgress: 0, resolved: 0 });
      })
      .catch(() => { })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim() || !description.trim()) {
      setFormError('Please enter both a title and detailed description.');
      return;
    }

    setSubmitting(true);
    try {
      await complaintService.create({ title, category, description });
      setShowNewModal(false);
      setTitle('');
      setCategory('Academic');
      setDescription('');
      setSuccessMsg('Complaint submitted successfully.');
      fetchComplaints();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-charcoal">Complaints & Queries</h1>

        </div>
        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-forest hover:bg-forest-hover text-white text-xs font-medium rounded-md transition-colors"
        >
          <Plus className="w-4 h-4" /> New Complaint
        </button>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-md bg-sage-soft border border-sage/60 text-forest text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {successMsg}
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-sand rounded-lg p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total</div>
          <div className="font-display text-xl font-bold text-charcoal mt-1">{summary.total}</div>
        </div>
        <div className="bg-white border border-sand rounded-lg p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-terracotta">
            Pending
          </div>
          <div className="font-display text-xl font-bold text-terracotta mt-1">
            {summary.pending}
          </div>
        </div>
        <div className="bg-white border border-sand rounded-lg p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            In Progress
          </div>
          <div className="font-display text-xl font-bold text-charcoal mt-1">
            {summary.inProgress}
          </div>
        </div>
        <div className="bg-white border border-sand rounded-lg p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-forest">
            Resolved
          </div>
          <div className="font-display text-xl font-bold text-forest mt-1">{summary.resolved}</div>
        </div>
      </div>

      {/* Complaints List */}
      {loading ? (
        <LoadingState message="Loading your complaints..." />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="No complaints submitted"
          description="You haven't raised any complaints or queries yet."
        />
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => setSelectedComplaint(c)}
              className="w-full text-left bg-white border border-sand hover:border-forest/50 rounded-lg p-5 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider bg-ivory border border-sand text-muted px-2 py-0.5 rounded">
                    {c.category}
                  </span>
                  <h3 className="font-display text-sm font-semibold text-charcoal">{c.title}</h3>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <p className="text-xs text-muted mt-2 line-clamp-2">{c.description}</p>

              {c.adminResponse && (
                <div className="mt-3 p-2.5 rounded-md bg-ivory border border-sand text-xs text-charcoal">
                  <strong>Admin Response:</strong> {c.adminResponse}
                </div>
              )}

              <div className="mt-3 text-[11px] text-muted flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Submitted{' '}
                {new Date(c.createdAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* New Complaint Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-charcoal/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-lg max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-charcoal">
                Submit a Complaint / Query
              </h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="text-muted hover:text-charcoal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-md bg-terracotta-soft border border-terracotta/40 text-xs text-[#7A3F25]">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Brief summary of the issue"
                  className="w-full px-3.5 py-2 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-sand rounded-md bg-white focus:outline-none focus:border-forest"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1.5">
                  Detailed Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide location, subject, or relevant details..."
                  className="w-full px-3.5 py-2 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 text-xs font-medium text-charcoal bg-ivory border border-sand hover:bg-sand-light rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-60 rounded-md"
                >
                  {submitting ? 'Submitting...' : 'Submit Complaint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail & Status History Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-charcoal/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider bg-ivory border border-sand text-muted px-2 py-0.5 rounded">
                  {selectedComplaint.category}
                </span>
                <h2 className="font-display text-base font-bold text-charcoal mt-1.5">
                  {selectedComplaint.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="text-muted hover:text-charcoal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">Current Status:</span>
              <StatusBadge status={selectedComplaint.status} />
            </div>

            <p className="text-sm text-charcoal leading-relaxed bg-ivory p-3.5 rounded-md border border-sand">
              {selectedComplaint.description}
            </p>

            {selectedComplaint.adminResponse && (
              <div className="p-3.5 rounded-md bg-sage-soft border border-sage/50 text-xs text-forest">
                <div className="font-semibold mb-1">Administrative Response</div>
                <p>{selectedComplaint.adminResponse}</p>
              </div>
            )}

            {selectedComplaint.statusHistory?.length > 0 && (
              <div className="pt-2 border-t border-sand">
                <div className="text-xs font-semibold text-charcoal mb-2.5">Status History</div>
                <div className="space-y-2.5">
                  {selectedComplaint.statusHistory.map((h, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs">
                      <span className="w-2 h-2 rounded-full bg-forest mt-1.5 shrink-0" />
                      <div>
                        <div className="font-semibold text-charcoal">
                          {h.status}{' '}
                          <span className="font-normal text-muted">
                            &bull; {new Date(h.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                        {h.note && <div className="text-muted">{h.note}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
