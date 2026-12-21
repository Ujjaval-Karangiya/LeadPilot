import React, { useState } from 'react';
import { BookOpen, Plus, HelpCircle, CheckCircle2, Search, ShieldAlert } from 'lucide-react';
import type { KnowledgeCategory, UnknownQuestion } from '../types/domain';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input, Select, Textarea } from '../components/ui/FormControls';
import { formatDateTime } from '../utils/leadUtils';

const CATEGORIES: KnowledgeCategory[] = [
  'Company Information',
  'Program Explanation',
  'Approved FAQ',
  'Process Explanation',
  'Approved Template',
  'Common Objection',
];

export const KnowledgeBasePage: React.FC = () => {
  const {
    knowledgeDocs,
    unknownQuestions,
    user,
    addKnowledgeDoc,
    approveUnknownQuestion,
    dismissUnknownQuestion,
  } = useLeadPilot();

  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<KnowledgeCategory>('Approved FAQ');
  const [content, setContent] = useState('');
  const [sourceRef, setSourceRef] = useState('');
  const [verified, setVerified] = useState(true);

  const [reviewTarget, setReviewTarget] = useState<UnknownQuestion | null>(null);
  const [approvedAnswer, setApprovedAnswer] = useState('');
  const [answerCategory, setAnswerCategory] = useState<KnowledgeCategory>('Approved FAQ');

  const filteredDocs = knowledgeDocs.filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.content.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q)
    );
  });

  const pendingQuestions = unknownQuestions.filter((u) => u.status === 'Pending Review');

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    addKnowledgeDoc({
      title: title.trim(),
      category,
      content: content.trim(),
      sourceReference: sourceRef.trim() || 'Manual Entry',
      verified,
      approvedBy: verified ? user.fullName : 'Unverified Note',
      approvedAt: verified ? new Date().toISOString() : '',
    });
    setTitle('');
    setContent('');
    setSourceRef('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Knowledge Base & Unknown Questions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            AI only uses verified company knowledge. Unanswered questions are queued for human approval.
          </p>
        </div>
        <Button icon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>
          Add Knowledge Entry
        </Button>
      </div>

      {/* Unknown Question Learning Queue */}
      <Card className="border-amber-200 bg-amber-50/30">
        <CardHeader
          title={`Unknown Question Learning Queue (${pendingQuestions.length} Pending)`}
          subtitle="When AI cannot answer from verified knowledge, review and approve the official answer here."
        />
        {pendingQuestions.length === 0 ? (
          <p className="text-xs text-slate-500">No pending unknown questions.</p>
        ) : (
          <div className="space-y-3">
            {pendingQuestions.map((uq) => (
              <div
                key={uq.id}
                className="p-4 rounded-xl bg-white border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <p className="text-sm font-semibold text-slate-900">"{uq.question}"</p>
                  </div>
                  <p className="text-xs text-slate-600">
                    Lead: <strong>{uq.leadName || 'N/A'}</strong> · Campaign:{' '}
                    <strong>{uq.campaignName || 'N/A'}</strong>
                  </p>
                  <p className="text-[11px] text-amber-800">{uq.aiUncertaintyReason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() => {
                      setReviewTarget(uq);
                      setApprovedAnswer('');
                    }}
                  >
                    Approve Answer
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => dismissUnknownQuestion(uq.id)}
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Search Knowledge Base */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search verified company knowledge..."
          className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      {/* Knowledge Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredDocs.map((doc) => (
          <Card key={doc.id}>
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                <h3 className="text-sm font-semibold text-slate-900">{doc.title}</h3>
              </div>
              {doc.verified ? (
                <Badge variant="green">
                  <CheckCircle2 className="w-3 h-3" /> Verified v{doc.version}
                </Badge>
              ) : (
                <Badge variant="amber">
                  <ShieldAlert className="w-3 h-3" /> Unverified Note
                </Badge>
              )}
            </div>
            <Badge variant="slate" className="mb-2">
              {doc.category}
            </Badge>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">{doc.content}</p>
            <p className="text-[11px] text-slate-400 mt-3 pt-2 border-t border-slate-100">
              Source: {doc.sourceReference} · Approved by {doc.approvedBy} ({formatDateTime(doc.updatedAt)})
            </p>
          </Card>
        ))}
      </div>

      {/* Add Knowledge Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Knowledge Document"
        maxWidth="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="kb-form">
              Save Entry
            </Button>
          </>
        }
      >
        <form id="kb-form" onSubmit={handleAddDoc} className="space-y-3.5">
          <Input
            label="Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as KnowledgeCategory)}
            options={CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Textarea
            label="Approved Content *"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />
          <Input
            label="Document Reference"
            value={sourceRef}
            onChange={(e) => setSourceRef(e.target.value)}
            placeholder="e.g., Official BDE Playbook Section 3"
          />
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
            />
            Mark as Verified Company Knowledge (usable by AI)
          </label>
        </form>
      </Modal>

      {/* Unknown Question Review Dialog */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Approve Answer for Unknown Question"
        subtitle="Approved answers are saved to the verified Knowledge Base for future AI drafting."
        maxWidth="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!reviewTarget || !approvedAnswer.trim()) return;
                approveUnknownQuestion(reviewTarget.id, approvedAnswer.trim(), answerCategory);
                setReviewTarget(null);
              }}
            >
              Save as Approved Answer
            </Button>
          </>
        }
      >
        {reviewTarget && (
          <div className="space-y-3.5 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <p className="font-semibold text-slate-900">Original Question:</p>
              <p className="text-slate-700">{reviewTarget.question}</p>
              <p className="text-slate-500 pt-1">
                Context: {reviewTarget.leadName || 'N/A'} · {reviewTarget.campaignName || 'N/A'}
              </p>
              <p className="text-amber-700">AI Uncertainty: {reviewTarget.aiUncertaintyReason}</p>
            </div>
            <Select
              label="Knowledge Category"
              value={answerCategory}
              onChange={(e) => setAnswerCategory(e.target.value as KnowledgeCategory)}
              options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Textarea
              label="BDE Approved Answer *"
              rows={4}
              value={approvedAnswer}
              onChange={(e) => setApprovedAnswer(e.target.value)}
              placeholder="Write the accurate, company-approved explanation..."
            />
          </div>
        )}
      </Modal>
    </div>
  );
};
