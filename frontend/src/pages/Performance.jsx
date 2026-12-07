import React, { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { performanceService } from '../services/api';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function Performance() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    performanceService
      .getOverview()
      .then((ovRes) => setOverview(ovRes.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading academic performance..." />;

  const hasData = overview?.assessments?.length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">Academic Performance</h1>
        <p className="text-xs text-muted mt-0.5">
          Exam marks, subject assessments, and teacher feedback
        </p>
      </div>

      {!hasData ? (
        <EmptyState
          icon={BarChart3}
          title="No graded assessments yet"
          description="Your marks and teacher feedback will appear here once assessments are graded."
        />
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-sand rounded-lg p-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Overall Score
              </div>
              <div className="font-display text-2xl font-bold text-forest mt-2">
                {overview.overallPercentage}%
              </div>
            </div>

            <div className="bg-white border border-sand rounded-lg p-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Graded Assessments
              </div>
              <div className="font-display text-2xl font-bold text-charcoal mt-2">
                {overview.totalAssessments}
              </div>
            </div>
          </div>

          {/* Assessments Table */}
          <div className="bg-white border border-sand rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-sand">
              <h2 className="font-display text-sm font-semibold text-charcoal">
                Assessment Breakdown
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory text-muted text-xs uppercase tracking-wider border-b border-sand">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Subject Code</th>
                    <th className="px-6 py-3 font-semibold">Subject Name</th>
                    <th className="px-6 py-3 font-semibold">Assessment</th>
                    <th className="px-6 py-3 font-semibold">Marks</th>
                    <th className="px-6 py-3 font-semibold">Feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {overview.assessments.map((a) => (
                    <tr key={a._id} className="hover:bg-ivory/50">
                      <td className="px-6 py-3.5 font-semibold text-forest whitespace-nowrap">
                        {a.subject?.code}
                      </td>
                      <td className="px-6 py-3.5 text-charcoal">
                        {a.subject?.name}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-charcoal">
                        {a.assessmentTitle}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-charcoal whitespace-nowrap">
                        {a.marksObtained} / {a.maxMarks}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-muted">{a.feedback || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
