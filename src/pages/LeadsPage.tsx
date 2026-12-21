import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Star,
  Sparkles,
  Trash2,
  Edit3,
  ExternalLink,
  Users,
} from 'lucide-react';
import type { Lead, LeadPriority, LeadStatus } from '../types/domain';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/Feedback';
import { LeadFormModal } from '../components/leads/LeadFormModal';
import { getPriorityBadgeVariant, getStatusBadgeVariant } from '../utils/leadUtils';

const ALL_STATUSES: LeadStatus[] = [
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

export const LeadsPage: React.FC = () => {
  const {
    leads,
    campaigns,
    qualifications,
    globalSearch,
    setGlobalSearch,
    setCurrentPage,
    toggleLeadStar,
    deleteLead,
    bulkUpdateLeads,
    runQualification,
  } = useLeadPilot();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [campaignFilter, setCampaignFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<LeadStatus>('Reviewing');

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);

  const activeLeads = useMemo(() => leads.filter((l) => !l.deletedAt), [leads]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const locQ = locationFilter.trim().toLowerCase();
    return activeLeads.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (campaignFilter !== 'all' && l.campaignId !== campaignFilter) return false;
      if (priorityFilter !== 'all' && l.priority !== priorityFilter) return false;
      if (locQ && !l.location.toLowerCase().includes(locQ)) return false;
      if (q) {
        const hay = `${l.fullName} ${l.currentTitle} ${l.currentCompany} ${l.location} ${l.technicalSkills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeLeads, globalSearch, statusFilter, campaignFilter, priorityFilter, locationFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((l) => l.id)));
    }
  };

  const getLatestQual = (leadId: string) => qualifications.find((q) => q.leadId === leadId);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Leads</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {filtered.length} of {activeLeads.length} active leads · Duplicate-protected by URL, email, and phone
          </p>
        </div>
        <Button
          icon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setEditingLead(null);
            setFormOpen(true);
          }}
        >
          Add Lead
        </Button>
      </div>

      {/* Filters Bar */}
      <Card padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search name, skill, company..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
          >
            <option value="all">All Statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={campaignFilter}
            onChange={(e) => setCampaignFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
          >
            <option value="all">All Campaigns</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
          >
            <option value="all">All Priorities</option>
            {(['Urgent', 'High', 'Medium', 'Low'] as LeadPriority[]).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="Filter location (e.g. USA)..."
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5"
          />
        </div>

        {/* Bulk Actions */}
        {selectedIds.size > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-blue-700">
              {selectedIds.size} lead(s) selected
            </span>
            <div className="flex items-center gap-2">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value as LeadStatus)}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    Set status: {s}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                onClick={() => {
                  bulkUpdateLeads(Array.from(selectedIds), { status: bulkStatus });
                  setSelectedIds(new Set());
                }}
              >
                Apply Bulk Update
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Table / Empty */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No leads match your filters"
          description="Try clearing your search filters or add a new authorized candidate lead."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditingLead(null);
                setFormOpen(true);
              }}
            >
              Add Lead
            </Button>
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filtered.length && filtered.length > 0}
                      onChange={toggleSelectAll}
                      aria-label="Select all leads"
                    />
                  </th>
                  <th className="py-3 px-3">Candidate</th>
                  <th className="py-3 px-3">Skills & Graduation</th>
                  <th className="py-3 px-3">Campaign</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">AI Score</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((lead) => {
                  const camp = campaigns.find((c) => c.id === lead.campaignId);
                  const qual = getLatestQual(lead.id);
                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                          aria-label={`Select ${lead.fullName}`}
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-start gap-2">
                          <button
                            onClick={() => toggleLeadStar(lead.id)}
                            className="mt-0.5 text-slate-300 hover:text-amber-500 cursor-pointer"
                            title={lead.starred ? 'Starred (excluded from follow-ups)' : 'Star lead'}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                lead.starred ? 'text-amber-500 fill-amber-500' : ''
                              }`}
                            />
                          </button>
                          <div>
                            <button
                              onClick={() => setCurrentPage('lead-details', lead.id)}
                              className="font-semibold text-slate-900 hover:text-blue-600 cursor-pointer text-left"
                            >
                              {lead.fullName}
                            </button>
                            <p className="text-[11px] text-slate-500">
                              {lead.currentTitle || '—'} {lead.currentCompany ? `@ ${lead.currentCompany}` : ''}
                            </p>
                            <p className="text-[11px] text-slate-400">{lead.location || 'Location Unknown'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-[200px]">
                        <div className="flex flex-wrap gap-1">
                          {lead.technicalSkills.slice(0, 3).map((s) => (
                            <span
                              key={s}
                              className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-medium"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Grad: {lead.graduationMonthYear || 'Unknown'}
                        </p>
                      </td>
                      <td className="py-3 px-3 max-w-[180px]">
                        <p className="truncate text-slate-700 font-medium">{camp?.name || '—'}</p>
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant={getStatusBadgeVariant(lead.status)}>{lead.status}</Badge>
                      </td>
                      <td className="py-3 px-3">
                        {qual ? (
                          <span className="font-semibold text-slate-900">{qual.overallScore}/100</span>
                        ) : (
                          <button
                            onClick={() => runQualification(lead.id)}
                            className="text-blue-600 hover:underline font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" /> Qualify
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant={getPriorityBadgeVariant(lead.priority)}>{lead.priority}</Badge>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {lead.linkedinUrl && (
                            <a
                              href={lead.linkedinUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                              title="Open LinkedIn Profile"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => {
                              setEditingLead(lead);
                              setFormOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                            title="Edit lead"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(lead)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete lead"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <LeadFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingLead={editingLead}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteLead(deleteTarget.id)}
        title="Delete Lead"
        description={`Are you sure you want to remove ${deleteTarget?.fullName}? This action soft-deletes the record and logs it in the audit trail.`}
        confirmLabel="Delete Lead"
      />
    </div>
  );
};
