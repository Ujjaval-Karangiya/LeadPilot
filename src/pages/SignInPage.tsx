import React, { useState } from 'react';
import { LogIn, UserPlus, ShieldCheck, ArrowRight } from 'lucide-react';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/FormControls';

export const SignInPage: React.FC<{ onContinueDemo?: () => void }> = ({ onContinueDemo }) => {
  const { signInWithEmail, signUpWithEmail } = useLeadPilot();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'signin') {
        const res = await signInWithEmail(email.trim(), password);
        if (!res.ok) setError(res.error || 'Invalid email or password.');
      } else {
        if (!fullName.trim()) {
          setError('Please enter your full name.');
          setLoading(false);
          return;
        }
        const res = await signUpWithEmail(email.trim(), password, fullName.trim());
        if (!res.ok) {
          setError(res.error || 'Could not create account.');
        } else if (res.needsEmailConfirm) {
          setSuccessMsg('Account created! Check your email to confirm, then sign in.');
          setMode('signin');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-base shadow-xs">
            LP
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">LeadPilot AI</h1>
            <p className="text-xs text-slate-500">BDE Productivity & Lead Management</p>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'signin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'signup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              required
            />
          )}
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            minLength={6}
            required
          />

          <Button
            type="submit"
            className="w-full"
            loading={loading}
            icon={mode === 'signin' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
          >
            {mode === 'signin' ? 'Sign In to Workspace' : 'Create Personal Workspace'}
          </Button>
        </form>

        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Each user has an isolated workspace with separate leads, campaigns, and history.</span>
          </div>

          {onContinueDemo && (
            <button
              type="button"
              onClick={onContinueDemo}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 py-1.5 cursor-pointer"
            >
              Preview Demo Mode without signing in <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
