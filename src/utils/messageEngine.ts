import type { Campaign, KnowledgeDocument, Lead, MessageType } from '../types/domain';

export interface MessageGenerationInput {
  lead: Lead;
  campaign?: Campaign;
  messageType: MessageType;
  tone: 'Professional' | 'Friendly' | 'Concise' | 'Direct';
  knowledgeDocs: KnowledgeDocument[];
  candidateQuestion?: string;
}

export interface MessageGenerationOutput {
  content: string;
  usedKnowledgeTitles: string[];
  unknownQuestionDetected: boolean;
  uncertaintyReason?: string;
}

const STOPWORDS = new Set([
  'what', 'when', 'where', 'which', 'who', 'whom', 'whose', 'why', 'how',
  'your', 'you', 'this', 'that', 'these', 'those', 'with', 'from', 'into',
  'about', 'have', 'has', 'had', 'does', 'doing', 'will', 'would', 'could',
  'should', 'there', 'their', 'they', 'them', 'been', 'being', 'were',
  'exact', 'policy', 'details', 'more', 'tell', 'please',
]);

/**
 * Retrieves verified knowledge documents relevant to the message type or question.
 */
export function retrieveRelevantKnowledge(
  query: string,
  docs: KnowledgeDocument[]
): KnowledgeDocument[] {
  const verified = docs.filter((d) => d.verified);
  const terms = query
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 3 && !STOPWORDS.has(t));

  if (terms.length === 0) return [];

  const scored = verified
    .map((doc) => {
      const haystack = `${doc.title} ${doc.category} ${doc.content}`.toLowerCase();
      const hits = terms.reduce((acc, term) => acc + (haystack.includes(term) ? 1 : 0), 0);
      return { doc, hits };
    })
    .filter((item) => item.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  return scored.slice(0, 3).map((s) => s.doc);
}

/**
 * Checks if a candidate question can be answered from verified company knowledge.
 * Never fabricates pricing, guarantees, accreditation, or policies.
 */
export function generateOutreachMessage(input: MessageGenerationInput): MessageGenerationOutput {
  const { lead, campaign, messageType, tone, knowledgeDocs, candidateQuestion } = input;
  const firstName = lead.fullName.split(' ')[0] || lead.fullName;
  const skillsSnippet =
    lead.technicalSkills.length > 0 ? lead.technicalSkills.slice(0, 3).join(', ') : 'software development';

  // Handle candidate question with strict grounding check
  if (candidateQuestion && candidateQuestion.trim().length > 0) {
    const matches = retrieveRelevantKnowledge(candidateQuestion, knowledgeDocs);
    const sensitiveTerms = ['price', 'cost', 'fee', 'tuition', 'guarantee', 'placement', 'visa', 'accreditation', 'refund', 'sponsor', 'h-1b', 'opt'];
    const qLower = candidateQuestion.toLowerCase();
    const matchedSensitiveTerms = sensitiveTerms.filter((t) => qLower.includes(t));
    const sensitiveCovered =
      matchedSensitiveTerms.length === 0 ||
      matches.some((m) =>
        matchedSensitiveTerms.some((term) => `${m.title} ${m.content}`.toLowerCase().includes(term))
      );

    if (matches.length === 0 || !sensitiveCovered) {
      return {
        content: 'I need an approved explanation before answering this question.',
        usedKnowledgeTitles: [],
        unknownQuestionDetected: true,
        uncertaintyReason:
          'No verified Knowledge Base entry covers this question. Human BDE review is required before replying.',
      };
    }

    const primaryDoc = matches[0];
    const greeting = tone === 'Friendly' ? `Hi ${firstName}, thanks for asking!` : `Hello ${firstName},`;
    return {
      content: `${greeting}\n\n${primaryDoc.content}\n\nHappy to share more details or schedule a quick call if helpful.`,
      usedKnowledgeTitles: matches.map((m) => m.title),
      unknownQuestionDetected: false,
    };
  }

  const relevantDocs = retrieveRelevantKnowledge(messageType, knowledgeDocs);
  const campaignContext = campaign ? `for our ${campaign.name} initiative` : 'for upcoming engineering opportunities';

  const opener =
    tone === 'Friendly'
      ? `Hi ${firstName}!`
      : tone === 'Direct'
        ? `${firstName},`
        : `Hello ${firstName},`;

  let body = '';

  switch (messageType) {
    case 'Connection request note':
      body = `I came across your profile and noticed your background in ${skillsSnippet}. I'd love to connect and keep in touch regarding ${campaignContext}.`;
      break;
    case 'First message after connection':
      body = `Thanks for connecting! I noticed your experience${lead.currentTitle ? ` as ${lead.currentTitle}` : ''} and skills in ${skillsSnippet}. We're currently speaking with candidates ${campaignContext} — would you be open to a brief chat this week?`;
      break;
    case 'Day 1 follow-up':
      body = `Following up on my earlier note — wanted to check if you had a moment to review whether ${campaignContext} aligns with your current goals.`;
      break;
    case 'Day 7 follow-up':
      body = `Checking back in! If you're exploring roles involving ${skillsSnippet}, I'd be happy to share how our process works and answer any questions.`;
      break;
    case 'Day 29 follow-up':
      body = `Reaching out one last time for now in case your availability has changed. Feel free to reply anytime if you'd like to reconnect regarding ${skillsSnippet} opportunities.`;
      break;
    case 'Interested candidate response':
      body = `Great to hear you're interested! I'd love to schedule a 15-minute intro call to learn about your goals and walk through next steps. What times work best for you this week?`;
      break;
    case 'Program explanation':
    case 'Process explanation': {
      const doc = relevantDocs[0];
      if (!doc) {
        return {
          content: 'I need an approved explanation before answering this question.',
          usedKnowledgeTitles: [],
          unknownQuestionDetected: true,
          uncertaintyReason: `No verified Knowledge Base document found for "${messageType}".`,
        };
      }
      body = doc.content;
      break;
    }
    case 'Call scheduling':
      body = `Would you be available for a quick 15-minute call this week to discuss your ${skillsSnippet} background and see if there's a fit? Feel free to share a couple of time slots that work for you.`;
      break;
    case 'Objection handling': {
      const doc = relevantDocs[0];
      body = doc
        ? doc.content
        : `Completely understand — no pressure at all. If you'd like, I can share a concise overview so you have the details whenever the timing is right.`;
      break;
    }
    default:
      body = `Wanted to reach out regarding ${campaignContext} given your background in ${skillsSnippet}. Let me know if you'd like to connect briefly.`;
  }

  const signOff = tone === 'Concise' ? '' : '\n\nBest regards,\nLeadPilot BDE Team';
  return {
    content: `${opener} ${body}${signOff}`.trim(),
    usedKnowledgeTitles: relevantDocs.map((d) => d.title),
    unknownQuestionDetected: false,
  };
}

export function transformMessageTone(
  content: string,
  action: 'shorten' | 'professional' | 'friendly'
): string {
  const cleaned = content.trim();
  if (!cleaned) return cleaned;

  if (action === 'shorten') {
    const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
    return sentences.slice(0, 2).join(' ');
  }
  if (action === 'professional') {
    return cleaned
      .replace(/^Hi\s+/i, 'Hello ')
      .replace(/!/g, '.')
      .replace(/Thanks for connecting\./i, 'Thank you for connecting.');
  }
  return cleaned
    .replace(/^Hello\s+/i, 'Hi ')
    .replace(/Thank you for connecting\./i, 'Thanks for connecting!');
}
