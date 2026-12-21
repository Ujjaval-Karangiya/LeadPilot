import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  ActivityEvent,
  ActivityEventType,
  AppNotification,
  Campaign,
  ExportLog,
  FollowUp,
  FollowUpSequence,
  KnowledgeDocument,
  Lead,
  LeadStatus,
  MessageRecord,
  NavPage,
  QualificationResult,
  UnknownQuestion,
  UserProfile,
} from '../types/domain';
import type { ToastItem } from '../components/ui/Feedback';
import {
  INITIAL_ACTIVITIES,
  INITIAL_CAMPAIGNS,
  INITIAL_FOLLOWUPS,
  INITIAL_KNOWLEDGE,
  INITIAL_LEADS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_QUALIFICATIONS,
  INITIAL_SEQUENCES,
  INITIAL_UNKNOWN_QUESTIONS,
  INITIAL_USER,
} from '../data/seedData';
import {
  computeMessageHash,
  findDuplicateLead,
  normalizeLinkedinUrl,
  type DuplicateMatch,
} from '../utils/leadUtils';
import { evaluateLeadQualification } from '../utils/qualificationEngine';
import { createFollowUpSequenceForLead, refreshFollowUpStatuses } from '../utils/followupEngine';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface PersistedState {
  user: UserProfile;
  campaigns: Campaign[];
  leads: Lead[];
  qualifications: QualificationResult[];
  messages: MessageRecord[];
  sequences: FollowUpSequence[];
  followUps: FollowUp[];
  knowledgeDocs: KnowledgeDocument[];
  unknownQuestions: UnknownQuestion[];
  activities: ActivityEvent[];
  exportLogs: ExportLog[];
  notifications: AppNotification[];
  activeCampaignId: string;
}

const STORAGE_KEY_PREFIX = 'leadpilot_ai_state_v1';

function getStorageKey(userId: string | null) {
  return `${STORAGE_KEY_PREFIX}_${userId || 'demo'}`;
}

function createEmptyUserWorkspace(userId: string, email: string, fullName?: string): PersistedState {
  const displayName = fullName || email.split('@')[0] || 'BDE User';
  const starterCampaign: Campaign = {
    ...INITIAL_CAMPAIGNS[0],
    id: `cmp_${userId.slice(0, 8)}_1`,
    assignedUsers: [displayName],
  };
  return {
    user: {
      ...INITIAL_USER,
      id: userId,
      fullName: displayName,
      email,
      teamName: `${displayName}'s Workspace`,
    },
    campaigns: [starterCampaign],
    leads: [],
    qualifications: [],
    messages: [],
    sequences: [],
    followUps: [],
    knowledgeDocs: INITIAL_KNOWLEDGE,
    unknownQuestions: [],
    activities: [],
    exportLogs: [],
    notifications: [],
    activeCampaignId: starterCampaign.id,
  };
}

function loadStateForUser(userId: string | null, email?: string | null, fullName?: string): PersistedState {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.leads) && Array.isArray(parsed.campaigns)) {
        const starredSet = new Set(parsed.leads.filter((l) => l.starred).map((l) => l.id));
        const refreshed = refreshFollowUpStatuses(parsed.sequences, parsed.followUps, starredSet);
        return { ...parsed, sequences: refreshed.sequences, followUps: refreshed.followUps };
      }
    }
  } catch {
    // fallback
  }

  if (userId && email) {
    return createEmptyUserWorkspace(userId, email, fullName);
  }

  const starredSet = new Set(INITIAL_LEADS.filter((l) => l.starred).map((l) => l.id));
  const refreshed = refreshFollowUpStatuses(INITIAL_SEQUENCES, INITIAL_FOLLOWUPS, starredSet);
  return {
    user: INITIAL_USER,
    campaigns: INITIAL_CAMPAIGNS,
    leads: INITIAL_LEADS,
    qualifications: INITIAL_QUALIFICATIONS,
    messages: INITIAL_MESSAGES,
    sequences: refreshed.sequences,
    followUps: refreshed.followUps,
    knowledgeDocs: INITIAL_KNOWLEDGE,
    unknownQuestions: INITIAL_UNKNOWN_QUESTIONS,
    activities: INITIAL_ACTIVITIES,
    exportLogs: [],
    notifications: INITIAL_NOTIFICATIONS,
    activeCampaignId: INITIAL_CAMPAIGNS[0]?.id || '',
  };
}

