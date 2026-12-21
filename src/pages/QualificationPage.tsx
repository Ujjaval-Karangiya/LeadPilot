import React, { useState } from 'react';
import { Sparkles, Edit3, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea } from '../components/ui/FormControls';
import { formatDateTime } from '../utils/leadUtils';

export const QualificationPage: React.FC = () => {
  const { leads, campaigns, qualifications, runQualification, overrideQualification, setCurrentPage } =
    useLeadPilot();

  const activeLeads = leads.filter((l) => !l.deletedAt);
  const [selectedLeadId, setSelectedLeadId] = useState(activeLeads[0]?.id || '');
  const [selectedCampaignId, setSelectedCampaignId] = useState(campaigns[0]?.id || '');

  const [overrideTargetId, setOverrideTargetId] = useState<string | null>(null);
  const [overrideScore, setOverrideScore] = useState(75);
  const [overrideReason, setOverrideReason] = useState('');

  const getCategoryVariant = (cat: string) => {
    if (cat === 'Excellent Match' || cat === 'Good Match') return 'green';
    if (cat === 'Partial Match') return 'amber';
    if (cat === 'Low Match') return 'red';
    return 'slate';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">AI Qualification Engine</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Evidence-based scoring with configurable campaign weights. Missing data is marked Unknown and never fabricated.
          </p>
        </div>
        <Badge variant="blue">Demo Mode Evaluator Active</Badge>
      </div>

      {/* Run Evaluation Bar */}
      <Card>
        <CardHeader
          title="Evaluate Candidate"
          subtitle="Select a lead and campaign to compute an explainable match score"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Lead</label>
            <select
              value={selectedLeadId}
              onChange={(e) => setSelectedLeadId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              {activeLeads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.fullName} ({l.status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Campaign</label>
            <select
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <Button
            icon={<Sparkles className="w-4 h-4" />}
            onClick={() => selectedLeadId && runQualification(selectedLeadId, selectedCampaignId)}
          >
            Run Qualification
          </Button>
        </div>
      </Card>

      {/* Evaluation History */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-800">Evaluation History ({qualifications.length})</h2>
        {qualifications.map((q) => {
          const lead = leads.find((l) => l.id === q.leadId);
          const camp = campaigns.find((c) => c.id === q.campaignId);
          return (
            <Card key={q.id}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => lead && setCurrentPage('lead-details', lead.id)}
                      className="text-sm font-bold text-slate-900 hover:text-blue-600 cursor-pointer"
                    >
                      {lead?.fullName || q.leadId}
                    </button>
                    <Badge variant={getCategoryVariant(q.category)}>{q.category}</Badge>
                    {q.isManualOverride && <Badge variant="indigo">Manual Override</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Campaign: {camp?.name} · {q.modelName} ({q.evaluationVersion}) ·{' '}
                    {formatDateTime(q.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-2xl font-bold text-slate-900">{q.overallScore}/100</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Edit3 className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setOverrideTargetId(q.id);
                      setOverrideScore(q.overallScore);
                      setOverrideReason(q.overrideReason || '');
                    }}
                  >
                    Override
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 my-4">
                {Object.entries(q.dimensions).map(([key, dim]) => (
                  <div key={key} className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-800 capitalize mb-1">
                      <span>{key}</span>
                      <span>
                        {dim.score === null ? 'Unknown' : `${dim.score}/${dim.maxScore}`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">{dim.evidence}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-blue-50/50 border border-blue-100 rounded-lg p-3">
                <div className="flex items-start gap-2 text-slate-700">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p>
                      <strong>Next Action:</strong> {q.suggestedNextAction}
                    </p>
                    {q.isManualOverride && q.overrideReason && (
                      <p className="text-indigo-700 mt-0.5">
                        <strong>Override Reason:</strong> {q.overrideReason}
                      </p>
                    )}
                    {q.missingInformation.length > 0 && (
                      <p className="text-amber-700 mt-0.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> Missing (Unknown):{' '}
                        {q.missingInformation.join(', ')}
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Human review required
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(overrideTargetId)}
        onClose={() => setOverrideTargetId(null)}
        title="Manual Qualification Override"
        subtitle="Record an adjusted score and justification for audit compliance."
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOverrideTargetId(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!overrideTargetId || !overrideReason.trim()) return;
                overrideQualification(overrideTargetId, overrideScore, overrideReason.trim());
                setOverrideTargetId(null);
              }}
            >
              Save Override
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label="Override Score (0-100)"
            type="number"
            min={0}
            max={100}
            value={overrideScore}
            onChange={(e) => setOverrideScore(Number(e.target.value))}
          />
          <Textarea
            label="Reason for Override *"
            rows={3}
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
            placeholder="Explain why the score is being manually adjusted..."
          />
        </div>
      </Modal>
    </div>
  );
};
