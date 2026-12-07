import React, { useState } from 'react';
import { Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { authService } from '../services/api';

export default function Settings() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setSuccess(res.data.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to change password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">Account Settings</h1>
        <p className="text-xs text-muted mt-0.5">Update your portal login password</p>
      </div>

      <div className="bg-white border border-sand rounded-lg p-6">
        <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-sand/70">
          <div className="w-9 h-9 rounded-md bg-sage-soft border border-sage/50 text-forest flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-sm font-semibold text-charcoal">Change Password</h2>
            <p className="text-xs text-muted">Choose a strong password of at least 6 characters</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-md bg-terracotta-soft border border-terracotta/40 text-xs text-[#7A3F25] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-terracotta shrink-0" /> {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 rounded-md bg-sage-soft border border-sage/60 text-xs text-forest flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1.5">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-sand rounded-md focus:outline-none focus:border-forest"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-forest hover:bg-forest-hover disabled:opacity-60 text-white text-xs font-medium rounded-md transition-colors"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
