import React, { useState } from 'react';
import {
  ArrowLeft,
  Star,
  ExternalLink,
  Sparkles,
  MessageSquare,
  BellRing,
  Clock,
  MessageSquareReply,
  Edit3,
} from 'lucide-react';
import type { LeadStatus } from '../types/domain';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Textarea } from '../components/ui/FormControls';
import { LeadFormModal } from '../components/leads/LeadFormModal';
import { formatDateTime, formatShortDate, getPriorityBadgeVariant, getStatusBadgeVariant } from '../utils/leadUtils';

const ALL_STATUSES: LeadStatus[] = [
  'New',
  'Reviewing',
  'Qualified',
  'Not Qualified',
  'Request Sent',
  'Connected',
  'Interested',
  'Not Interested',
  'To Respond',
  'Call Scheduled',
  'Converted',
  'Archived',
];

export const LeadDetailsPage: React.FC = () => {
  const {
    leads,
    selectedLeadId,
    campaigns,
    qualifications,
    messages,
    followUps,
    sequences,
    activities,
    setCurrentPage,
    toggleLeadStar,
    updateLead,
    runQualification,
    startFollowUpSequence,
    recordCandidateReply,
  } = useLeadPilot();

  const lead = leads.find((l) => l.id === selectedLeadId && !l.deletedAt);
  const [editOpen, setEditOpen] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');

  if (!lead) {
    return (
      <Card>
        <p className="text-sm text-slate-600">Lead not found or removed.</p>
        <Button className="mt-3" variant="secondary" onClick={() => setCurrentPage('leads')}>
          Back to Leads
        </Button>
      </Card>
    );
  }

  const campaign = campaigns.find((c) => c.id === lead.campaignId);
  const leadQuals = qualifications.filter((q) => q.leadId === lead.id);
  const latestQual = leadQuals[0];
  const leadMessages = messages.filter((m) => m.leadId === lead.id);
  const leadSeq = sequences.find((s) => s.leadId === lead.id);
  const leadFollowUps = followUps.filter((f) => f.leadId === lead.id);
  const leadActivities = activities.filter((a) => a.leadId === lead.id);

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="ghost"
            icon={<ArrowLeft className="w-4 h-4" />}
            onClick={() => setCurrentPage('leads')}
          >
            Back
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">{lead.fullName}</h1>
              <button
                onClick={() => toggleLeadStar(lead.id)}
                className="cursor-pointer"
                title={lead.starred ? 'Starred (excluded from follow-ups)' : 'Star lead'}
              >
                <Star
                  className={`w-5 h-5 ${
                    lead.starred ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                  }`}
                />
              </button>
              <Badge variant={getStatusBadgeVariant(lead.status)}>{lead.status}</Badge>
              <Badge variant={getPriorityBadgeVariant(lead.priority)}>{lead.priority}</Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {lead.currentTitle || 'Role Unknown'}{' '}
              {lead.currentCompany ? `at ${lead.currentCompany}` : ''} · {lead.location || 'Location Unknown'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lead.linkedinUrl && (
            <a
              href={lead.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open in LinkedIn
            </a>
          )}
          <Button
            size="sm"
            variant="secondary"
            icon={<Edit3 className="w-3.5 h-3.5" />}
            onClick={() => setEditOpen(true)}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<MessageSquareReply className="w-3.5 h-3.5" />}
            onClick={() => setReplyOpen(true)}
          >
            Record Reply
          </Button>
          <Button
            size="sm"
            icon={<MessageSquare className="w-3.5 h-3.5" />}
            onClick={() => setCurrentPage('messages', lead.id)}
          >
            Draft Message
          </Button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column: Profile & Qualification */}
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader
              title="Candidate Profile"
              subtitle={`Campaign: ${campaign?.name || 'Unassigned'} · Source: ${lead.source}`}
              action={
                <select
                  value={lead.status}
                  onChange={(e) => updateLead(lead.id, { status: e.target.value as LeadStatus })}
                  className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white font-medium"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      Status: {s}
                    </option>
                  ))}
                </select>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-slate-400 font-medium">Education</p>
                <p className="text-slate-900 mt-0.5">{lead.education || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Graduation</p>
                <p className="text-slate-900 mt-0.5">{lead.graduationMonthYear || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Experience</p>
                <p className="text-slate-900 mt-0.5">
                  {lead.experienceYears !== null ? `${lead.experienceYears} year(s)` : 'Unknown'}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Employment Interest</p>
                <p className="text-slate-900 mt-0.5">{lead.employmentInterest || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Work Authorization</p>
                <p className="text-slate-900 mt-0.5">{lead.workAuthorization || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Contact (if obtained)</p>
                <p className="text-slate-900 mt-0.5">
                  {lead.email || 'No email'} {lead.phone ? `· ${lead.phone}` : ''}
                </p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-400 font-medium mb-1.5">Technical Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {lead.technicalSkills.length > 0 ? (
                  lead.technicalSkills.map((s) => (
                    <Badge key={s} variant="blue">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">None recorded</span>
                )}
              </div>
            </div>

            {lead.notes && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-400 font-medium mb-1">BDE Notes</p>
                <p className="text-xs text-slate-700 whitespace-pre-line">{lead.notes}</p>
              </div>
            )}
          </Card>

          {/* AI Qualification Summary */}
          <Card>
            <CardHeader
              title="AI Qualification"
              subtitle={
                latestQual
                  ? `Model: ${latestQual.modelName} (${latestQual.evaluationVersion})`
                  : 'Not yet evaluated'
              }
              action={
                <Button
                  size="sm"
                  icon={<Sparkles className="w-3.5 h-3.5" />}
                  onClick={() => runQualification(lead.id)}
                >
                  {latestQual ? 'Re-evaluate' : 'Run Qualification'}
                </Button>
              }
            />
            {latestQual ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {latestQual.overallScore}/100 — {latestQual.category}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{latestQual.explanation}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {Object.entries(latestQual.dimensions).map(([key, dim]) => (
                    <div key={key} className="p-2.5 rounded-lg border border-slate-200">
                      <div className="flex justify-between font-semibold text-slate-800 capitalize">
                        <span>{key}</span>
                        <span>{dim.score === null ? 'Unknown' : `${dim.score}/${dim.maxScore}`}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{dim.evidence}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Click "Run Qualification" to score this lead against campaign requirements.
              </p>
            )}
          </Card>

          {/* Message History */}
          <Card>
            <CardHeader
              title="Message History"
              subtitle="Drafts, approvals, and manually sent outreach"
            />
            {leadMessages.length === 0 ? (
              <p className="text-xs text-slate-500">No messages recorded for this lead yet.</p>
            ) : (
              <div className="space-y-2.5">
                {leadMessages.map((m) => (
                  <div key={m.id} className="p-3 rounded-lg border border-slate-200 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{m.messageType}</span>
                      <Badge
                        variant={
                          m.status === 'Manually Sent'
                            ? 'green'
                            : m.status === 'Approved'
                              ? 'blue'
                              : 'amber'
                        }
                      >
                        {m.status}
                      </Badge>
                    </div>
                    <p className="text-slate-700 whitespace-pre-line">{m.content}</p>
                    {m.replyReceived && (
                      <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-900">
                        <strong>Candidate Reply:</strong> {m.replyNotes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Follow-up Sequence & Activity Timeline */}
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Follow-up Sequence"
              subtitle="Day 0, 1, 7, 29 · 30-day expiry"
              action={
                !leadSeq && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<BellRing className="w-3.5 h-3.5" />}
                    onClick={() => startFollowUpSequence(lead.id, lead.campaignId)}
                  >
                    Start
                  </Button>
                )
              }
            />
            {lead.starred && (
              <div className="mb-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                Starred lead: excluded from automated follow-up reminders.
              </div>
            )}
            {leadSeq ? (
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Sequence Status</span>
                  <Badge variant={leadSeq.status === 'Active' ? 'green' : 'amber'}>
                    {leadSeq.status}
                  </Badge>
                </div>
                {leadSeq.pauseReason && (
                  <p className="text-[11px] text-amber-700">{leadSeq.pauseReason}</p>
                )}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {leadFollowUps.map((f) => (
                    <div key={f.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-slate-800">{f.title}</p>
                        <p className="text-[11px] text-slate-400">Due {formatShortDate(f.dueDate)}</p>
                      </div>
                      <Badge
                        variant={
                          f.status === 'Completed'
                            ? 'green'
                            : f.status === 'Due'
                              ? 'amber'
                              : 'slate'
                        }
                      >
                        {f.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No follow-up sequence started for this lead.</p>
            )}
          </Card>

          <Card>
            <CardHeader title="Activity Timeline" subtitle="Complete audit log" />
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {leadActivities.length === 0 ? (
                <p className="text-xs text-slate-500">No recorded events yet.</p>
              ) : (
                leadActivities.map((act) => (
                  <div key={act.id} className="flex items-start gap-2 text-xs">
                    <Clock className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-slate-700">{act.description}</p>
                      <p className="text-[11px] text-slate-400">{formatDateTime(act.createdAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      <LeadFormModal open={editOpen} onClose={() => setEditOpen(false)} editingLead={lead} />

      <Modal
        open={replyOpen}
        onClose={() => setReplyOpen(false)}
        title="Record Candidate Reply"
        subtitle="Recording a reply automatically pauses any active follow-up sequence for this lead."
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReplyOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!replyText.trim()) return;
                recordCandidateReply(lead.id, replyText.trim());
                setReplyText('');
                setReplyOpen(false);
              }}
            >
              Save Reply & Pause Sequence
            </Button>
          </>
        }
      >
        <Textarea
          label="Candidate's Reply / Notes"
          rows={4}
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Paste or summarize what the candidate replied on LinkedIn..."
        />
      </Modal>
    </div>
  );
};
