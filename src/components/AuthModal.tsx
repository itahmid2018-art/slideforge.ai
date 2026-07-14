import React, { useState } from 'react';
import { LogIn, UserPlus, Sparkles, Shield, User, Mail, ArrowLeft, KeyRound, CheckCircle } from 'lucide-react';
import { Profile } from '../types';

interface AuthModalProps {
  onAuthSuccess: (user: Profile) => void;
  onClose?: () => void;
}

export default function AuthModal({ onAuthSuccess, onClose }: AuthModalProps) {
  // Modes: 'login' | 'signup' | 'reset-request' | 'reset-submit'
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'reset-request' | 'reset-submit'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [resetPin, setResetPin] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Interactive Simulator PIN Code Display
  const [simulatedPinCode, setSimulatedPinCode] = useState('');

  const handleLoginDemo = (userType: 'free' | 'admin') => {
    setUsername(userType);
    setPassword('demo123');
    // Direct submission path
    handleLoginDirect(userType, 'demo123');
  };

  const handleLoginDirect = async (targetUser: string, targetPass: string) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: targetUser, password: targetPass })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      onAuthSuccess(data.user);
      if (onClose) onClose();
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLoginDirect(username, password);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Username is required');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid email address');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, fullName, password })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      // Show temporary signup success or transition
      setSuccess('Registration successful!');
      setTimeout(() => {
        onAuthSuccess(data.user);
        if (onClose) onClose();
      }, 800);
    } catch (err: any) {
      setError(err.message || 'Signup failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setSimulatedPinCode('');

    try {
      const res = await fetch('/api/auth/reset-password-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Reset request failed');
      }

      setSuccess('Verification PIN generated successfully!');
      // Capture simulated token returned by mock SMTP pipeline so users can instantly copy it
      if (data.simulationToken) {
        setSimulatedPinCode(data.simulationToken);
      }
      
      // Shift to the submit phase
      setTimeout(() => {
        setAuthMode('reset-submit');
        setSuccess('');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Password reset request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPin.trim()) {
      setError('Please enter the 6-digit PIN code');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token: resetPin, newPassword })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Reset failed');
      }

      setSuccess('Password updated successfully! Redirecting to Sign In...');
      setSimulatedPinCode('');
      setTimeout(() => {
        setAuthMode('login');
        setPassword('');
        setError('');
        setSuccess('');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-[32px] shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden transition-all duration-300">
      {/* Brand Header */}
      <div className="bg-slate-900 px-6 py-8 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-900 to-indigo-950 opacity-90" />
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500 rounded-full blur-3xl opacity-30" />
        
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-400/30 flex items-center justify-center text-indigo-300 mb-3">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="text-2xl font-black tracking-tighter">
            {authMode === 'login' && 'Welcome to SlideForge'}
            {authMode === 'signup' && 'Create Your Account'}
            {(authMode === 'reset-request' || authMode === 'reset-submit') && 'Reset Your Password'}
          </h3>
          <p className="text-slate-300 text-xs mt-1.5 font-medium max-w-xs leading-relaxed">
            {authMode === 'login' && 'Build professional presentations with Markdown & AI imagery in seconds.'}
            {authMode === 'signup' && 'Join SlideForge to generate, manage, and export beautiful vector slide decks.'}
            {(authMode === 'reset-request' || authMode === 'reset-submit') && 'Verify your account credentials to configure a new access password.'}
          </p>
        </div>
      </div>

      {/* Auth Form Area */}
      <div className="p-6">
        {/* Toggle Login/Signup selector */}
        {(authMode === 'login' || authMode === 'signup') && (
          <div className="flex gap-2 p-1 bg-slate-50 rounded-xl mb-6">
            <button
              onClick={() => { setAuthMode('login'); setError(''); setSuccess(''); }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                authMode === 'login' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setAuthMode('signup'); setError(''); setSuccess(''); }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                authMode === 'signup' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Register
            </button>
          </div>
        )}

        {/* Info alerts */}
        {error && (
          <div className="mb-5 p-3.5 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-xs text-center font-semibold leading-relaxed">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-600 text-xs text-center font-semibold flex items-center justify-center gap-2">
            <CheckCircle className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* 1. LOGIN MODE */}
        {authMode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 font-mono">
                Username or Email
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. johndoe"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-700"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider font-mono">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => { setAuthMode('reset-request'); setError(''); setSuccess(''); }}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Shield className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100 hover:shadow-indigo-200/50 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Sign In Securely
                </>
              )}
            </button>
          </form>
        )}

        {/* 2. SIGNUP MODE */}
        {authMode === 'signup' && (
          <form onSubmit={handleSignupSubmit} className="space-y-4 font-medium">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 font-mono">
                Username ID
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                  placeholder="e.g. johndoe"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 font-mono">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. john@company.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 font-mono">
                Full Name (Optional)
              </label>
              <div className="relative">
                <Sparkles className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 font-mono">
                Password (Min 6 chars)
              </label>
              <div className="relative">
                <Shield className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100 hover:shadow-indigo-200/50 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Create Free Account
                </>
              )}
            </button>
          </form>
        )}

        {/* 3. PASSWORD RESET REQUEST */}
        {authMode === 'reset-request' && (
          <form onSubmit={handleResetRequestSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 font-mono">
                Provide Registered Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. john@company.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700 font-medium"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed font-semibold">
                We will simulate dispatching a high-security 6-digit verification PIN to this address.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setError(''); setSuccess(''); }}
                className="flex-1 py-3 px-4 border border-slate-200 hover:border-slate-300 text-slate-600 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-4.5 w-4.5" /> Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-[2] py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100 hover:shadow-indigo-200/50 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" />
                    Request PIN
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* 4. PASSWORD RESET SUBMIT */}
        {authMode === 'reset-submit' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            {/* Interactive Simulated Inbox helper */}
            {simulatedPinCode && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-1.5 mb-2 animate-pulse">
                <p className="text-[10px] uppercase font-bold text-amber-800 font-mono tracking-widest flex items-center gap-1">
                  📥 Simulated Inbox Notification
                </p>
                <p className="text-[11px] text-amber-900 leading-relaxed font-medium">
                  Verification PIN is: <strong className="text-sm text-indigo-700 font-mono tracking-wide select-all cursor-pointer border-b-2 border-indigo-200/60 pb-0.5">{simulatedPinCode}</strong> (Click to select/copy).
                </p>
              </div>
            )}

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 font-mono">
                6-Digit PIN Code
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="text"
                  value={resetPin}
                  onChange={(e) => setResetPin(e.target.value.replace(/\D/g, '').substring(0, 6))}
                  placeholder="123456"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono font-bold tracking-widest text-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 font-mono">
                New Secure Password
              </label>
              <div className="relative">
                <Shield className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-700"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => { setAuthMode('reset-request'); setError(''); setSuccess(''); }}
                className="flex-1 py-3 px-4 border border-slate-200 hover:border-slate-300 text-slate-600 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-4.5 w-4.5" /> Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-[2] py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100 hover:shadow-indigo-200/50 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Update Password</span>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Demo Accounts Quick-Select (only visible in Login or Signup screen) */}
        {(authMode === 'login' || authMode === 'signup') && (
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-[9px] uppercase font-bold text-slate-400 tracking-widest text-center mb-3 font-mono">
              Quick Test Demo Accounts (Bypass passwords)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleLoginDemo('free')}
                className="py-2.5 px-3 border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/20 rounded-2xl text-slate-600 hover:text-slate-800 text-xs font-medium transition-all text-center flex flex-col items-center cursor-pointer"
              >
                <span className="font-extrabold text-indigo-600 text-xs">free</span>
                <span className="text-[9px] text-slate-400 font-semibold font-mono">Standard user</span>
              </button>
              <button
                onClick={() => handleLoginDemo('admin')}
                className="py-2.5 px-3 border border-slate-200 hover:border-amber-100 hover:bg-amber-50/20 rounded-2xl text-slate-600 hover:text-slate-800 text-xs font-medium transition-all text-center flex flex-col items-center cursor-pointer"
              >
                <span className="font-extrabold text-amber-600 text-xs">admin</span>
                <span className="text-[9px] text-slate-400 font-semibold font-mono">Owner dashboard</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
