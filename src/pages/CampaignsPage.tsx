import React, { useState } from 'react';
import { Plus, Pause, Play, Archive, Target, Edit3 } from 'lucide-react';
import type { Campaign } from '../types/domain';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea } from '../components/ui/FormControls';

export const CampaignsPage: React.FC = () => {
  const { campaigns, leads, qualifications, addCampaign, updateCampaign, setActiveCampaignId } =
    useLeadPilot();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [graduationTarget, setGraduationTarget] = useState('May 2026');
  const [experienceRange, setExperienceRange] = useState('0-2 years');
  const [skillsText, setSkillsText] = useState('.NET, Angular, React, Java');
  const [employmentInterest, setEmploymentInterest] = useState('Full-time');
  const [locationsText, setLocationsText] = useState('USA');
  const [customRequirements, setCustomRequirements] = useState('');
  const [wSkills, setWSkills] = useState(30);
  const [wExp, setWExp] = useState(20);
  const [wEdu, setWEdu] = useState(20);
  const [wLoc, setWLoc] = useState(10);
  const [wEmp, setWEmp] = useState(20);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setGraduationTarget('May 2026');
    setExperienceRange('0-2 years');
    setSkillsText('.NET, Angular, React, Java');
    setEmploymentInterest('Full-time');
    setLocationsText('USA');
    setCustomRequirements('');
    setWSkills(30);
    setWExp(20);
    setWEdu(20);
    setWLoc(10);
    setWEmp(20);
    setModalOpen(true);
  };

  const openEdit = (c: Campaign) => {
    setEditing(c);
    setName(c.name);
    setDescription(c.description);
    setGraduationTarget(c.requirements.graduationTarget);
    setExperienceRange(c.requirements.experienceRange);
    setSkillsText(c.requirements.requiredSkills.join(', '));
    setEmploymentInterest(c.requirements.employmentInterest);
    setLocationsText(c.requirements.locations.join(', '));
    setCustomRequirements(c.requirements.customRequirements);
    setWSkills(c.weights.skills);
    setWExp(c.weights.experience);
    setWEdu(c.weights.education);
    setWLoc(c.weights.location);
    setWEmp(c.weights.employmentInterest);
    setModalOpen(true);
  };

  const totalWeight = wSkills + wExp + wEdu + wLoc + wEmp;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      description: description.trim(),
      status: editing?.status || ('Active' as const),
      requirements: {
        graduationTarget: graduationTarget.trim(),
        experienceRange: experienceRange.trim(),
        requiredSkills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        employmentInterest: employmentInterest.trim(),
        locations: locationsText.split(',').map((s) => s.trim()).filter(Boolean),
        customRequirements: customRequirements.trim(),
      },
      weights: {
        skills: wSkills,
        experience: wExp,
        education: wEdu,
        location: wLoc,
        employmentInterest: wEmp,
      },
      assignedUsers: editing?.assignedUsers || ['Alex Morgan (Demo BDE)'],
    };

    if (editing) {
      updateCampaign(editing.id, payload);
    } else {
      addCampaign(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Campaigns</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Each campaign defines independent candidate requirements and AI qualification weights.
          </p>
        </div>
        <Button icon={<Plus className="w-4 h-4" />} onClick={openCreate}>
          Create Campaign
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {campaigns.map((c) => {
          const campLeads = leads.filter((l) => !l.deletedAt && l.campaignId === c.id);
          const qualifiedCount = campLeads.filter((l) => l.status === 'Qualified').length;
          const convertedCount = campLeads.filter((l) => l.status === 'Converted').length;
          const avgScore = (() => {
            const scores = qualifications.filter((q) => q.campaignId === c.id);
            if (scores.length === 0) return null;
            return Math.round(scores.reduce((s, q) => s + q.overallScore, 0) / scores.length);
          })();

          return (
            <Card key={c.id}>
              <CardHeader
                title={c.name}
                subtitle={c.description}
                action={
                  <Badge
                    variant={
                      c.status === 'Active' ? 'green' : c.status === 'Paused' ? 'amber' : 'slate'
                    }
                  >
                    {c.status}
                  </Badge>
                }
              />

              <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 border border-slate-100 text-center mb-4">
                <div>
                  <p className="text-lg font-bold text-slate-900">{campLeads.length}</p>
                  <p className="text-[11px] text-slate-500">Leads</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-emerald-600">{qualifiedCount}</p>
                  <p className="text-[11px] text-slate-500">Qualified</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-blue-600">
                    {avgScore !== null ? `${avgScore}%` : '—'}
                  </p>
                  <p className="text-[11px] text-slate-500">Avg AI Score ({convertedCount} conv.)</p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <p>
                  <strong>Target Graduation:</strong> {c.requirements.graduationTarget || 'Any'} ·{' '}
                  <strong>Experience:</strong> {c.requirements.experienceRange}
                </p>
                <p>
                  <strong>Locations:</strong> {c.requirements.locations.join(', ') || 'Any'} ·{' '}
                  <strong>Interest:</strong> {c.requirements.employmentInterest}
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {c.requirements.requiredSkills.map((s) => (
                    <Badge key={s} variant="blue">
                      {s}
                    </Badge>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 pt-1">
                  Weights: Skills {c.weights.skills}% · Exp {c.weights.experience}% · Edu{' '}
                  {c.weights.education}% · Loc {c.weights.location}% · Interest{' '}
                  {c.weights.employmentInterest}%
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Target className="w-3.5 h-3.5" />}
                  onClick={() => setActiveCampaignId(c.id)}
                >
                  Set Active
                </Button>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Edit3 className="w-3.5 h-3.5" />}
                    onClick={() => openEdit(c)}
                  >
                    Edit
                  </Button>
                  {c.status === 'Active' ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Pause className="w-3.5 h-3.5" />}
                      onClick={() => updateCampaign(c.id, { status: 'Paused' })}
                    >
                      Pause
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Play className="w-3.5 h-3.5" />}
                      onClick={() => updateCampaign(c.id, { status: 'Active' })}
                    >
                      Resume
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Archive className="w-3.5 h-3.5" />}
                    onClick={() => updateCampaign(c.id, { status: 'Archived' })}
                  >
                    Archive
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Campaign' : 'Create Campaign'}
        maxWidth="2xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="campaign-form" disabled={totalWeight !== 100}>
              Save Campaign
            </Button>
          </>
        }
      >
        <form id="campaign-form" onSubmit={handleSave} className="space-y-4">
          <Input
            label="Campaign Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="US Software Developer - May 2026 Graduates"
            required
          />
          <Textarea
            label="Description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Graduation Target"
              value={graduationTarget}
              onChange={(e) => setGraduationTarget(e.target.value)}
            />
            <Input
              label="Experience Range"
              value={experienceRange}
              onChange={(e) => setExperienceRange(e.target.value)}
            />
            <Input
              label="Required Skills (comma-separated)"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
            />
            <Input
              label="Target Locations (comma-separated)"
              value={locationsText}
              onChange={(e) => setLocationsText(e.target.value)}
            />
            <Input
              label="Employment Interest"
              value={employmentInterest}
              onChange={(e) => setEmploymentInterest(e.target.value)}
            />
            <Input
              label="Custom Requirements"
              value={customRequirements}
              onChange={(e) => setCustomRequirements(e.target.value)}
            />
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span>Scoring Weights (must sum to 100%)</span>
              <span className={totalWeight === 100 ? 'text-emerald-600' : 'text-red-600'}>
                Total: {totalWeight}%
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <Input label="Skills %" type="number" value={wSkills} onChange={(e) => setWSkills(Number(e.target.value))} />
              <Input label="Exp %" type="number" value={wExp} onChange={(e) => setWExp(Number(e.target.value))} />
              <Input label="Edu %" type="number" value={wEdu} onChange={(e) => setWEdu(Number(e.target.value))} />
              <Input label="Loc %" type="number" value={wLoc} onChange={(e) => setWLoc(Number(e.target.value))} />
              <Input label="Interest %" type="number" value={wEmp} onChange={(e) => setWEmp(Number(e.target.value))} />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
