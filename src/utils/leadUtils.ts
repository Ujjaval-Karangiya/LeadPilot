import type { Lead, LeadPriority, LeadStatus } from '../types/domain';

/**
 * Normalizes a LinkedIn profile URL for reliable duplicate detection.
 * Strips protocol, www, query parameters, trailing slashes, and lowercases.
 */
export function normalizeLinkedinUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const path = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${path}`;
  } catch {
    return trimmed.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export interface DuplicateMatch {
  existingLead: Lead;
  matchedOn: ('linkedinUrl' | 'email' | 'phone')[];
}

/**
 * Checks if a candidate payload matches any existing non-deleted lead
 * by normalized LinkedIn URL, email, or phone.
 */
export function findDuplicateLead(
  candidate: { linkedinUrl?: string; email?: string; phone?: string },
  leads: Lead[],
  excludeLeadId?: string
): DuplicateMatch | null {
  const normUrl = candidate.linkedinUrl ? normalizeLinkedinUrl(candidate.linkedinUrl) : '';
  const normEmail = candidate.email ? normalizeEmail(candidate.email) : '';
  const normPhone = candidate.phone ? normalizePhone(candidate.phone) : '';

  for (const lead of leads) {
    if (lead.deletedAt || lead.id === excludeLeadId) continue;
    const matchedOn: ('linkedinUrl' | 'email' | 'phone')[] = [];

    if (normUrl && lead.normalizedLinkedinUrl && normUrl === lead.normalizedLinkedinUrl) {
      matchedOn.push('linkedinUrl');
    }
    if (normEmail && lead.email && normEmail === normalizeEmail(lead.email)) {
      matchedOn.push('email');
    }
    if (normPhone && normPhone.length >= 7 && lead.phone && normPhone === normalizePhone(lead.phone)) {
      matchedOn.push('phone');
    }

    if (matchedOn.length > 0) {
      return { existingLead: lead, matchedOn };
    }
  }
  return null;
}

/**
 * Generates a deterministic hash for duplicate message recording prevention
 * using normalized content, lead ID, message type, and communication event.
 */
export function computeMessageHash(
  leadId: string,
  messageType: string,
  communicationEvent: string,
  content: string
): string {
  const normalized = `${leadId}::${messageType}::${communicationEvent}::${content
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')}`;
  let hash = 5381;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 33) ^ normalized.charCodeAt(i);
  }
  return `msg_${(hash >>> 0).toString(16)}`;
}

export function getStatusBadgeVariant(
  status: LeadStatus
): 'default' | 'blue' | 'green' | 'amber' | 'red' | 'slate' | 'indigo' {
  switch (status) {
    case 'Qualified':
    case 'Converted':
    case 'Interested':
      return 'green';
    case 'Request Sent':
    case 'Connected':
    case 'Call Scheduled':
      return 'blue';
    case 'Reviewing':
    case 'To Respond':
      return 'amber';
    case 'Not Qualified':
    case 'Not Interested':
      return 'red';
    case 'Archived':
      return 'slate';
    case 'New':
    default:
      return 'indigo';
  }
}

export function getPriorityBadgeVariant(
  priority: LeadPriority
): 'default' | 'blue' | 'green' | 'amber' | 'red' | 'slate' {
  switch (priority) {
    case 'Urgent':
      return 'red';
    case 'High':
      return 'amber';
    case 'Medium':
      return 'blue';
    case 'Low':
    default:
      return 'slate';
  }
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(baseIso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}
