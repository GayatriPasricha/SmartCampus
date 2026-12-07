import React from 'react';

const VARIANTS = {
  // Attendance
  Present: 'bg-[#E9F2EA] text-[#2D5A36] border-[#C6DFCA]',
  Absent: 'bg-[#FBEAE8] text-[#9E2A2B] border-[#F3C5C0]',
  // Assignments
  Pending: 'bg-[#FBF3E4] text-[#8A5A19] border-[#EED9B7]',
  Submitted: 'bg-[#EEF2F7] text-[#1D3557] border-[#CEDAE8]',
  Late: 'bg-[#FBEAE8] text-[#9E2A2B] border-[#F3C5C0]',
  Reviewed: 'bg-[#E9F2EA] text-[#2D5A36] border-[#C6DFCA]',
  // Announcements
  Normal: 'bg-ivory text-muted border-sand',
  Important: 'bg-[#FBF3E4] text-[#8A5A19] border-[#EED9B7]',
  Urgent: 'bg-[#FBEAE8] text-[#9E2A2B] border-[#F3C5C0]',
  // Complaints
  'In Progress': 'bg-[#EEF2F7] text-[#1D3557] border-[#CEDAE8]',
  Resolved: 'bg-[#E9F2EA] text-[#2D5A36] border-[#C6DFCA]',
};

export default function StatusBadge({ status, className = '' }) {
  const style = VARIANTS[status] || 'bg-ivory text-charcoal border-sand';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${style} ${className}`}
    >
      {status}
    </span>
  );
}