export interface LeadPilotContextValue extends PersistedState {
  currentPage: NavPage;
  selectedLeadId: string | null;
  globalSearch: string;
  isOnline: boolean;
  isQuickAddOpen: boolean;
  toasts: ToastItem[];
  supabaseConnected: boolean;
  authEmail: string | null;
  authUserId: string | null;
  authLoading: boolean;
  setCurrentPage: (page: NavPage, leadId?: string | null) => void;
  setGlobalSearch: (q: string) => void;
  setActiveCampaignId: (id: string) => void;
  setQuickAddOpen: (open: boolean) => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  logActivity: (
    eventType: ActivityEventType,
    description: string,
    leadId?: string,
    metadata?: Record<string, unknown>
  ) => void;

  // Leads
  addLead: (
    payload: Omit<Lead, 'id' | 'normalizedLinkedinUrl' | 'createdAt' | 'updatedAt'>
  ) => { ok: true; lead: Lead } | { ok: false; duplicate: DuplicateMatch };
  updateLead: (id: string, patch: Partial<Lead>) => { ok: true } | { ok: false; duplicate: DuplicateMatch };
  deleteLead: (id: string) => void;
  toggleLeadStar: (id: string) => void;
  bulkUpdateLeads: (ids: string[], patch: Partial<Lead>) => void;

  // Campaigns
  addCampaign: (c: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>) => Campaign;
  updateCampaign: (id: string, patch: Partial<Campaign>) => void;

  // Qualification
  runQualification: (leadId: string, campaignId?: string) => QualificationResult | null;
  overrideQualification: (qualId: string, newScore: number, reason: string) => void;

  // Messages
  saveMessage: (
    payload: Omit<MessageRecord, 'id' | 'messageHash' | 'createdAt' | 'updatedAt'>
  ) => { ok: true; record: MessageRecord } | { ok: false; reason: string };
  updateMessageStatus: (id: string, status: MessageRecord['status'], replyNotes?: string) => void;
  recordCandidateReply: (leadId: string, replyNotes: string) => void;

  // Follow-ups
  startFollowUpSequence: (leadId: string, campaignId: string) => void;
  completeFollowUp: (id: string, notes?: string) => void;
  snoozeFollowUp: (id: string, days: number) => void;
  skipFollowUp: (id: string) => void;

  // Knowledge & Unknown Questions
  addKnowledgeDoc: (doc: Omit<KnowledgeDocument, 'id' | 'version' | 'createdAt' | 'updatedAt'>) => void;
  updateKnowledgeDoc: (id: string, patch: Partial<KnowledgeDocument>) => void;
  flagUnknownQuestion: (q: Omit<UnknownQuestion, 'id' | 'status' | 'createdAt'>) => void;
  approveUnknownQuestion: (id: string, approvedAnswer: string, category?: KnowledgeDocument['category']) => void;
  dismissUnknownQuestion: (id: string) => void;

  // CSV & Exports
  recordExport: (filterSummary: string, recordCount: number, columns: string[]) => void;

  // Settings & Demo Reset
  updateUserProfile: (patch: Partial<UserProfile>) => void;
  resetDemoData: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ ok: boolean; error?: string; needsEmailConfirm?: boolean }>;
  signOut: () => Promise<void>;
}

const LeadPilotContext = createContext<LeadPilotContextValue | null>(null);

