import React, { useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  Send,
  Save,
  AlertTriangle,
  Wand2,
} from 'lucide-react';
import type { MessageType } from '../types/domain';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Textarea, Input } from '../components/ui/FormControls';
import { generateOutreachMessage, transformMessageTone } from '../utils/messageEngine';

const MESSAGE_TYPES: MessageType[] = [
  'Connection request note',
  'First message after connection',
  'Day 1 follow-up',
  'Day 7 follow-up',
  'Day 29 follow-up',
  'Interested candidate response',
  'Program explanation',
  'Process explanation',
  'Call scheduling',
  'Objection handling',
  'General response',
];

export const MessageStudioPage: React.FC = () => {
  const {
    leads,
    selectedLeadId,
    campaigns,
    knowledgeDocs,
    messages,
    saveMessage,
    updateMessageStatus,
    flagUnknownQuestion,
    addToast,
    setCurrentPage,
  } = useLeadPilot();

  const activeLeads = leads.filter((l) => !l.deletedAt);
  const [leadId, setLeadId] = useState(selectedLeadId || activeLeads[0]?.id || '');
  const [messageType, setMessageType] = useState<MessageType>('Connection request note');
  const [tone, setTone] = useState<'Professional' | 'Friendly' | 'Concise' | 'Direct'>('Professional');
  const [candidateQuestion, setCandidateQuestion] = useState('');
  const [draftText, setDraftText] = useState('');
  const [usedDocs, setUsedDocs] = useState<string[]>([]);
  const [unknownWarning, setUnknownWarning] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedLead = activeLeads.find((l) => l.id === leadId);
  const campaign = campaigns.find((c) => c.id === selectedLead?.campaignId);

  const handleGenerate = () => {
    if (!selectedLead) return;
    const res = generateOutreachMessage({
      lead: selectedLead,
      campaign,
      messageType,
      tone,
      knowledgeDocs,
      candidateQuestion,
    });
    setDraftText(res.content);
    setUsedDocs(res.usedKnowledgeTitles);

    if (res.unknownQuestionDetected) {
      setUnknownWarning(res.uncertaintyReason || 'Requires human-approved Knowledge Base answer.');
      if (candidateQuestion.trim()) {
        flagUnknownQuestion({
          question: candidateQuestion.trim(),
          leadId: selectedLead.id,
          leadName: selectedLead.fullName,
          campaignId: campaign?.id,
          campaignName: campaign?.name,
          aiUncertaintyReason: res.uncertaintyReason || 'Missing verified Knowledge Base coverage.',
        });
      }
    } else {
      setUnknownWarning(null);
    }
  };

  const handleCopy = async () => {
    if (!draftText.trim()) return;
    await navigator.clipboard.writeText(draftText);
    setCopied(true);
    addToast({ title: 'Copied to clipboard', description: 'Paste manually in LinkedIn.', type: 'info' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = (status: 'Draft' | 'Approved' | 'Manually Sent') => {
    if (!selectedLead || !draftText.trim()) return;
    const res = saveMessage({
      leadId: selectedLead.id,
      campaignId: selectedLead.campaignId,
      messageType,
      tone,
      content: draftText.trim(),
      status,
      communicationEvent: 'manual_outreach',
      approvedBy: status !== 'Draft' ? 'Alex Morgan (Demo BDE)' : undefined,
      approvedAt: status !== 'Draft' ? new Date().toISOString() : undefined,
      sentAt: status === 'Manually Sent' ? new Date().toISOString() : undefined,
    });

    if (!res.ok) {
      addToast({ title: 'Duplicate prevented', description: res.reason, type: 'warning' });
    } else {
      addToast({ title: `Message saved as ${status}`, type: 'success' });
    }
  };

  const leadHistory = messages.filter((m) => m.leadId === leadId);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">AI Message Studio</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Draft, review, and approve personalized outreach. Messages are never auto-sent to LinkedIn.
          </p>
        </div>
        <Badge variant="slate">Manual LinkedIn Send Only</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Composer */}
        <Card className="lg:col-span-2 space-y-4">
          <CardHeader
            title="Message Composer"
            subtitle="Grounded in verified Knowledge Base documents"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Lead</label>
              <select
                value={leadId}
                onChange={(e) => setLeadId(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              >
                {activeLeads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Message Type</label>
              <select
                value={messageType}
                onChange={(e) => setMessageType(e.target.value as MessageType)}
                className="w-full text-xs border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              >
                {MESSAGE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as typeof tone)}
                className="w-full text-xs border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              >
                {(['Professional', 'Friendly', 'Concise', 'Direct'] as const).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Candidate Question (optional — triggers Unknown Question safety check)"
            value={candidateQuestion}
            onChange={(e) => setCandidateQuestion(e.target.value)}
            placeholder='e.g., "Do you sponsor H-1B?" or "How does your process work?"'
          />

          <div className="flex flex-wrap gap-2">
            <Button icon={<Sparkles className="w-4 h-4" />} onClick={handleGenerate}>
              Generate Message
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Wand2 className="w-3.5 h-3.5" />}
              onClick={() => setDraftText((t) => transformMessageTone(t, 'shorten'))}
              disabled={!draftText}
            >
              Shorten
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDraftText((t) => transformMessageTone(t, 'professional'))}
              disabled={!draftText}
            >
              Make Professional
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDraftText((t) => transformMessageTone(t, 'friendly'))}
              disabled={!draftText}
            >
              Make Friendly
            </Button>
          </div>

          {unknownWarning && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 flex items-start justify-between gap-3 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Unknown Question Flagged</p>
                  <p className="mt-0.5">{unknownWarning}</p>
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setCurrentPage('knowledge')}>
                Review in Knowledge Base
              </Button>
            </div>
          )}

          <Textarea
            label="Message Draft"
            rows={7}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="Click Generate Message or write your outreach draft manually..."
          />

          {usedDocs.length > 0 && (
            <p className="text-[11px] text-slate-500">
              Grounded in verified Knowledge Base: <strong>{usedDocs.join(', ')}</strong>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <Button
              variant="secondary"
              size="sm"
              icon={copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              onClick={handleCopy}
              disabled={!draftText}
            >
              {copied ? 'Copied' : 'Copy to Clipboard'}
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<Save className="w-3.5 h-3.5" />}
                onClick={() => handleSave('Draft')}
                disabled={!draftText}
              >
                Save Draft
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleSave('Approved')}
                disabled={!draftText}
              >
                Approve Draft
              </Button>
              <Button
                variant="success"
                size="sm"
                icon={<Send className="w-3.5 h-3.5" />}
                onClick={() => handleSave('Manually Sent')}
                disabled={!draftText}
              >
                Mark as Manually Sent
              </Button>
            </div>
          </div>
        </Card>

        {/* Lead Message History */}
        <Card>
          <CardHeader
            title="Lead Message History"
            subtitle={selectedLead?.fullName || 'Select a lead'}
          />
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {leadHistory.length === 0 ? (
              <p className="text-xs text-slate-500">No saved messages for this lead yet.</p>
            ) : (
              leadHistory.map((m) => (
                <div key={m.id} className="p-3 rounded-lg border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 truncate">{m.messageType}</span>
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
                  {m.status !== 'Manually Sent' && (
                    <div className="flex gap-2 pt-1">
                      {m.status === 'Draft' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => updateMessageStatus(m.id, 'Approved')}
                        >
                          Approve
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => updateMessageStatus(m.id, 'Manually Sent')}
                      >
                        Mark Sent
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
