import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { Lead, LeadPriority, LeadStatus } from '../../types/domain';
import { useLeadPilot } from '../../store/useLeadPilotStore';
import { Modal } from '../ui/Modal';
import { Input, Select, Textarea } from '../ui/FormControls';
import { Button } from '../ui/Button';
import type { DuplicateMatch } from '../../utils/leadUtils';

const LEAD_STATUSES: LeadStatus[] = [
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

const PRIORITIES: LeadPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  editingLead?: Lead | null;
}

export const LeadFormModal: React.FC<LeadFormModalProps> = ({ open, onClose, editingLead }) => {
  const { campaigns, activeCampaignId, user, addLead, updateLead, setCurrentPage } = useLeadPilot();

  const [fullName, setFullName] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [currentTitle, setCurrentTitle] = useState('');
  const [currentCompany, setCurrentCompany] = useState('');
  const [location, setLocation] = useState('');
  const [education, setEducation] = useState('');
  const [graduationMonthYear, setGraduationMonthYear] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [employmentInterest, setEmploymentInterest] = useState('Unknown');
  const [workAuthorization, setWorkAuthorization] = useState('Unknown');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('Sales Navigator');
  const [campaignId, setCampaignId] = useState(activeCampaignId);
  const [status, setStatus] = useState<LeadStatus>('New');
  const [priority, setPriority] = useState<LeadPriority>('Medium');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [duplicate, setDuplicate] = useState<DuplicateMatch | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setDuplicate(null);
    if (editingLead) {
      setFullName(editingLead.fullName);
      setLinkedinUrl(editingLead.linkedinUrl);
      setCurrentTitle(editingLead.currentTitle);
      setCurrentCompany(editingLead.currentCompany);
      setLocation(editingLead.location);
      setEducation(editingLead.education);
      setGraduationMonthYear(editingLead.graduationMonthYear);
      setExperienceYears(
        editingLead.experienceYears !== null && editingLead.experienceYears !== undefined
          ? String(editingLead.experienceYears)
          : ''
      );
      setSkillsText(editingLead.technicalSkills.join(', '));
      setEmploymentInterest(editingLead.employmentInterest);
      setWorkAuthorization(editingLead.workAuthorization);
      setEmail(editingLead.email);
      setPhone(editingLead.phone);
      setSource(editingLead.source);
      setCampaignId(editingLead.campaignId);
      setStatus(editingLead.status);
      setPriority(editingLead.priority);
      setNotes(editingLead.notes);
    } else {
      setFullName('');
      setLinkedinUrl('');
      setCurrentTitle('');
      setCurrentCompany('');
      setLocation('');
      setEducation('');
      setGraduationMonthYear('');
      setExperienceYears('');
      setSkillsText('');
      setEmploymentInterest('Unknown');
      setWorkAuthorization('Unknown');
      setEmail('');
      setPhone('');
      setSource('Sales Navigator');
      setCampaignId(activeCampaignId || campaigns[0]?.id || '');
      setStatus('New');
      setPriority('Medium');
      setNotes('');
    }
  }, [open, editingLead, activeCampaignId, campaigns]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg('Full name is required.');
      return;
    }

    const parsedExp = experienceYears.trim() === '' ? null : Number(experienceYears);
    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      fullName: fullName.trim(),
      linkedinUrl: linkedinUrl.trim(),
      currentTitle: currentTitle.trim(),
      currentCompany: currentCompany.trim(),
      location: location.trim(),
      education: education.trim(),
      graduationMonthYear: graduationMonthYear.trim(),
      experienceYears: parsedExp !== null && !Number.isNaN(parsedExp) ? parsedExp : null,
      experienceSummary: editingLead?.experienceSummary || '',
      technicalSkills: skills,
      employmentInterest: employmentInterest.trim() || 'Unknown',
      workAuthorization: workAuthorization.trim() || 'Unknown',
      email: email.trim(),
      phone: phone.trim(),
      source: source.trim() || 'Manual Entry',
      assignedUser: editingLead?.assignedUser || user.fullName,
      campaignId,
      status,
      priority,
      starred: editingLead?.starred ?? false,
      notes: notes.trim(),
    };

    if (editingLead) {
      const res = updateLead(editingLead.id, payload);
      if (!res.ok) {
        setDuplicate(res.duplicate);
        return;
      }
      onClose();
    } else {
      const res = addLead(payload);
      if (!res.ok) {
        setDuplicate(res.duplicate);
        return;
      }
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingLead ? 'Edit Lead' : 'Add New Lead'}
      subtitle="Enter only authorized candidate information. Fictional sample records recommended during testing."
      maxWidth="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="lead-form">
            {editingLead ? 'Save Changes' : 'Create Lead'}
          </Button>
        </>
      }
    >
      <form id="lead-form" onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        {duplicate && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 space-y-2">
            <div className="flex items-start gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Duplicate lead detected (matched on {duplicate.matchedOn.join(', ')})
                </p>
                <p className="mt-0.5">
                  Existing record: <strong>{duplicate.existingLead.fullName}</strong> (
                  {duplicate.existingLead.status})
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  onClose();
                  setCurrentPage('lead-details', duplicate.existingLead.id);
                }}
              >
                Open Existing Lead
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Full Name *"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g., Maya Patel (Sample)"
            required
          />
          <Input
            label="LinkedIn Profile URL"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="https://linkedin.com/in/..."
          />
          <Input
            label="Current Job Title"
            value={currentTitle}
            onChange={(e) => setCurrentTitle(e.target.value)}
            placeholder="Software Developer"
          />
          <Input
            label="Current Company"
            value={currentCompany}
            onChange={(e) => setCurrentCompany(e.target.value)}
            placeholder="Company name"
          />
          <Input
            label="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Austin, TX, USA"
          />
          <Input
            label="Education"
            value={education}
            onChange={(e) => setEducation(e.target.value)}
            placeholder="B.S. Computer Science"
          />
          <Input
            label="Graduation Month & Year"
            value={graduationMonthYear}
            onChange={(e) => setGraduationMonthYear(e.target.value)}
            placeholder="May 2026"
          />
          <Input
            label="Experience (Years)"
            type="number"
            step="0.5"
            min="0"
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
            placeholder="e.g., 1"
          />
          <Input
            label="Technical Skills (comma-separated)"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder=".NET, React, Angular, Java"
          />
          <Input
            label="Employment Interest"
            value={employmentInterest}
            onChange={(e) => setEmploymentInterest(e.target.value)}
            placeholder="Full-time / Unknown"
          />
          <Input
            label="Work Authorization (if verified)"
            value={workAuthorization}
            onChange={(e) => setWorkAuthorization(e.target.value)}
            placeholder="Unknown"
          />
          <Input
            label="Source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Sales Navigator"
          />
          <Input
            label="Email (if legitimately obtained)"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />
          <Input
            label="Phone (if legitimately obtained)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1-..."
          />
          <Select
            label="Campaign"
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
            options={campaigns.map((c) => ({ value: c.id, label: c.name }))}
          />
          <div className="grid grid-cols-2 gap-2">
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as LeadStatus)}
              options={LEAD_STATUSES.map((s) => ({ value: s, label: s }))}
            />
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as LeadPriority)}
              options={PRIORITIES.map((p) => ({ value: p, label: p }))}
            />
          </div>
        </div>

        <Textarea
          label="Notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Manual profile review notes..."
        />
      </form>
    </Modal>
  );
};
