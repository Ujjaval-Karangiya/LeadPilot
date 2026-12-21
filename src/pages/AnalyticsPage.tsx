import React, { useMemo } from 'react';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export const AnalyticsPage: React.FC = () => {
  const { leads, campaigns, messages, followUps } = useLeadPilot();

  const metrics = useMemo(() => {
    const active = leads.filter((l) => !l.deletedAt);
    const totalLeads = active.length;
    const reviewedLeads = active.filter((l) => l.status !== 'New').length;
    const qualifiedLeads = active.filter((l) =>
      ['Qualified', 'Request Sent', 'Connected', 'Interested', 'Call Scheduled', 'Converted'].includes(
        l.status
      )
    ).length;
    const convertedLeads = active.filter((l) => l.status === 'Converted').length;

    const draftsCount = messages.filter((m) => m.status === 'Draft').length;
    const approvedCount = messages.filter((m) => m.status === 'Approved').length;
    const sentMessages = messages.filter((m) => m.status === 'Manually Sent');
    const leadsWithOutreach = new Set(sentMessages.map((m) => m.leadId)).size;
    const leadsWithReplies = new Set(messages.filter((m) => m.replyReceived).map((m) => m.leadId)).size;

    const qualificationRate = reviewedLeads > 0 ? Math.round((qualifiedLeads / reviewedLeads) * 100) : 0;
    const responseRate = leadsWithOutreach > 0 ? Math.round((leadsWithReplies / leadsWithOutreach) * 100) : 0;
    const conversionRate = qualifiedLeads > 0 ? Math.round((convertedLeads / qualifiedLeads) * 100) : 0;

    const followUpsCompleted = followUps.filter((f) => f.status === 'Completed').length;
    const callsScheduled = active.filter((l) => l.status === 'Call Scheduled').length;

    const byLocation = new Map<string, number>();
    active.forEach((l) => {
      const loc = l.location || 'Unknown';
      byLocation.set(loc, (byLocation.get(loc) || 0) + 1);
    });

    const byUser = new Map<string, number>();
    active.forEach((l) => {
      const u = l.assignedUser || 'Unassigned';
      byUser.set(u, (byUser.get(u) || 0) + 1);
    });

    return {
      totalLeads,
      qualificationRate,
      responseRate,
      conversionRate,
      draftsCount,
      approvedCount,
      sentCount: sentMessages.length,
      repliesCount: leadsWithReplies,
      followUpsCompleted,
      callsScheduled,
      byLocation: Array.from(byLocation.entries()).sort((a, b) => b[1] - a[1]),
      byUser: Array.from(byUser.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [leads, messages, followUps]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Analytics & Conversion Metrics</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          All rates are calculated strictly from live database records. Drafts, manually sent messages, and replies are counted separately.
        </p>
      </div>

      {/* Top Rates */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs font-medium text-slate-500">Total Active Leads</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{metrics.totalLeads}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-slate-500">Qualification Rate</p>
          <p className="text-3xl font-bold text-emerald-600 mt-2">{metrics.qualificationRate}%</p>
          <p className="text-[11px] text-slate-400 mt-1">Qualified / Reviewed</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-slate-500">Response Rate</p>
          <p className="text-3xl font-bold text-blue-600 mt-2">{metrics.responseRate}%</p>
          <p className="text-[11px] text-slate-400 mt-1">Replies / Outreach</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-slate-500">Conversion Rate</p>
          <p className="text-3xl font-bold text-indigo-600 mt-2">{metrics.conversionRate}%</p>
          <p className="text-[11px] text-slate-400 mt-1">Converted / Qualified</p>
        </Card>
      </div>

      {/* Outreach & Activity Separation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader title="Outreach Funnel Separation" subtitle="Drafts vs Sent vs Replies" />
          <div className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Saved Drafts</span>
              <Badge variant="amber">{metrics.draftsCount}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Approved (Pending Send)</span>
              <Badge variant="blue">{metrics.approvedCount}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Manually Sent</span>
              <Badge variant="green">{metrics.sentCount}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Recorded Replies</span>
              <Badge variant="indigo">{metrics.repliesCount}</Badge>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100">
              <span className="text-slate-600">Follow-ups Completed</span>
              <span className="font-bold text-slate-900">{metrics.followUpsCompleted}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Calls Scheduled</span>
              <span className="font-bold text-slate-900">{metrics.callsScheduled}</span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Leads per Campaign" subtitle="Active campaign breakdown" />
          <div className="space-y-2.5 text-xs">
            {campaigns.map((c) => {
              const count = leads.filter((l) => !l.deletedAt && l.campaignId === c.id).length;
              return (
                <div key={c.id} className="flex items-center justify-between gap-2">
                  <span className="text-slate-700 truncate">{c.name}</span>
                  <span className="font-semibold text-slate-900">{count}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="Leads by Location & Owner" subtitle="Geographic & team distribution" />
          <div className="space-y-3 text-xs">
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase mb-1.5">Locations</p>
              {metrics.byLocation.map(([loc, count]) => (
                <div key={loc} className="flex justify-between py-0.5">
                  <span className="text-slate-700 truncate">{loc}</span>
                  <span className="font-semibold text-slate-900">{count}</span>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100">
              <p className="text-[11px] font-semibold text-slate-400 uppercase mb-1.5">Assigned Users</p>
              {metrics.byUser.map(([u, count]) => (
                <div key={u} className="flex justify-between py-0.5">
                  <span className="text-slate-700 truncate">{u}</span>
                  <span className="font-semibold text-slate-900">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
