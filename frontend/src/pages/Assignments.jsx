import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowRight, FileText } from 'lucide-react';
import { assignmentService, attendanceService } from '../services/api';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    attendanceService
      .getSubjects()
      .then((res) => setSubjects(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    assignmentService
      .getAll({
        subject: subjectFilter || undefined,
        status: statusFilter || undefined,
      })
      .then((res) => {
        if (active) setAssignments(res.data.data || []);
      })
      .catch(() => {
        if (active) setAssignments([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [subjectFilter, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header with inline Subject & Status filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="font-display text-xl font-bold text-charcoal">Assignments</h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Submitted">Submitted</option>
            <option value="Late">Late</option>
            <option value="Reviewed">Reviewed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading assignments..." />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No assignments found"
          description="Try clearing your search or subject filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((item) => (
            <Link
              key={item._id}
              to={`/assignments/${item._id}`}
              className="bg-white border border-sand rounded-lg p-5 hover:border-forest/50 transition-colors flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage-soft px-2 py-0.5 rounded">
                    {item.subject?.code} &bull; {item.subject?.name}
                  </span>
                  <StatusBadge status={item.computedStatus} />
                </div>

                <h3 className="font-display text-sm font-semibold text-charcoal mt-3">
                  {item.title}
                </h3>
                <p className="text-xs text-muted mt-1.5 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-sand/70 flex items-center justify-between text-xs text-muted">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(item.deadline).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span>&bull; {item.teacher?.name}</span>
                </div>

                <span className="text-forest font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  {item.submission?.marks !== null && item.submission?.marks !== undefined
                    ? `${item.submission.marks}/${item.maxMarks}`
                    : 'Open'}{' '}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
