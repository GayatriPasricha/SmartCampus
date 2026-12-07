import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { attendanceService } from '../services/api';
import LoadingState from '../components/LoadingState';
import StatusBadge from '../components/StatusBadge';

export default function SubjectAttendance() {
  const { subjectId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    attendanceService
      .getSubjectHistory(subjectId)
      .then((res) => setData(res.data.data))
      .catch(() => setError('Could not load subject attendance history.'))
      .finally(() => setLoading(false));
  }, [subjectId]);

  if (loading) return <LoadingState message="Loading subject history..." />;
  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link to="/attendance" className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest">
          <ArrowLeft className="w-4 h-4" /> Back to Attendance
        </Link>
        <div className="p-4 rounded-lg bg-terracotta-soft border border-terracotta/40 text-[#7A3F25] text-sm">
          {error || 'Subject not found.'}
        </div>
      </div>
    );
  }

  const isBelow = data.status === 'BELOW_THRESHOLD';

  return (
    <div className="space-y-6">
      <Link
        to="/attendance"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Attendance
      </Link>

      <div className="bg-white border border-sand rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-forest bg-sage-soft px-2.5 py-0.5 rounded">
              {data.subject?.code}
            </span>
            <h1 className="font-display text-xl font-bold text-charcoal mt-2">
              {data.subject?.name}
            </h1>
            <p className="text-xs text-muted mt-0.5">
              Faculty: {data.subject?.teacher?.name || 'Faculty'} &bull; Credits:{' '}
              {data.subject?.credits}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className={`font-display text-3xl font-bold ${isBelow ? 'text-terracotta' : 'text-forest'}`}>
              {data.currentPercentage}%
            </div>
            <div className="text-xs text-muted mt-0.5">
              {data.attended} attended / {data.conducted} conducted
            </div>
          </div>
        </div>

        <div
          className={`mt-5 p-3.5 rounded-md border flex items-start gap-2.5 text-xs ${
            isBelow
              ? 'bg-terracotta-soft border-terracotta/40 text-[#7A3F25]'
              : 'bg-sage-soft border-sage/50 text-forest'
          }`}
        >
          {isBelow ? (
            <AlertTriangle className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
          )}
          <span>{data.guidance}</span>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white border border-sand rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-sand">
          <h2 className="font-display text-sm font-semibold text-charcoal">
            Session History ({data.history?.length || 0})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory text-muted text-xs uppercase tracking-wider border-b border-sand">
              <tr>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 font-semibold">Session</th>
                <th className="px-6 py-3 font-semibold">Marked By</th>
                <th className="px-6 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {data.history?.map((rec) => (
                <tr key={rec._id} className="hover:bg-ivory/50">
                  <td className="px-6 py-3.5 font-medium text-charcoal">
                    {new Date(rec.date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-6 py-3.5 text-muted">{rec.sessionLabel}</td>
                  <td className="px-6 py-3.5 text-muted">{rec.markedBy?.name || 'Faculty'}</td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={rec.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