export const LeadPilotProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(Boolean(supabase));
  const [state, setState] = useState<PersistedState>(() => loadStateForUser(null));

  const [currentPage, setPage] = useState<NavPage>('dashboard');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isQuickAddOpen, setQuickAddOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    if (authLoading) return;
    try {
      localStorage.setItem(getStorageKey(authUserId), JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, authUserId, authLoading]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    const applySession = (session: { user: { id: string; email?: string; user_metadata?: Record<string, string> } } | null) => {
      const uid = session?.user?.id ?? null;
      const email = session?.user?.email ?? null;
      const metaName = session?.user?.user_metadata?.full_name;
      setAuthUserId(uid);
      setAuthEmail(email);
      setState(loadStateForUser(uid, email, metaName));
      setPage('dashboard');
      setSelectedLeadId(null);
      setAuthLoading(false);
    };

    supabase.auth.getSession().then(({ data }) => {
      applySession(data.session as never);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session as never);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const addToast = (toast: Omit<ToastItem, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setCurrentPage = (page: NavPage, leadId?: string | null) => {
    setPage(page);
    if (leadId !== undefined) setSelectedLeadId(leadId);
  };

  const makeActivity = (
    eventType: ActivityEventType,
    description: string,
    leadId?: string,
    metadata?: Record<string, unknown>
  ): ActivityEvent => ({
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    leadId,
    userId: state.user.id,
    userName: state.user.fullName,
    eventType,
    description,
    metadata,
    createdAt: new Date().toISOString(),
  });

  const logActivity = (
    eventType: ActivityEventType,
    description: string,
    leadId?: string,
    metadata?: Record<string, unknown>
  ) => {
    setState((prev) => ({
      ...prev,
      activities: [makeActivity(eventType, description, leadId, metadata), ...prev.activities],
    }));
  };

  const addLead: LeadPilotContextValue['addLead'] = (payload) => {
    const duplicate = findDuplicateLead(
      { linkedinUrl: payload.linkedinUrl, email: payload.email, phone: payload.phone },
      state.leads
    );
    if (duplicate) {
      return { ok: false, duplicate };
    }
    const nowIso = new Date().toISOString();
    const newLead: Lead = {
      ...payload,
      id: `lead_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      normalizedLinkedinUrl: normalizeLinkedinUrl(payload.linkedinUrl),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const act = makeActivity('lead_created', `Added lead ${newLead.fullName}.`, newLead.id);
    setState((prev) => ({
      ...prev,
      leads: [newLead, ...prev.leads],
      activities: [act, ...prev.activities],
    }));
    addToast({ title: 'Lead added', description: newLead.fullName, type: 'success' });
    return { ok: true, lead: newLead };
  };

  const updateLead: LeadPilotContextValue['updateLead'] = (id, patch) => {
    const existing = state.leads.find((l) => l.id === id);
    if (!existing) return { ok: true };

    if (patch.linkedinUrl || patch.email || patch.phone) {
      const duplicate = findDuplicateLead(
        {
          linkedinUrl: patch.linkedinUrl ?? existing.linkedinUrl,
          email: patch.email ?? existing.email,
          phone: patch.phone ?? existing.phone,
        },
        state.leads,
        id
      );
      if (duplicate) return { ok: false, duplicate };
    }

    const nowIso = new Date().toISOString();
    const nextStatus = patch.status;
    const statusChanged = nextStatus && nextStatus !== existing.status;

    setState((prev) => {
      const updatedLeads = prev.leads.map((l) => {
        if (l.id !== id) return l;
        return {
          ...l,
          ...patch,
          normalizedLinkedinUrl: patch.linkedinUrl
            ? normalizeLinkedinUrl(patch.linkedinUrl)
            : l.normalizedLinkedinUrl,
          updatedAt: nowIso,
        };
      });

      // Stop follow-up sequence if candidate is marked Not Interested
      let updatedSequences = prev.sequences;
      let updatedFollowUps = prev.followUps;
      if (nextStatus === 'Not Interested') {
        updatedSequences = prev.sequences.map((s) =>
          s.leadId === id && s.status === 'Active'
            ? { ...s, status: 'Stopped' as const, pauseReason: 'Candidate marked Not Interested', updatedAt: nowIso }
            : s
        );
        const starredSet = new Set(updatedLeads.filter((l) => l.starred).map((l) => l.id));
        const refreshed = refreshFollowUpStatuses(updatedSequences, prev.followUps, starredSet, nowIso);
        updatedSequences = refreshed.sequences;
        updatedFollowUps = refreshed.followUps;
      }

      const acts: ActivityEvent[] = [];
      if (statusChanged) {
        acts.push(
          makeActivity(
            nextStatus === 'Call Scheduled' ? 'call_scheduled' : nextStatus === 'Archived' ? 'lead_archived' : 'status_changed',
            `Changed ${existing.fullName} status from ${existing.status} to ${nextStatus}.`,
            id
          )
        );
      } else {
        acts.push(makeActivity('lead_edited', `Updated profile details for ${existing.fullName}.`, id));
      }

      return {
        ...prev,
        leads: updatedLeads,
        sequences: updatedSequences,
        followUps: updatedFollowUps,
        activities: [...acts, ...prev.activities],
      };
    });
    return { ok: true };
  };

  const deleteLead = (id: string) => {
    const existing = state.leads.find((l) => l.id === id);
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === id ? { ...l, deletedAt: nowIso, updatedAt: nowIso } : l)),
      activities: existing
        ? [makeActivity('lead_archived', `Soft-deleted lead ${existing.fullName}.`, id), ...prev.activities]
        : prev.activities,
    }));
    addToast({ title: 'Lead removed', type: 'info' });
  };

  const toggleLeadStar = (id: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const target = prev.leads.find((l) => l.id === id);
      if (!target) return prev;
      const nextStar = !target.starred;
      const updatedLeads = prev.leads.map((l) =>
        l.id === id ? { ...l, starred: nextStar, updatedAt: nowIso } : l
      );
      const starredSet = new Set(updatedLeads.filter((l) => l.starred).map((l) => l.id));
      const refreshed = refreshFollowUpStatuses(prev.sequences, prev.followUps, starredSet, nowIso);
      return {
        ...prev,
        leads: updatedLeads,
        sequences: refreshed.sequences,
        followUps: refreshed.followUps,
        activities: [
          makeActivity(
            'lead_starred',
            `${nextStar ? 'Starred' : 'Unstarred'} ${target.fullName}${nextStar ? ' (excluded from follow-ups)' : ''}.`,
            id
          ),
          ...prev.activities,
        ],
      };
    });
  };

  const bulkUpdateLeads = (ids: string[], patch: Partial<Lead>) => {
    const nowIso = new Date().toISOString();
    const idSet = new Set(ids);
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (idSet.has(l.id) ? { ...l, ...patch, updatedAt: nowIso } : l)),
      activities: [
        makeActivity('lead_edited', `Bulk updated ${ids.length} lead(s).`),
        ...prev.activities,
      ],
    }));
    addToast({ title: `Updated ${ids.length} lead(s)`, type: 'success' });
  };

  const addCampaign: LeadPilotContextValue['addCampaign'] = (c) => {
    const nowIso = new Date().toISOString();
    const created: Campaign = {
      ...c,
      id: `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setState((prev) => ({
      ...prev,
      campaigns: [created, ...prev.campaigns],
      activeCampaignId: created.id,
    }));
    addToast({ title: 'Campaign created', description: created.name, type: 'success' });
    return created;
  };

  const updateCampaign: LeadPilotContextValue['updateCampaign'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
      ),
    }));
  };

  const runQualification: LeadPilotContextValue['runQualification'] = (leadId, campaignId) => {
    const lead = state.leads.find((l) => l.id === leadId);
    const campaign = state.campaigns.find((c) => c.id === (campaignId || lead?.campaignId));
    if (!lead || !campaign) return null;

    const result = evaluateLeadQualification(lead, campaign, state.user.fullName);
    setState((prev) => ({
      ...prev,
      qualifications: [result, ...prev.qualifications],
      activities: [
        makeActivity(
          'ai_evaluation_generated',
          `Evaluated ${lead.fullName} for "${campaign.name}": ${result.overallScore}/100 (${result.category}).`,
          lead.id
        ),
        ...prev.activities,
      ],
    }));
    addToast({
      title: 'Qualification complete',
      description: `${lead.fullName}: ${result.overallScore}/100 (${result.category})`,
      type: 'success',
    });
    return result;
  };

  const overrideQualification: LeadPilotContextValue['overrideQualification'] = (
    qualId,
    newScore,
    reason
  ) => {
    setState((prev) => {
      const target = prev.qualifications.find((q) => q.id === qualId);
      if (!target) return prev;
      const clamped = Math.min(100, Math.max(0, newScore));
      const category =
        clamped >= 85
          ? 'Excellent Match'
          : clamped >= 70
            ? 'Good Match'
            : clamped >= 50
              ? 'Partial Match'
              : 'Low Match';
      return {
        ...prev,
        qualifications: prev.qualifications.map((q) =>
          q.id === qualId
            ? {
                ...q,
                overallScore: clamped,
                category,
                isManualOverride: true,
                overrideReason: reason,
              }
            : q
        ),
        activities: [
          makeActivity(
            'lead_qualified',
            `Manual qualification override to ${clamped}/100. Reason: ${reason}`,
            target.leadId
          ),
          ...prev.activities,
        ],
      };
    });
    addToast({ title: 'Manual override saved', type: 'info' });
  };

  const saveMessage: LeadPilotContextValue['saveMessage'] = (payload) => {
    const hash = computeMessageHash(
      payload.leadId,
      payload.messageType,
      payload.communicationEvent,
      payload.content
    );
    const duplicate = state.messages.find(
      (m) => m.messageHash === hash && m.status === 'Manually Sent' && payload.status === 'Manually Sent'
    );
    if (duplicate) {
      return {
        ok: false,
        reason: 'This exact message was already recorded as manually sent for this lead and event.',
      };
    }

    const nowIso = new Date().toISOString();
    const record: MessageRecord = {
      ...payload,
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      messageHash: hash,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const lead = state.leads.find((l) => l.id === payload.leadId);
    const actType: ActivityEventType =
      payload.status === 'Manually Sent'
        ? 'message_manually_sent'
        : payload.status === 'Approved'
          ? 'message_approved'
          : 'message_drafted';

    setState((prev) => ({
      ...prev,
      messages: [record, ...prev.messages],
      activities: [
        makeActivity(
          actType,
          `${payload.status}: ${payload.messageType} for ${lead?.fullName || payload.leadId}.`,
          payload.leadId
        ),
        ...prev.activities,
      ],
    }));

    return { ok: true, record };
  };

  const updateMessageStatus: LeadPilotContextValue['updateMessageStatus'] = (
    id,
    status,
    replyNotes
  ) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const target = prev.messages.find((m) => m.id === id);
      if (!target) return prev;

      if (status === 'Manually Sent') {
        const dup = prev.messages.find(
          (m) => m.id !== id && m.messageHash === target.messageHash && m.status === 'Manually Sent'
        );
        if (dup) {
          addToast({
            title: 'Duplicate send prevented',
            description: 'An identical message was already recorded as sent.',
            type: 'warning',
          });
          return prev;
        }
      }

      const lead = prev.leads.find((l) => l.id === target.leadId);
      return {
        ...prev,
        messages: prev.messages.map((m) =>
          m.id === id
            ? {
                ...m,
                status,
                approvedBy: status === 'Approved' || status === 'Manually Sent' ? prev.user.fullName : m.approvedBy,
                approvedAt: status === 'Approved' ? nowIso : m.approvedAt,
                sentAt: status === 'Manually Sent' ? nowIso : m.sentAt,
                replyNotes: replyNotes ?? m.replyNotes,
                updatedAt: nowIso,
              }
            : m
        ),
        activities: [
          makeActivity(
            status === 'Manually Sent' ? 'message_manually_sent' : 'message_approved',
            `Marked "${target.messageType}" as ${status} for ${lead?.fullName || target.leadId}.`,
            target.leadId
          ),
          ...prev.activities,
        ],
      };
    });
  };

  const recordCandidateReply = (leadId: string, replyNotes: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const lead = prev.leads.find((l) => l.id === leadId);
      const latestMsg = prev.messages.find((m) => m.leadId === leadId);
      const updatedMessages = latestMsg
        ? prev.messages.map((m) =>
            m.id === latestMsg.id
              ? { ...m, replyReceived: true, replyNotes, updatedAt: nowIso }
              : m
          )
        : prev.messages;

      // Pause active follow-up sequence when candidate replies
      const updatedSequences = prev.sequences.map((s) =>
        s.leadId === leadId && s.status === 'Active'
          ? {
              ...s,
              status: 'Paused' as const,
              pauseReason: 'Candidate replied — follow-up sequence paused',
              updatedAt: nowIso,
            }
          : s
      );

      const updatedLeads = prev.leads.map((l) =>
        l.id === leadId
          ? { ...l, status: 'To Respond' as LeadStatus, updatedAt: nowIso }
          : l
      );

      return {
        ...prev,
        leads: updatedLeads,
        messages: updatedMessages,
        sequences: updatedSequences,
        activities: [
          makeActivity(
            'candidate_response_recorded',
            `Recorded candidate reply from ${lead?.fullName || leadId}; paused follow-up sequence.`,
            leadId,
            { replyNotes }
          ),
          ...prev.activities,
        ],
      };
    });
    addToast({
      title: 'Reply recorded & sequence paused',
      description: 'Automated follow-ups for this lead are paused.',
      type: 'success',
    });
  };

  const startFollowUpSequence = (leadId: string, campaignId: string) => {
    const lead = state.leads.find((l) => l.id === leadId);
    if (lead?.starred) {
      addToast({
        title: 'Starred lead excluded',
        description: 'Unstar this lead first to enroll in a follow-up sequence.',
        type: 'warning',
      });
      return;
    }

    const { sequence, followUps } = createFollowUpSequenceForLead(leadId, campaignId);
    setState((prev) => ({
      ...prev,
      sequences: [sequence, ...prev.sequences],
      followUps: [...followUps, ...prev.followUps],
      activities: [
        makeActivity(
          'followup_created',
          `Started Day 0/1/7/29 follow-up sequence for ${lead?.fullName || leadId}.`,
          leadId
        ),
        ...prev.activities,
      ],
    }));
    addToast({ title: 'Follow-up sequence started', type: 'success' });
  };

  const completeFollowUp = (id: string, notes?: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const target = prev.followUps.find((f) => f.id === id);
      const lead = prev.leads.find((l) => l.id === target?.leadId);
      return {
        ...prev,
        followUps: prev.followUps.map((f) =>
          f.id === id
            ? { ...f, status: 'Completed', completedAt: nowIso, notes: notes ?? f.notes, updatedAt: nowIso }
            : f
        ),
        activities: target
          ? [
              makeActivity(
                'followup_completed',
                `Completed "${target.title}" for ${lead?.fullName || target.leadId}.`,
                target.leadId
              ),
              ...prev.activities,
            ]
          : prev.activities,
      };
    });
    addToast({ title: 'Follow-up completed', type: 'success' });
  };

  const snoozeFollowUp = (id: string, days: number) => {
    const nowIso = new Date().toISOString();
    const snoozeDate = new Date();
    snoozeDate.setDate(snoozeDate.getDate() + days);
    setState((prev) => ({
      ...prev,
      followUps: prev.followUps.map((f) =>
        f.id === id
          ? { ...f, status: 'Snoozed', snoozedUntil: snoozeDate.toISOString(), updatedAt: nowIso }
          : f
      ),
    }));
    addToast({ title: `Follow-up snoozed ${days} day(s)`, type: 'info' });
  };

  const skipFollowUp = (id: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      followUps: prev.followUps.map((f) =>
        f.id === id ? { ...f, status: 'Skipped', updatedAt: nowIso } : f
      ),
    }));
    addToast({ title: 'Follow-up skipped', type: 'info' });
  };

  const addKnowledgeDoc: LeadPilotContextValue['addKnowledgeDoc'] = (doc) => {
    const nowIso = new Date().toISOString();
    const created: KnowledgeDocument = {
      ...doc,
      id: `kb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      version: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setState((prev) => ({ ...prev, knowledgeDocs: [created, ...prev.knowledgeDocs] }));
    addToast({ title: 'Knowledge entry saved', description: created.title, type: 'success' });
  };

  const updateKnowledgeDoc: LeadPilotContextValue['updateKnowledgeDoc'] = (id, patch) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      knowledgeDocs: prev.knowledgeDocs.map((d) =>
        d.id === id ? { ...d, ...patch, version: d.version + 1, updatedAt: nowIso } : d
      ),
    }));
    addToast({ title: 'Knowledge entry updated', type: 'success' });
  };

  const flagUnknownQuestion: LeadPilotContextValue['flagUnknownQuestion'] = (q) => {
    const item: UnknownQuestion = {
      ...q,
      id: `uq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      status: 'Pending Review',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, unknownQuestions: [item, ...prev.unknownQuestions] }));
  };

  const approveUnknownQuestion: LeadPilotContextValue['approveUnknownQuestion'] = (
    id,
    approvedAnswer,
    category = 'Approved FAQ'
  ) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const target = prev.unknownQuestions.find((u) => u.id === id);
      if (!target) return prev;

      const newDoc: KnowledgeDocument = {
        id: `kb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: `FAQ: ${target.question.slice(0, 70)}`,
        category,
        content: approvedAnswer,
        sourceReference: `Approved from Unknown Question (${target.leadName || 'BDE Review'})`,
        verified: true,
        version: 1,
        approvedBy: prev.user.fullName,
        approvedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      return {
        ...prev,
        unknownQuestions: prev.unknownQuestions.map((u) =>
          u.id === id
            ? {
                ...u,
                status: 'Approved & Saved',
                approvedAnswer,
                approvedBy: prev.user.fullName,
                approvedAt: nowIso,
              }
            : u
        ),
        knowledgeDocs: [newDoc, ...prev.knowledgeDocs],
      };
    });
    addToast({
      title: 'Approved & added to Knowledge Base',
      description: 'Future AI drafts can now reference this verified answer.',
      type: 'success',
    });
  };

  const dismissUnknownQuestion = (id: string) => {
    setState((prev) => ({
      ...prev,
      unknownQuestions: prev.unknownQuestions.map((u) =>
        u.id === id ? { ...u, status: 'Dismissed' } : u
      ),
    }));
  };

  const recordExport = (filterSummary: string, recordCount: number, columns: string[]) => {
    const log: ExportLog = {
      id: `exp_${Date.now()}`,
      userId: state.user.id,
      userName: state.user.fullName,
      filterSummary,
      recordCount,
      columns,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      exportLogs: [log, ...prev.exportLogs],
      activities: [
        makeActivity('csv_exported', `Exported ${recordCount} lead(s) (${filterSummary}).`),
        ...prev.activities,
      ],
    }));
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const updateUserProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => ({ ...prev, user: { ...prev.user, ...patch } }));
    addToast({ title: 'Settings saved', type: 'success' });
  };

  const resetDemoData = () => {
    localStorage.removeItem(getStorageKey(authUserId));
    setState(loadStateForUser(authUserId, authEmail, state.user.fullName));
    addToast({ title: 'Workspace reset', type: 'info' });
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured in .env.' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  };

  const signUpWithEmail = async (email: string, password: string, fullName: string) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured in .env.' };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) return { ok: false, error: error.message };
    const needsEmailConfirm = Boolean(data.user && !data.session);
    return { ok: true, needsEmailConfirm };
  };

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setAuthUserId(null);
    setAuthEmail(null);
    setState(loadStateForUser(null));
  };

  return (
    <LeadPilotContext.Provider
      value={{
        ...state,
        currentPage,
        selectedLeadId,
        globalSearch,
        isOnline,
        isQuickAddOpen,
        toasts,
        supabaseConnected: isSupabaseConfigured,
        authEmail,
        authUserId,
        authLoading,
        setCurrentPage,
        setGlobalSearch,
        setActiveCampaignId: (id) => setState((p) => ({ ...p, activeCampaignId: id })),
        setQuickAddOpen,
        addToast,
        dismissToast,
        markNotificationRead,
        markAllNotificationsRead,
        logActivity,
        addLead,
        updateLead,
        deleteLead,
        toggleLeadStar,
        bulkUpdateLeads,
        addCampaign,
        updateCampaign,
        runQualification,
        overrideQualification,
        saveMessage,
        updateMessageStatus,
        recordCandidateReply,
        startFollowUpSequence,
        completeFollowUp,
        snoozeFollowUp,
        skipFollowUp,
        addKnowledgeDoc,
        updateKnowledgeDoc,
        flagUnknownQuestion,
        approveUnknownQuestion,
        dismissUnknownQuestion,
        recordExport,
        updateUserProfile,
        resetDemoData,
        signInWithEmail,
        signUpWithEmail,
        signOut,
      }}
    >
      {children}
    </LeadPilotContext.Provider>
  );
};

export function useLeadPilot(): LeadPilotContextValue {
  const ctx = useContext(LeadPilotContext);
  if (!ctx) throw new Error('useLeadPilot must be used within LeadPilotProvider');
  return ctx;
}
