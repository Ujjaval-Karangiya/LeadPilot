import React, { useState } from 'react';
import { Upload, Download, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Lead } from '../types/domain';
import { useLeadPilot } from '../store/useLeadPilotStore';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { parseCsv, serializeLeadsToCsv } from '../utils/csvUtils';
import { findDuplicateLead, formatDateTime } from '../utils/leadUtils';

const EXPORT_COLUMNS: { key: keyof Lead; label: string }[] = [
  { key: 'fullName', label: 'Full Name' },
  { key: 'linkedinUrl', label: 'LinkedIn URL' },
  { key: 'currentTitle', label: 'Title' },
  { key: 'currentCompany', label: 'Company' },
  { key: 'location', label: 'Location' },
  { key: 'education', label: 'Education' },
  { key: 'graduationMonthYear', label: 'Graduation' },
  { key: 'technicalSkills', label: 'Skills' },
  { key: 'status', label: 'Status' },
  { key: 'priority', label: 'Priority' },
  { key: 'email', label: 'Email' },
];

export const CsvCenterPage: React.FC = () => {
  const {
    leads,
    campaigns,
    activeCampaignId,
    followUps,
    exportLogs,
    user,
    addLead,
    recordExport,
    logActivity,
    addToast,
  } = useLeadPilot();

  const activeLeads = leads.filter((l) => !l.deletedAt);

  // Import State
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [colMap, setColMap] = useState<Record<string, number>>({
    fullName: 0,
    linkedinUrl: 1,
    currentTitle: 2,
    location: 3,
    technicalSkills: 4,
    email: 5,
  });
  const [importReport, setImportReport] = useState<{
    imported: number;
    duplicates: number;
    errors: string[];
  } | null>(null);

  // Export State
  const [exportFilter, setExportFilter] = useState<
    'all' | 'qualified' | 'interested' | 'campaign' | 'due_followups'
  >('all');
  const [selectedCols, setSelectedCols] = useState<(keyof Lead)[]>([
    'fullName',
    'linkedinUrl',
    'currentTitle',
    'location',
    'technicalSkills',
    'status',
  ]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsv(text);
    setCsvHeaders(parsed.headers);
    setCsvRows(parsed.rows);
    setImportReport(null);
  };

  const handleConfirmImport = () => {
    let imported = 0;
    let duplicates = 0;
    const errors: string[] = [];

    csvRows.forEach((row, idx) => {
      const fullName = row[colMap.fullName] || '';
      const linkedinUrl = row[colMap.linkedinUrl] || '';
      const email = row[colMap.email] || '';

      if (!fullName.trim()) {
        errors.push(`Row ${idx + 2}: Missing Full Name (skipped).`);
        return;
      }

      const dup = findDuplicateLead({ linkedinUrl, email }, leads);
      if (dup) {
        duplicates++;
        errors.push(`Row ${idx + 2}: Duplicate of "${dup.existingLead.fullName}" (skipped).`);
        return;
      }

      const res = addLead({
        fullName: fullName.trim(),
        linkedinUrl: linkedinUrl.trim(),
        currentTitle: row[colMap.currentTitle] || '',
        currentCompany: '',
        location: row[colMap.location] || '',
        education: '',
        graduationMonthYear: '',
        experienceYears: null,
        experienceSummary: '',
        technicalSkills: (row[colMap.technicalSkills] || '')
          .split(/[;|,]/)
          .map((s) => s.trim())
          .filter(Boolean),
        employmentInterest: 'Unknown',
        workAuthorization: 'Unknown',
        email: email.trim(),
        phone: '',
        source: 'CSV Import',
        assignedUser: user.fullName,
        campaignId: activeCampaignId || campaigns[0]?.id || '',
        status: 'New',
        priority: 'Medium',
        starred: false,
        notes: 'Imported via CSV Center.',
      });

      if (res.ok) imported++;
      else duplicates++;
    });

    setImportReport({ imported, duplicates, errors });
    logActivity('csv_imported', `Imported ${imported} lead(s) via CSV (${duplicates} duplicate(s) skipped).`);
    addToast({
      title: 'CSV Import Complete',
      description: `${imported} imported, ${duplicates} duplicates skipped`,
      type: imported > 0 ? 'success' : 'warning',
    });
  };

  const handleExport = () => {
    let subset = activeLeads;
    if (exportFilter === 'qualified') subset = activeLeads.filter((l) => l.status === 'Qualified');
    else if (exportFilter === 'interested') subset = activeLeads.filter((l) => l.status === 'Interested');
    else if (exportFilter === 'campaign') subset = activeLeads.filter((l) => l.campaignId === activeCampaignId);
    else if (exportFilter === 'due_followups') {
      const dueIds = new Set(followUps.filter((f) => f.status === 'Due').map((f) => f.leadId));
      subset = activeLeads.filter((l) => dueIds.has(l.id));
    }

    const csv = serializeLeadsToCsv(subset, selectedCols);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leadpilot-export-${exportFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    recordExport(exportFilter, subset.length, selectedCols as string[]);
    addToast({ title: `Exported ${subset.length} lead(s)`, type: 'success' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">CSV Import & Export Center</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Validate fields, prevent duplicates before importing, and audit every export.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Import Card */}
        <Card className="space-y-4">
          <CardHeader title="Import Leads from CSV" subtitle="Upload, map columns, and validate" />
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-6 cursor-pointer hover:border-blue-400 hover:bg-blue-50/20 transition-colors">
            <Upload className="w-6 h-6 text-slate-400 mb-2" />
            <span className="text-xs font-medium text-slate-700">Click to select a .csv file</span>
            <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
          </label>

          {csvHeaders.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-800">
                Detected {csvRows.length} row(s). Map columns:
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {Object.keys(colMap).map((field) => (
                  <div key={field}>
                    <label className="block text-[11px] text-slate-500 mb-0.5">{field}</label>
                    <select
                      value={colMap[field]}
                      onChange={(e) =>
                        setColMap((prev) => ({ ...prev, [field]: Number(e.target.value) }))
                      }
                      className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white"
                    >
                      <option value={-1}>-- Skip --</option>
                      {csvHeaders.map((h, i) => (
                        <option key={`${h}-${i}`} value={i}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <Button onClick={handleConfirmImport}>Confirm & Import {csvRows.length} Row(s)</Button>
            </div>
          )}

          {importReport && (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Imported: {importReport.imported} · Duplicates skipped: {importReport.duplicates}
                </span>
              </div>
              {importReport.errors.length > 0 && (
                <div className="max-h-28 overflow-y-auto text-[11px] text-amber-800 space-y-0.5">
                  {importReport.errors.map((err, i) => (
                    <p key={i} className="flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" /> {err}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Export Card */}
        <Card className="space-y-4">
          <CardHeader title="Export Leads to CSV" subtitle="All exports are logged for security" />
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Dataset Filter</label>
            <select
              value={exportFilter}
              onChange={(e) => setExportFilter(e.target.value as typeof exportFilter)}
              className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="all">All Active Leads ({activeLeads.length})</option>
              <option value="qualified">Qualified Leads</option>
              <option value="interested">Interested Leads</option>
              <option value="campaign">Active Campaign Leads</option>
              <option value="due_followups">Follow-ups Due</option>
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700 mb-1.5">Columns to Include</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {EXPORT_COLUMNS.map((c) => {
                const checked = selectedCols.includes(c.key);
                return (
                  <label key={c.key} className="flex items-center gap-1.5 text-slate-700">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedCols((prev) =>
                          checked ? prev.filter((k) => k !== c.key) : [...prev, c.key]
                        )
                      }
                    />
                    {c.label}
                  </label>
                );
              })}
            </div>
          </div>

          <Button
            icon={<Download className="w-4 h-4" />}
            onClick={handleExport}
            disabled={selectedCols.length === 0}
          >
            Download CSV Export
          </Button>

          {exportLogs.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700 mb-2">Recent Export Audit Logs</p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto text-[11px] text-slate-600">
                {exportLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between">
                    <span>
                      <Badge variant="slate">{log.filterSummary}</Badge> · {log.recordCount} row(s)
                    </span>
                    <span className="text-slate-400">{formatDateTime(log.createdAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
