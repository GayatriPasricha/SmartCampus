import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, AlertCircle, HelpCircle, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, loading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);

  const getHomeRoute = (role) => {
    if (role === 'ADMIN') return '/admin/dashboard';
    if (role === 'TEACHER') return '/teacher/dashboard';
    return '/dashboard';
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getHomeRoute(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!loginId.trim() || !password) {
      setError('Please enter your email or ID and password.');
      return;
    }
    const res = await login(loginId.trim(), password, rememberMe);
    if (res.success) {
      navigate(getHomeRoute(res.user?.role), { replace: true });
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Exact CampusBuzz Brand Logo */}
        <div className="flex flex-col items-center mb-7">
          <img
            src="/campusbuzz-logo.png"
            alt="CampusClick"
            className="h-14 w-auto object-contain mix-blend-multiply mb-1"
          />
          <p className="text-xs font-medium text-muted">Student Academic Portal</p>
        </div>

        {/* Login Card */}
        <div className="bg-white border border-sand rounded-lg p-7 sm:p-8 shadow-xs">
          <div className="mb-6">
            <h2 className="font-serif text-xl font-bold text-charcoal">Welcome back</h2>
            <p className="text-xs text-muted mt-1">
              Sign in with your registered email, Roll Number, or Faculty ID.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-md bg-terracotta-soft border border-terracotta/40 flex items-start gap-2.5 text-[#9E2A2B] text-xs">
              <AlertCircle className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1.5">
                Email, Roll Number, or Faculty ID
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="e.g. CSE2401, FAC101, or email"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-sand rounded-md text-charcoal placeholder:text-muted/70 focus:outline-none focus:border-forest transition-colors"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sand rounded-md text-charcoal placeholder:text-muted/70 focus:outline-none focus:border-forest transition-colors"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-charcoal"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2 text-xs text-charcoal cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-sand accent-forest"
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs font-medium text-forest hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-forest hover:bg-forest-hover disabled:opacity-60 text-white text-sm font-medium rounded-md transition-colors"
            >
              {loading ? 'Signing in...' : 'Sign in to CampusBuzz'}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-muted mt-6">
          Student accounts are provisioned by your department administrator.
        </p>
      </div>

      {/* Forgot Password Flow Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-charcoal/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-lg max-w-sm w-full p-6">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-terracotta-soft text-forest flex items-center justify-center">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <h3 className="font-display text-sm font-semibold text-charcoal">
                  Password Recovery
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-muted hover:text-charcoal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-charcoal leading-relaxed">
              Student accounts are managed by the Class Mentor / Administrator. To reset a forgotten
              password, please contact your department administrator with your Roll Number.
            </p>
            <p className="text-xs text-muted mt-2">
              Once logged in, you can update your password anytime from <strong>Settings</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              className="mt-5 w-full py-2 text-xs font-medium bg-forest text-white rounded-md hover:bg-forest-hover transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
