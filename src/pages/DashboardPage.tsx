import React, { useMemo, useState } from 'react';
import {
  Users,
  CheckCircle2,
  HeartHandshake,
  BellRing,
  MessageSquareReply,
  PhoneCall,
  Trophy,
  Plus,
  Sparkles,
  ArrowRight,
  Star,
  Clock,
} from 'lucide-react';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { formatDateTime, formatShortDate, getPriorityBadgeVariant, getStatusBadgeVariant } from '../utils/leadUtils';

type DatePreset = 'today' | '7d' | '30d' | 'all';

export const DashboardPage: React.FC = () => {
  const {
    leads,
    campaigns,
    qualifications,
    messages,
    followUps,
    activities,
    setCurrentPage,
    setQuickAddOpen,
    completeFollowUp,
  } = useLeadPilot();

  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [campaignFilter, setCampaignFilter] = useState<string>('all');
  const [userFilter, setUserFilter] = useState<string>('all');

  const assignedUsers = useMemo(
    () => Array.from(new Set(leads.filter((l) => !l.deletedAt).map((l) => l.assignedUser).filter(Boolean))),
    [leads]
  );

  const filteredLeads = useMemo(() => {
    const now = Date.now();
    const cutoffMs =
      datePreset === 'today'
        ? now - 24 * 3600 * 1000
        : datePreset === '7d'
          ? now - 7 * 24 * 3600 * 1000
          : datePreset === '30d'
            ? now - 30 * 24 * 3600 * 1000
            : 0;

    return leads.filter((l) => {
      if (l.deletedAt) return false;
      if (campaignFilter !== 'all' && l.campaignId !== campaignFilter) return false;
      if (userFilter !== 'all' && l.assignedUser !== userFilter) return false;
      if (cutoffMs > 0 && new Date(l.createdAt).getTime() < cutoffMs) return false;
      return true;
    });
  }, [leads, datePreset, campaignFilter, userFilter]);

  const filteredLeadIds = useMemo(() => new Set(filteredLeads.map((l) => l.id)), [filteredLeads]);

  const kpis = useMemo(() => {
    const total = filteredLeads.length;
    const qualified = filteredLeads.filter((l) => l.status === 'Qualified').length;
    const interested = filteredLeads.filter((l) => l.status === 'Interested').length;
    const dueFollowUps = followUps.filter(
      (f) => f.status === 'Due' && (campaignFilter === 'all' || f.campaignId === campaignFilter)
    ).length;
    const responses = messages.filter(
      (m) => m.replyReceived && filteredLeadIds.has(m.leadId)
    ).length;
    const callsScheduled = filteredLeads.filter((l) => l.status === 'Call Scheduled').length;
    const converted = filteredLeads.filter((l) => l.status === 'Converted').length;

    return [
      { label: 'Total Leads', value: total, icon: <Users className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-50' },
      { label: 'Qualified Leads', value: qualified, icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50' },
      { label: 'Interested Candidates', value: interested, icon: <HeartHandshake className="w-4 h-4 text-indigo-600" />, bg: 'bg-indigo-50' },
      { label: 'Follow-ups Due Today', value: dueFollowUps, icon: <BellRing className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50' },
      { label: 'Responses Received', value: responses, icon: <MessageSquareReply className="w-4 h-4 text-blue-600" />, bg: 'bg-blue-50' },
      { label: 'Calls Scheduled', value: callsScheduled, icon: <PhoneCall className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50' },
      { label: 'Converted Candidates', value: converted, icon: <Trophy className="w-4 h-4 text-emerald-700" />, bg: 'bg-emerald-50' },
    ];
  }, [filteredLeads, followUps, messages, filteredLeadIds, campaignFilter]);

  // Status distribution
  const statusDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    filteredLeads.forEach((l) => counts.set(l.status, (counts.get(l.status) || 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [filteredLeads]);

  // Qualification distribution
  const qualDistribution = useMemo(() => {
    const cats = ['Excellent Match', 'Good Match', 'Partial Match', 'Low Match', 'Insufficient Information'];
    return cats.map((cat) => ({
      category: cat,
      count: qualifications.filter((q) => q.category === cat && filteredLeadIds.has(q.leadId)).length,
    }));
  }, [qualifications, filteredLeadIds]);

  // Weekly leads added (last 7 days)
  const weeklyLeads = useMemo(() => {
    const days: { label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const count = filteredLeads.filter((l) => l.createdAt.slice(0, 10) === key).length;
      days.push({ label, count });
    }
    return days;
  }, [filteredLeads]);

  const maxWeekly = Math.max(1, ...weeklyLeads.map((d) => d.count));

  const dueTasks = followUps.filter((f) => f.status === 'Due').slice(0, 5);
  const upcomingTasks = followUps.filter((f) => f.status === 'Pending').slice(0, 5);
  const priorityLeads = filteredLeads
    .filter((l) => l.priority === 'Urgent' || l.priority === 'High')
    .slice(0, 5);

  const sentCount = messages.filter((m) => m.status === 'Manually Sent' && filteredLeadIds.has(m.leadId)).length;
  const replyCount = messages.filter((m) => m.replyReceived && filteredLeadIds.has(m.leadId)).length;
  const responseRate = sentCount > 0 ? Math.round((replyCount / sentCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">BDE Productivity Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live metrics computed from your authorized workspace records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: 'all', label: 'All' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                onClick={() => setDatePreset(p.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  datePreset === p.id ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <select
            value={campaignFilter}
            onChange={(e) => setCampaignFilter(e.target.value)}
            aria-label="Filter by campaign"
            className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="all">All Campaigns</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            aria-label="Filter by assigned user"
            className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="all">All Users</option>
            {assignedUsers.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {kpis.map((k) => (
          <Card key={k.label} padding="sm" className="hover:border-slate-300 transition-colors">
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-lg ${k.bg} flex items-center justify-center`}>
                {k.icon}
              </span>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-3">{k.value}</p>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5 truncate">{k.label}</p>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 text-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Daily Sales Navigator Companion Workflow</p>
            <p className="text-xs text-slate-300">
              Review prospects manually in Sales Navigator, then add authorized details, qualify, draft, and schedule follow-ups here.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setQuickAddOpen(true)}>
              Add Lead
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<Sparkles className="w-3.5 h-3.5" />}
              onClick={() => setCurrentPage('qualification')}
            >
              Run AI Qualification
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setCurrentPage('messages')}
            >
              Open Message Studio
            </Button>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Leads Added Over Time */}
        <Card>
          <CardHeader title="Leads Added (Last 7 Days)" subtitle="Daily intake volume" />
          <div className="h-44 flex items-end justify-between gap-2 pt-4">
            {weeklyLeads.map((d) => (
              <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-700">{d.count}</span>
                <div className="w-full bg-slate-100 rounded-t-md h-28 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-blue-600 rounded-t-md transition-all duration-300"
                    style={{ height: `${Math.max(6, (d.count / maxWeekly) * 100)}%` }}
                  />
                </div>
                <span className="text-[11px] text-slate-500">{d.label}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Qualification Distribution */}
        <Card>
          <CardHeader
            title="Qualification Distribution"
            subtitle={`Outreach response rate: ${responseRate}%`}
          />
          <div className="space-y-3">
            {qualDistribution.map((q) => {
              const totalQ = Math.max(1, qualifications.length);
              const pct = Math.round((q.count / totalQ) * 100);
              return (
                <div key={q.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{q.category}</span>
                    <span className="text-slate-500">{q.count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        q.category === 'Excellent Match'
                          ? 'bg-emerald-600'
                          : q.category === 'Good Match'
                            ? 'bg-blue-600'
                            : q.category === 'Partial Match'
                              ? 'bg-amber-500'
                              : 'bg-slate-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Lead Status Distribution */}
        <Card>
          <CardHeader title="Lead Status Breakdown" subtitle="Active pipeline stages" />
          <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
            {statusDistribution.length === 0 ? (
              <p className="text-xs text-slate-500">No leads match the selected filters.</p>
            ) : (
              statusDistribution.map(([status, count]) => (
                <div key={status} className="flex items-center justify-between text-xs">
                  <Badge variant={getStatusBadgeVariant(status as never)}>{status}</Badge>
                  <span className="font-semibold text-slate-800">{count}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Tasks, Priority Leads & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Task List */}
        <Card>
          <CardHeader
            title="Today's Follow-up Tasks"
            subtitle="Requires manual BDE approval & outreach"
            action={
              <button
                onClick={() => setCurrentPage('followups')}
                className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                View all <ArrowRight className="w-3 h-3" />
              </button>
            }
          />
          <div className="space-y-2.5">
            {dueTasks.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">All due follow-ups are caught up.</p>
            ) : (
              dueTasks.map((task) => {
                const lead = leads.find((l) => l.id === task.leadId);
                return (
                  <div
                    key={task.id}
                    className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <button
                        onClick={() => lead && setCurrentPage('lead-details', lead.id)}
                        className="text-xs font-semibold text-slate-900 hover:text-blue-600 truncate block cursor-pointer"
                      >
                        {lead?.fullName || 'Unknown Lead'}
                      </button>
                      <p className="text-[11px] text-slate-600 truncate">{task.title}</p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => completeFollowUp(task.id)}>
                      Done
                    </Button>
                  </div>
                );
              })
            )}

            {upcomingTasks.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Upcoming
                </p>
                {upcomingTasks.slice(0, 3).map((u) => {
                  const lead = leads.find((l) => l.id === u.leadId);
                  return (
                    <div key={u.id} className="flex items-center justify-between text-xs py-1">
                      <span className="text-slate-700 truncate">
                        {lead?.fullName} — {u.title}
                      </span>
                      <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                        {formatShortDate(u.dueDate)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        {/* Priority Leads */}
        <Card>
          <CardHeader
            title="Priority Leads"
            subtitle="High & Urgent candidates"
            action={
              <button
                onClick={() => setCurrentPage('leads')}
                className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                All leads <ArrowRight className="w-3 h-3" />
              </button>
            }
          />
          <div className="space-y-2.5">
            {priorityLeads.map((lead) => (
              <button
                key={lead.id}
                onClick={() => setCurrentPage('lead-details', lead.id)}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition-colors flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900 truncate">{lead.fullName}</span>
                    {lead.starred && <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {lead.currentTitle} · {lead.location}
                  </p>
                </div>
                <Badge variant={getPriorityBadgeVariant(lead.priority)}>{lead.priority}</Badge>
              </button>
            ))}
          </div>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader title="Recent Activity" subtitle="Latest workspace audit trail" />
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {activities.slice(0, 8).map((act) => (
              <div key={act.id} className="flex items-start gap-2.5 text-xs">
                <Clock className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-slate-700">{act.description}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{formatDateTime(act.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
