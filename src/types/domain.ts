export type LeadStatus =
  | 'New'
  | 'Reviewing'
  | 'Qualified'
  | 'Not Qualified'
  | 'Request Sent'
  | 'Connected'
  | 'Interested'
  | 'Not Interested'
  | 'To Respond'
  | 'Call Scheduled'
  | 'Converted'
  | 'Archived';

export type LeadPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type QualificationCategory =
  | 'Excellent Match'
  | 'Good Match'
  | 'Partial Match'
  | 'Low Match'
  | 'Insufficient Information';

export type MessageType =
  | 'Connection request note'
  | 'First message after connection'
  | 'Day 1 follow-up'
  | 'Day 7 follow-up'
  | 'Day 29 follow-up'
  | 'Interested candidate response'
  | 'Program explanation'
  | 'Process explanation'
  | 'Call scheduling'
  | 'Objection handling'
  | 'General response';

export type MessageStatus = 'Draft' | 'Approved' | 'Manually Sent';

export type FollowUpStatus =
  | 'Pending'
  | 'Due'
  | 'Snoozed'
  | 'Completed'
  | 'Skipped'
  | 'Cancelled'
  | 'Expired';

export type CampaignStatus = 'Active' | 'Paused' | 'Archived';

export type NavPage =
  | 'dashboard'
  | 'leads'
  | 'lead-details'
  | 'campaigns'
  | 'qualification'
  | 'messages'
  | 'followups'
  | 'knowledge'
  | 'analytics'
  | 'csv'
  | 'settings';

export interface ScoringWeights {
  skills: number;
  experience: number;
  education: number;
  location: number;
  employmentInterest: number;
}

export interface CampaignRequirements {
  graduationTarget: string;
  experienceRange: string;
  requiredSkills: string[];
  employmentInterest: string;
  locations: string[];
  customRequirements: string;
}

export interface Campaign {
  id: string;
  name: string;
  description: string;
  status: CampaignStatus;
  requirements: CampaignRequirements;
  weights: ScoringWeights;
  assignedUsers: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Lead {
  id: string;
  fullName: string;
  linkedinUrl: string;
  normalizedLinkedinUrl: string;
  currentTitle: string;
  currentCompany: string;
  location: string;
  education: string;
  graduationMonthYear: string;
  experienceYears: number | null;
  experienceSummary: string;
  technicalSkills: string[];
  employmentInterest: string;
  workAuthorization: string;
  email: string;
  phone: string;
  source: string;
  assignedUser: string;
  campaignId: string;
  status: LeadStatus;
  priority: LeadPriority;
  starred: boolean;
  notes: string;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QualificationDimension {
  score: number | null; // null represents Unknown
  maxScore: number;
  status: 'Matched' | 'Partial' | 'Mismatch' | 'Unknown';
  evidence: string;
}

export interface QualificationResult {
  id: string;
  leadId: string;
  campaignId: string;
  overallScore: number;
  category: QualificationCategory;
  dimensions: {
    skills: QualificationDimension;
    experience: QualificationDimension;
    education: QualificationDimension;
    location: QualificationDimension;
    employmentInterest: QualificationDimension;
  };
  missingInformation: string[];
  explanation: string;
  suggestedNextAction: string;
  modelName: string;
  evaluationVersion: string;
  isManualOverride: boolean;
  overrideReason?: string;
  evaluatedBy: string;
  createdAt: string;
}

export interface MessageRecord {
  id: string;
  leadId: string;
  campaignId: string;
  messageType: MessageType;
  tone: 'Professional' | 'Friendly' | 'Concise' | 'Direct';
  content: string;
  status: MessageStatus;
  messageHash: string;
  communicationEvent: string;
  approvedBy?: string;
  approvedAt?: string;
  sentAt?: string;
  replyReceived?: boolean;
  replyNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FollowUpSequence {
  id: string;
  leadId: string;
  campaignId: string;
  status: 'Active' | 'Paused' | 'Stopped' | 'Expired' | 'Completed';
  pauseReason?: string;
  startedAt: string;
  expiresAt: string;
  updatedAt: string;
}

export interface FollowUp {
  id: string;
  sequenceId: string;
  leadId: string;
  campaignId: string;
  stepDay: 0 | 1 | 7 | 29 | 30;
  title: string;
  suggestedMessageType: MessageType;
  dueDate: string;
  status: FollowUpStatus;
  snoozedUntil?: string;
  completedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ActivityEventType =
  | 'lead_created'
  | 'lead_edited'
  | 'lead_qualified'
  | 'lead_starred'
  | 'status_changed'
  | 'ai_evaluation_generated'
  | 'message_drafted'
  | 'message_approved'
  | 'message_manually_sent'
  | 'candidate_response_recorded'
  | 'followup_created'
  | 'followup_completed'
  | 'call_scheduled'
  | 'lead_archived'
  | 'csv_imported'
  | 'csv_exported';

export interface ActivityEvent {
  id: string;
  leadId?: string;
  userId: string;
  userName: string;
  eventType: ActivityEventType;
  description: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export type KnowledgeCategory =
  | 'Company Information'
  | 'Program Explanation'
  | 'Approved FAQ'
  | 'Process Explanation'
  | 'Approved Template'
  | 'Common Objection';

export interface KnowledgeDocument {
  id: string;
  title: string;
  category: KnowledgeCategory;
  content: string;
  sourceReference: string;
  verified: boolean;
  version: number;
  approvedBy: string;
  approvedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface UnknownQuestion {
  id: string;
  question: string;
  leadId?: string;
  leadName?: string;
  campaignId?: string;
  campaignName?: string;
  aiUncertaintyReason: string;
  status: 'Pending Review' | 'Approved & Saved' | 'Dismissed';
  approvedAnswer?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface WorkingHoursSettings {
  workingDays: string[];
  startTime: string;
  endTime: string;
  timezone: string;
  dailyNotificationTime: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: 'BDE' | 'Team Lead' | 'Admin';
  teamName: string;
  workingHours: WorkingHoursSettings;
  dataRetentionDays: number;
}

export interface ExportLog {
  id: string;
  userId: string;
  userName: string;
  filterSummary: string;
  recordCount: number;
  columns: string[];
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
  targetPage?: NavPage;
  targetLeadId?: string;
}
