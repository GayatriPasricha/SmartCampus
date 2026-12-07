import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock } from 'lucide-react';
import { studentService } from '../services/api';
import LoadingState from '../components/LoadingState';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentService
      .getProfile()
      .then((res) => setProfile(res.data.data))
      .catch(() => { })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading student profile..." />;

  const fields = [
    { label: 'Full Name', value: profile?.name },
    { label: 'Roll Number', value: profile?.rollNumber },
    { label: 'Registered Email', value: profile?.email },
    {
      label: 'Semester',
      value: profile?.classGroup?.semester
        ? `Semester ${profile.classGroup.semester}`
        : `Semester ${profile?.semester || '—'}`,
    },
    {
      label: 'Class & Specialization',
      value: profile?.classGroup
        ? `Class ${profile.classGroup.name} — ${profile.classGroup.specialization?.code || 'AFS'}`
        : `${profile?.section || '—'}`,
    },
    {
      label: 'Academic Year',
      value: profile?.classGroup?.academicYear || '2026–27',
    },
    {
      label: 'Account Created',
      value: profile?.createdAt
        ? new Date(profile.createdAt).toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
        : '—',
    },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">My Profile</h1>
      </div>

      <div className="bg-white border border-sand rounded-lg p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4 pb-5 border-b border-sand/70">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-forest text-white text-base font-bold flex items-center justify-center">
              {(profile?.name || 'ST')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-charcoal">{profile?.name}</h2>
              <p className="text-xs text-muted mt-0.5">
                {profile?.rollNumber} &bull;{' '}
                {profile?.classGroup
                  ? `Semester ${profile.classGroup.semester} · Class ${profile.classGroup.name} (${profile.classGroup.specialization?.code || 'AFS'
                  })`
                  : profile?.className}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-sage-soft border border-sage/50 text-forest text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            Read-Only Record
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((f) => (
            <div key={f.label} className="p-3.5 rounded-md bg-ivory/70 border border-sand">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                {f.label}
              </div>
              <div className="text-sm font-semibold text-charcoal mt-1">{f.value || '—'}</div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-sand/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-muted">
            Need to correct your name, email, or section? Please contact your Class Administrator.
          </p>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-forest hover:bg-forest-hover text-white text-xs font-medium shrink-0 transition-colors"
          >
            <Lock className="w-3.5 h-3.5" /> Change Password
          </Link>
        </div>
      </div>
    </div>
  );
}
