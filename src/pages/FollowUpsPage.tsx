import React, { useState } from 'react';
import { BellRing, Check, Clock, SkipForward, Play, Search } from 'lucide-react';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { formatDateTime, formatShortDate } from '../utils/leadUtils';

export const FollowUpsPage: React.FC = () => {
  const {
    leads,
    sequences,
    followUps,
    activities,
    startFollowUpSequence,
    completeFollowUp,
    snoozeFollowUp,
    skipFollowUp,
    setCurrentPage,
  } = useLeadPilot();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activitySearch, setActivitySearch] = useState('');

  const filteredFollowUps = followUps.filter((f) =>
    statusFilter === 'all' ? true : f.status === statusFilter
  );

  const eligibleLeads = leads.filter(
    (l) => !l.deletedAt && !l.starred && !sequences.some((s) => s.leadId === l.id && s.status === 'Active')
  );

  const [enrollLeadId, setEnrollLeadId] = useState(eligibleLeads[0]?.id || '');

  const filteredActivities = activities.filter((a) => {
    const q = activitySearch.trim().toLowerCase();
    if (!q) return true;
    return a.description.toLowerCase().includes(q) || a.eventType.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Follow-up Sequences & Activity</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Independent Day 0, Day 1, Day 7, Day 29 schedules with Day 30 expiry. Replies pause sequences; starred leads are excluded.
          </p>
        </div>
      </div>

      {/* Start Sequence Bar */}
      <Card padding="sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <BellRing className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Enroll an unstarred lead into a new Day 0 / 1 / 7 / 29 sequence:</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={enrollLeadId}
              onChange={(e) => setEnrollLeadId(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            >
              {eligibleLeads.length === 0 ? (
                <option value="">No eligible unstarred leads</option>
              ) : (
                eligibleLeads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.fullName}
                  </option>
                ))
              )}
            </select>
            <Button
              size="sm"
              icon={<Play className="w-3.5 h-3.5" />}
              disabled={!enrollLeadId}
              onClick={() => {
                const lead = leads.find((l) => l.id === enrollLeadId);
                if (lead) startFollowUpSequence(lead.id, lead.campaignId);
              }}
            >
              Start Sequence
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Reminders List */}
        <Card className="lg:col-span-2">
          <CardHeader
            title={`Follow-up Reminders (${filteredFollowUps.length})`}
            subtitle="Human approval required before sending any outreach"
            action={
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1 bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="Due">Due</option>
                <option value="Pending">Pending</option>
                <option value="Snoozed">Snoozed</option>
                <option value="Completed">Completed</option>
                <option value="Skipped">Skipped</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Expired">Expired</option>
              </select>
            }
          />

          <div className="space-y-2.5">
            {filteredFollowUps.map((f) => {
              const lead = leads.find((l) => l.id === f.leadId);
              const seq = sequences.find((s) => s.id === f.sequenceId);
              return (
                <div
                  key={f.id}
                  className="p-3 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => lead && setCurrentPage('lead-details', lead.id)}
                        className="font-semibold text-slate-900 hover:text-blue-600 cursor-pointer"
                      >
                        {lead?.fullName || f.leadId}
                      </button>
                      <Badge
                        variant={
                          f.status === 'Due'
                            ? 'amber'
                            : f.status === 'Completed'
                              ? 'green'
                              : f.status === 'Cancelled' || f.status === 'Expired'
                                ? 'red'
                                : 'slate'
                        }
                      >
                        {f.status}
                      </Badge>
                      {seq?.status === 'Paused' && (
                        <Badge variant="indigo">Sequence Paused</Badge>
                      )}
                    </div>
                    <p className="text-slate-600 mt-0.5">
                      {f.title} · Suggested: {f.suggestedMessageType} · Due {formatShortDate(f.dueDate)}
                    </p>
                  </div>

                  {(f.status === 'Due' || f.status === 'Pending' || f.status === 'Snoozed') && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="success"
                        icon={<Check className="w-3.5 h-3.5" />}
                        onClick={() => completeFollowUp(f.id)}
                      >
                        Complete
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => snoozeFollowUp(f.id, 2)}
                      >
                        Snooze 2d
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<SkipForward className="w-3.5 h-3.5" />}
                        onClick={() => skipFollowUp(f.id)}
                      >
                        Skip
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Searchable Activity History */}
        <Card>
          <CardHeader title="Activity History" subtitle="Searchable audit log" />
          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={activitySearch}
              onChange={(e) => setActivitySearch(e.target.value)}
              placeholder="Search activities..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
            {filteredActivities.map((act) => (
              <div key={act.id} className="flex items-start gap-2 text-xs">
                <Clock className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-700">{act.description}</p>
                  <p className="text-[11px] text-slate-400">
                    {act.userName} · {formatDateTime(act.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
