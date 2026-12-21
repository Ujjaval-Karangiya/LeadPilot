import type { FollowUp, FollowUpSequence } from '../types/domain';
import { addDaysIso } from './leadUtils';

const STEP_CONFIG: { day: 0 | 1 | 7 | 29 | 30; title: string; messageType: FollowUp['suggestedMessageType'] }[] = [
  { day: 0, title: 'Day 0 — Initial Contact', messageType: 'Connection request note' },
  { day: 1, title: 'Day 1 — First Follow-up', messageType: 'Day 1 follow-up' },
  { day: 7, title: 'Day 7 — Second Follow-up', messageType: 'Day 7 follow-up' },
  { day: 29, title: 'Day 29 — Final Follow-up', messageType: 'Day 29 follow-up' },
];

/**
 * Creates an independent Day 0, Day 1, Day 7, Day 29 follow-up sequence
 * with Day 30 automatic expiry for a single lead.
 */
export function createFollowUpSequenceForLead(
  leadId: string,
  campaignId: string,
  startIso = new Date().toISOString()
): { sequence: FollowUpSequence; followUps: FollowUp[] } {
  const sequenceId = `seq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const expiresAt = addDaysIso(startIso, 30);

  const sequence: FollowUpSequence = {
    id: sequenceId,
    leadId,
    campaignId,
    status: 'Active',
    startedAt: startIso,
    expiresAt,
    updatedAt: startIso,
  };

  const followUps: FollowUp[] = STEP_CONFIG.map((step) => ({
    id: `fu_${sequenceId}_d${step.day}`,
    sequenceId,
    leadId,
    campaignId,
    stepDay: step.day,
    title: step.title,
    suggestedMessageType: step.messageType,
    dueDate: addDaysIso(startIso, step.day),
    status: step.day === 0 ? 'Due' : 'Pending',
    createdAt: startIso,
    updatedAt: startIso,
  }));

  return { sequence, followUps };
}

/**
 * Evaluates whether a follow-up is currently due, expired, or excluded.
 */
export function refreshFollowUpStatuses(
  sequences: FollowUpSequence[],
  followUps: FollowUp[],
  starredLeadIds: Set<string>,
  nowIso = new Date().toISOString()
): { sequences: FollowUpSequence[]; followUps: FollowUp[] } {
  const nowMs = new Date(nowIso).getTime();

  const updatedSequences = sequences.map((seq) => {
    if (starredLeadIds.has(seq.leadId) && seq.status === 'Active') {
      return {
        ...seq,
        status: 'Paused' as const,
        pauseReason: 'Starred lead excluded from automated follow-ups',
        updatedAt: nowIso,
      };
    }
    if (seq.status === 'Active' && new Date(seq.expiresAt).getTime() <= nowMs) {
      return {
        ...seq,
        status: 'Expired' as const,
        pauseReason: '30-day sequence expired',
        updatedAt: nowIso,
      };
    }
    return seq;
  });

  const seqMap = new Map(updatedSequences.map((s) => [s.id, s]));

  const updatedFollowUps = followUps.map((fu) => {
    const seq = seqMap.get(fu.sequenceId);
    if (!seq) return fu;

    if (seq.status === 'Expired' && (fu.status === 'Pending' || fu.status === 'Due' || fu.status === 'Snoozed')) {
      return { ...fu, status: 'Expired' as const, updatedAt: nowIso };
    }
    if (seq.status === 'Stopped' && (fu.status === 'Pending' || fu.status === 'Due' || fu.status === 'Snoozed')) {
      return { ...fu, status: 'Cancelled' as const, updatedAt: nowIso };
    }
    if (
      seq.status === 'Active' &&
      fu.status === 'Pending' &&
      new Date(fu.dueDate).getTime() <= nowMs
    ) {
      return { ...fu, status: 'Due' as const, updatedAt: nowIso };
    }
    if (
      seq.status === 'Active' &&
      fu.status === 'Snoozed' &&
      fu.snoozedUntil &&
      new Date(fu.snoozedUntil).getTime() <= nowMs
    ) {
      return { ...fu, status: 'Due' as const, updatedAt: nowIso };
    }
    return fu;
  });

  return { sequences: updatedSequences, followUps: updatedFollowUps };
}
