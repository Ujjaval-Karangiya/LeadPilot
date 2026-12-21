import React, { useState } from 'react';
import { ShieldCheck, RotateCcw, LogIn, LogOut } from 'lucide-react';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/FormControls';

export const SettingsPage: React.FC = () => {
  const {
    user,
    supabaseConnected,
    authEmail,
    updateUserProfile,
    resetDemoData,
    signInWithEmail,
    signOut,
    addToast,
  } = useLeadPilot();

  const [fullName, setFullName] = useState(user.fullName);
  const [teamName, setTeamName] = useState(user.teamName);
  const [startTime, setStartTime] = useState(user.workingHours.startTime);
  const [endTime, setEndTime] = useState(user.workingHours.endTime);
  const [timezone, setTimezone] = useState(user.workingHours.timezone);
  const [dailyTime, setDailyTime] = useState(user.workingHours.dailyNotificationTime);
  const [retentionDays, setRetentionDays] = useState(user.dataRetentionDays);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      fullName,
      teamName,
      dataRetentionDays: retentionDays,
      workingHours: {
        ...user.workingHours,
        startTime,
        endTime,
        timezone,
        dailyNotificationTime: dailyTime,
      },
    });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await signInWithEmail(loginEmail, loginPassword);
    if (res.ok) addToast({ title: 'Signed in via Supabase', type: 'success' });
    else addToast({ title: 'Sign-in failed', description: res.error, type: 'error' });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Settings & Security</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure your BDE profile, working hours, data retention, and Supabase authentication.
        </p>
      </div>

      {/* Auth & Cloud Status */}
      <Card>
        <CardHeader
          title="Backend & Authentication Status"
          subtitle="Supabase PostgreSQL + Row Level Security"
          action={
            <Badge variant={supabaseConnected ? 'green' : 'amber'}>
              <ShieldCheck className="w-3 h-3" />
              {supabaseConnected ? 'Supabase Configured' : 'Local Demo Mode'}
            </Badge>
          }
        />
        {!supabaseConnected ? (
          <p className="text-xs text-slate-600">
            Running in local Demo Mode with fictional sample data. To enable cloud persistence and
            authentication, add <code className="bg-slate-100 px-1 rounded">VITE_SUPABASE_URL</code> and{' '}
            <code className="bg-slate-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> to your{' '}
            <code className="bg-slate-100 px-1 rounded">.env</code> file.
          </p>
        ) : authEmail ? (
          <div className="flex items-center justify-between text-xs">
            <span>
              Signed in as <strong>{authEmail}</strong>
            </span>
            <Button size="sm" variant="secondary" icon={<LogOut className="w-3.5 h-3.5" />} onClick={signOut}>
              Sign Out
            </Button>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <Input
              label="Email"
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
            />
            <Button type="submit" icon={<LogIn className="w-4 h-4" />}>
              Sign In
            </Button>
          </form>
        )}
      </Card>

      {/* Profile & Working Hours */}
      <Card>
        <CardHeader title="Profile & Working-Hours Schedule" subtitle="Used for follow-up notifications" />
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Team Name" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
            <Input label="Start Time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            <Input label="End Time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            <Input label="Timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
            <Input
              label="Daily Notification Time"
              type="time"
              value={dailyTime}
              onChange={(e) => setDailyTime(e.target.value)}
            />
            <Input
              label="Data Retention (Days)"
              type="number"
              min={30}
              max={3650}
              value={retentionDays}
              onChange={(e) => setRetentionDays(Number(e.target.value))}
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="secondary"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={resetDemoData}
            >
              Reset Fictional Demo Data
            </Button>
            <Button type="submit">Save Preferences</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
