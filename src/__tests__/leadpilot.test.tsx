import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';
import {
  computeMessageHash,
  findDuplicateLead,
  normalizeLinkedinUrl,
} from '../utils/leadUtils';
import { evaluateLeadQualification } from '../utils/qualificationEngine';
import { generateOutreachMessage } from '../utils/messageEngine';
import { createFollowUpSequenceForLead, refreshFollowUpStatuses } from '../utils/followupEngine';
import { parseCsv, serializeLeadsToCsv } from '../utils/csvUtils';
import { INITIAL_CAMPAIGNS, INITIAL_KNOWLEDGE, INITIAL_LEADS } from '../data/seedData';
import type { Lead } from '../types/domain';

describe('LeadPilot AI Core Logic', () => {
  it('normalizes LinkedIn URLs and detects duplicates by URL, email, or phone', () => {
    expect(normalizeLinkedinUrl('https://www.linkedin.com/in/Maya-Patel-Sample/?trk=123')).toBe(
      'linkedin.com/in/maya-patel-sample'
    );

    const dupByUrl = findDuplicateLead(
      { linkedinUrl: 'http://linkedin.com/in/maya-patel-sample/' },
      INITIAL_LEADS
    );
    expect(dupByUrl?.existingLead.id).toBe('lead_1');
    expect(dupByUrl?.matchedOn).toContain('linkedinUrl');

    const dupByEmail = findDuplicateLead(
      { email: 'MAYA.PATEL.SAMPLE@EXAMPLE.COM' },
      INITIAL_LEADS
    );
    expect(dupByEmail?.existingLead.id).toBe('lead_1');
    expect(dupByEmail?.matchedOn).toContain('email');

    const dupByPhone = findDuplicateLead({ phone: '+1 (206) 555-0148' }, INITIAL_LEADS);
    expect(dupByPhone?.existingLead.id).toBe('lead_3');
    expect(dupByPhone?.matchedOn).toContain('phone');
  });

  it('evaluates qualification scores without inventing missing data', () => {
    const campaign = INITIAL_CAMPAIGNS[0];
    const incompleteLead: Lead = {
      ...INITIAL_LEADS[0],
      id: 'lead_incomplete',
      technicalSkills: [],
      experienceYears: null,
      education: '',
      graduationMonthYear: '',
      location: '',
      employmentInterest: 'Unknown',
    };

    const result = evaluateLeadQualification(incompleteLead, campaign, 'Tester');
    expect(result.overallScore).toBe(0);
    expect(result.category).toBe('Insufficient Information');
    expect(result.dimensions.skills.score).toBeNull();
    expect(result.dimensions.skills.status).toBe('Unknown');
    expect(result.missingInformation.length).toBeGreaterThanOrEqual(4);
  });

  it('flags unknown candidate questions when not covered in verified Knowledge Base', () => {
    const res = generateOutreachMessage({
      lead: INITIAL_LEADS[0],
      campaign: INITIAL_CAMPAIGNS[0],
      messageType: 'General response',
      tone: 'Professional',
      knowledgeDocs: INITIAL_KNOWLEDGE,
      candidateQuestion: 'What is your exact tuition refund policy and visa sponsorship guarantee?',
    });

    expect(res.unknownQuestionDetected).toBe(true);
    expect(res.content).toContain('I need an approved explanation before answering this question.');
  });

  it('computes deterministic message hashes for duplicate send prevention', () => {
    const h1 = computeMessageHash('lead_1', 'Day 1 follow-up', 'manual_outreach', 'Hello   Maya!');
    const h2 = computeMessageHash('lead_1', 'Day 1 follow-up', 'manual_outreach', ' hello maya! ');
    expect(h1).toBe(h2);
  });

  it('creates Day 0/1/7/29 follow-up sequences, excludes starred leads, and expires at Day 30', () => {
    const startIso = new Date('2026-01-01T10:00:00.000Z').toISOString();
    const { sequence, followUps } = createFollowUpSequenceForLead('lead_1', 'cmp_1', startIso);

    expect(followUps.map((f) => f.stepDay)).toEqual([0, 1, 7, 29]);

    // Starred lead exclusion
    const starredRes = refreshFollowUpStatuses(
      [sequence],
      followUps,
      new Set(['lead_1']),
      '2026-01-02T10:00:00.000Z'
    );
    expect(starredRes.sequences[0].status).toBe('Paused');

    // Day 30 expiry
    const expiredRes = refreshFollowUpStatuses(
      [sequence],
      followUps,
      new Set(),
      '2026-02-05T10:00:00.000Z'
    );
    expect(expiredRes.sequences[0].status).toBe('Expired');
    expect(expiredRes.followUps.every((f) => f.status === 'Expired')).toBe(true);
  });

  it('parses and serializes CSV files accurately', () => {
    const csv = serializeLeadsToCsv([INITIAL_LEADS[0]], ['fullName', 'location', 'technicalSkills']);
    const parsed = parseCsv(csv);
    expect(parsed.headers).toEqual(['fullName', 'location', 'technicalSkills']);
    expect(parsed.rows[0][0]).toBe('Maya Patel (Sample)');
  });
});

describe('LeadPilot AI UI & Navigation', () => {
  it('renders the Dashboard (or Sign In -> Demo preview) and navigates between main workspace pages', async () => {
    render(<App />);
    const demoBtn = await screen
      .findByRole('button', { name: /Preview Demo Mode without signing in/i })
      .catch(() => null);
    if (demoBtn) {
      fireEvent.click(demoBtn);
    }

    expect(await screen.findByText('BDE Productivity Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Total Leads')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Leads' }));
    expect(screen.getByText('Maya Patel (Sample)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Knowledge Base/i }));
    expect(screen.getByText(/Unknown Question Learning Queue/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Analytics' }));
    expect(screen.getByText('Analytics & Conversion Metrics')).toBeInTheDocument();
  });
});
