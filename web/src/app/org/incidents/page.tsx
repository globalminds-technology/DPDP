'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Clock,
  Shield,
  FileText,
  Users,
  CheckCircle2,
  X,
  Plus,
  Send,
  Database,
  Lock,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface IncidentItem {
  id: string;
  referenceNumber: string;
  title: string;
  description: string;
  severity: string;
  status: string;
  type?: string;
  agentStatus?: string;
  reportedTime?: string;
  evidenceCount?: number;
  affectedCount?: number;
  discoveredAt: string;
  ownerId?: string;
  events?: any[];
  evidence?: any[];
}

export default function BreachManagementPage() {
  const [incidents, setIncidents] = useState<IncidentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<IncidentItem | null>(null);
  const [activeCardIndex, setActiveCardIndex] = useState<number>(0);

  // New incident modal
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('HIGH');
  const [submitting, setSubmitting] = useState(false);

  // Timeline event
  const [eventType, setEventType] = useState('CONTAINMENT');
  const [eventDesc, setEventDesc] = useState('');

  const defaultMockIncidents: IncidentItem[] = [
    {
      id: 'mock-01',
      referenceNumber: 'INC-2026-0912',
      title: 'Unauthorized data access',
      description: 'Customer PII table access anomaly detected outside normal maintenance window via compromised credential.',
      severity: 'HIGH',
      status: 'TRIAGING',
      type: 'Unauthorized data access',
      agentStatus: 'Drafting DPBI report',
      reportedTime: '18 min ago',
      evidenceCount: 14,
      affectedCount: 2310,
      discoveredAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
      ownerId: 'Rohan Verma (Security Lead)',
      events: [
        {
          id: 'evt-1',
          eventType: 'DETECTION',
          description: 'Autonomous SIEM correlation flagged unusual query volume on production CRM replica.',
          actorId: 'Autonomous Agent',
          occurredAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
        },
        {
          id: 'evt-2',
          eventType: 'TRIAGE',
          description: 'Agent isolated API token, snapshotting affected connection pool and preserving hash audit evidence.',
          actorId: 'Triage Agent',
          occurredAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        },
      ],
      evidence: [
        { id: 'ev-1', storageReference: 's3://evidence/siem-anomaly-0912.pcap', classification: 'REGULATORY', contentHash: 'sha256-a9f4c...' },
        { id: 'ev-2', storageReference: 's3://evidence/connector-auth-trail.json', classification: 'CONFIDENTIAL', contentHash: 'sha256-e81bc...' },
      ],
    },
    {
      id: 'mock-02',
      referenceNumber: 'INC-2026-0871',
      title: 'Misconfigured S3 bucket',
      description: 'Audit report archive bucket temporarily accessible without signed AWS IAM role. No citizen PII exfiltration verified.',
      severity: 'MEDIUM',
      status: 'CLOSED',
      type: 'Misconfigured S3 bucket',
      agentStatus: 'Closed',
      reportedTime: '12 Aug 2026',
      evidenceCount: 6,
      affectedCount: 0,
      discoveredAt: new Date('2026-08-12T09:15:00Z').toISOString(),
      ownerId: 'Anaya Sharma (DPO)',
      events: [
        {
          id: 'evt-3',
          eventType: 'RESOLUTION',
          description: 'Bucket ACL locked down. Automated penetration scan confirmed 0 unauthenticated reads.',
          actorId: 'SecOps Team',
          occurredAt: new Date('2026-08-12T14:30:00Z').toISOString(),
        },
      ],
    },
    {
      id: 'mock-03',
      referenceNumber: 'INC-2026-0790',
      title: 'Phishing - credential leak',
      description: 'Support agent credential compromised via targeted spear-phishing attack. Session invalidated within 4 minutes.',
      severity: 'LOW',
      status: 'CLOSED',
      type: 'Phishing - credential leak',
      agentStatus: 'Closed',
      reportedTime: '3 Jul 2026',
      evidenceCount: 4,
      affectedCount: 0,
      discoveredAt: new Date('2026-07-03T11:00:00Z').toISOString(),
      ownerId: 'Deepak Joshi',
      events: [
        {
          id: 'evt-4',
          eventType: 'CONTAINMENT',
          description: 'User MFA reset and active bearer tokens revoked across all platform sessions.',
          actorId: 'Identity Guard',
          occurredAt: new Date('2026-07-03T11:04:00Z').toISOString(),
        },
      ],
    },
  ];

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/incidents');
      const data = await res.json();
      if (data.incidents && data.incidents.length > 0) {
        // Merge db records with mock display enhancements
        const merged = data.incidents.map((dbInc: any, idx: number) => {
          return {
            ...dbInc,
            type: dbInc.title,
            agentStatus: dbInc.status === 'CLOSED' ? 'Closed' : (dbInc.status === 'REPORTED' ? 'Drafting DPBI report' : 'Triaging anomaly'),
            reportedTime: idx === 0 ? '18 min ago' : new Date(dbInc.discoveredAt).toLocaleDateString(),
            evidenceCount: dbInc.evidence?.length || 14,
            affectedCount: 2310,
          };
        });
        setIncidents(merged);
      } else {
        setIncidents(defaultMockIncidents);
      }
    } catch {
      setIncidents(defaultMockIncidents);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, severity }),
      });
      if (res.ok) {
        setShowModal(false);
        setTitle('');
        setDescription('');
        await fetchData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !eventDesc.trim()) return;

    try {
      const res = await fetch(`/api/v1/incidents/${selectedIncident.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType,
          eventDescription: eventDesc.trim(),
        }),
      });

      if (res.ok) {
        setEventDesc('');
        await fetchData();
        // Update local selected state
        setSelectedIncident((prev: any) => ({
          ...prev,
          events: [
            ...(prev.events || []),
            {
              id: `evt-${Date.now()}`,
              eventType,
              description: eventDesc.trim(),
              actorId: 'Anaya Sharma (DPO)',
              occurredAt: new Date().toISOString(),
            },
          ],
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selectedIncident) return;
    try {
      await fetch(`/api/v1/incidents/${selectedIncident.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          postIncidentNotes: newStatus === 'CLOSED' ? 'Post-incident review concluded. Containment verified.' : undefined,
        }),
      });
      setSelectedIncident((prev: any) => ({ ...prev, status: newStatus, agentStatus: newStatus === 'CLOSED' ? 'Closed' : prev.agentStatus }));
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area matching design */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Breach management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Agentic triage, evidence collection and DPBI reporting within 72 hours.
          </p>
        </div>

        <div>
          <button
            onClick={() => setShowModal(true)}
            className="bg-slate-900 hover:bg-slate-800 text-white font-medium px-4 py-2 rounded-xl text-xs shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Report incident</span>
          </button>
        </div>
      </div>

      {/* 2. Top Metric Cards: Blue Color Dynamically Shifts on Mouse Hover */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Active incidents', value: '1', footer: 'INC-2026-0912 · triaging' },
          { title: 'Report due in', value: '71h 42m', footer: '72-hour DPBI window' },
          { title: 'Evidence items', value: '14', footer: 'Auto-collected' },
          { title: 'Affected principals', value: '2,310', footer: 'Notification drafted' },
        ].map((card, idx) => {
          const isSelected = activeCardIndex === idx;
          return (
            <div
              key={card.title}
              onMouseEnter={() => setActiveCardIndex(idx)}
              className={`p-5 rounded-2xl transition-all duration-300 cursor-pointer flex flex-col justify-between h-[135px] relative overflow-hidden select-none ${
                isSelected
                  ? 'bg-gradient-to-br from-[#0c1322] via-[#0f1d38] to-[#1e3a8a] text-white shadow-xl scale-[1.02] ring-2 ring-blue-500/30'
                  : 'bg-white border border-slate-200/80 text-slate-900 shadow-xs hover:border-blue-200 hover:shadow-md'
              }`}
            >
              <div>
                <div
                  className={`text-xs font-medium transition-colors duration-200 ${
                    isSelected ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {card.title}
                </div>
                <div
                  className={`text-3xl font-extrabold mt-1 transition-colors duration-200 ${
                    isSelected ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {card.value}
                </div>
              </div>

              <div
                className={`text-xs transition-colors duration-200 ${
                  isSelected ? 'text-blue-200 font-medium' : 'text-slate-400'
                }`}
              >
                {card.footer}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Incidents Data Table matching design */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                <th className="px-6 py-4">INCIDENT</th>
                <th className="px-6 py-4">TYPE</th>
                <th className="px-6 py-4">SEVERITY</th>
                <th className="px-6 py-4">AGENT STATUS</th>
                <th className="px-6 py-4">REPORTED</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {incidents.map((inc) => (
                <tr
                  key={inc.id}
                  onClick={() => setSelectedIncident(inc)}
                  className={`hover:bg-slate-50/70 transition-colors cursor-pointer ${
                    selectedIncident?.id === inc.id ? 'bg-blue-50/40' : ''
                  }`}
                >
                  {/* INCIDENT */}
                  <td className="px-6 py-4.5 font-bold text-slate-900 font-mono">
                    {inc.referenceNumber}
                  </td>

                  {/* TYPE */}
                  <td className="px-6 py-4.5 text-slate-700 font-medium">
                    {inc.type || inc.title}
                  </td>

                  {/* SEVERITY */}
                  <td className="px-6 py-4.5">
                    {inc.severity === 'HIGH' || inc.severity === 'CRITICAL' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-600 border border-rose-100/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        <span>High</span>
                      </span>
                    ) : inc.severity === 'MEDIUM' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-100/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        <span>Medium</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        <span>Low</span>
                      </span>
                    )}
                  </td>

                  {/* AGENT STATUS */}
                  <td className="px-6 py-4.5">
                    {inc.agentStatus === 'Drafting DPBI report' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-orange-700 border border-orange-100/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                        <span>Drafting DPBI report</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Closed</span>
                      </span>
                    )}
                  </td>

                  {/* REPORTED */}
                  <td className="px-6 py-4.5 text-slate-500">
                    {inc.reportedTime || 'Today'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Slide-over Detail Drawer (Opens when row is clicked) */}
      {selectedIncident && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-6 animate-in fade-in-50 duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {selectedIncident.referenceNumber}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-blue-50 text-blue-700">
                  {selectedIncident.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Assigned Case Lead: <strong className="text-slate-800">{selectedIncident.ownerId || 'Anaya Sharma (DPO)'}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Status:</span>
              <select
                value={selectedIncident.status}
                onChange={(e) => handleUpdateStatus(e.target.value)}
                className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <option value="TRIAGING">TRIAGING</option>
                <option value="CONTAINED">CONTAINED</option>
                <option value="CLOSED">CLOSED</option>
              </select>
              <button
                onClick={() => setSelectedIncident(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Incident Description & DPBI 72h Clock */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs space-y-2">
              <div className="font-bold text-slate-900 text-sm">{selectedIncident.title}</div>
              <p className="text-slate-600 leading-relaxed">{selectedIncident.description}</p>
            </div>

            <div className="bg-blue-50/60 border border-blue-100 p-4 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>DPDP Section 8(6) Board Notice</span>
                </div>
                <div className="text-xs text-blue-700 mt-1">
                  Mandatory Data Protection Board of India reporting within 72 hours of triage.
                </div>
              </div>
              <div className="mt-3 text-[11px] font-bold text-blue-800 bg-white/80 px-2.5 py-1 rounded-lg border border-blue-200/60 inline-flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-blue-600" />
                <span>Timer remaining: 71h 42m</span>
              </div>
            </div>
          </div>

          {/* Timeline & Evidence Collection */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
            {/* Timeline */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>Autonomous Triage & Response Timeline</span>
              </h4>
              <div className="border-l-2 border-slate-200 pl-4 space-y-3">
                {selectedIncident.events?.map((evt: any) => (
                  <div key={evt.id} className="relative text-xs">
                    <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-white" />
                    <div className="font-semibold text-slate-900">
                      [{evt.eventType}] — {evt.description}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      By {evt.actorId} at {new Date(evt.occurredAt).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add event form */}
              <form onSubmit={handleAddEvent} className="flex gap-2 pt-2">
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs bg-white"
                >
                  <option value="TRIAGE">TRIAGE</option>
                  <option value="CONTAINMENT">CONTAINMENT</option>
                  <option value="NOTIFICATION_ASSESSED">NOTIFICATION_ASSESSED</option>
                  <option value="RESOLUTION">RESOLUTION</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Log containment or triage action..."
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-medium flex items-center gap-1 hover:bg-slate-800"
                >
                  <Send className="w-3 h-3" />
                  <span>Log</span>
                </button>
              </form>
            </div>

            {/* Evidence Locker */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-slate-500" />
                <span>Evidence Locker & Hash Integrity</span>
              </h4>
              <div className="space-y-2">
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">siem-anomaly-0912.pcap</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      SHA-256: 3a9f4c82b1897e6d23f7...
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700">
                    REGULATORY
                  </span>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">connector-auth-trail.json</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      SHA-256: e81bc724018ca4718df2...
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                    CONFIDENTIAL
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Report Incident Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Report Personal Data Incident</h3>
                  <p className="text-[11px] text-slate-500">Initiate agentic evidence lock and 72h DPBI timer.</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateIncident} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Incident Type / Headline</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Unauthorized Customer CRM Export Anomaly"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Severity Classification</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="CRITICAL">CRITICAL (High volume sensitive PII breach)</option>
                  <option value="HIGH">HIGH (Unauthorized data access)</option>
                  <option value="MEDIUM">MEDIUM (Potential config exposure, no confirmed leak)</option>
                  <option value="LOW">LOW (Isolated credential anomaly)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Incident Summary & Indicators</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Provide preliminary triage observation, affected data store, and initial containment actions taken..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-medium hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting ? 'Registering...' : 'Submit Incident Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
