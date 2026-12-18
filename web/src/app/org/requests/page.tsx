'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserCheck,
  Shield,
  MessageSquare,
  ListTodo,
  ArrowRight,
  Send,
  Lock,
  RefreshCw,
  Plus,
  X,
  ExternalLink,
  Users,
  Database,
  Zap,
  Terminal,
  Code2,
} from 'lucide-react';

export default function RequestsManagementPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [orgSlug, setOrgSlug] = useState<string>('acme-tech');

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [searchRef, setSearchRef] = useState('');

  // Task form
  const [taskTitle, setTaskTitle] = useState('');

  // Comm form
  const [commSubject, setCommSubject] = useState('');
  const [commMessage, setCommMessage] = useState('');

  // Approval reason
  const [approvalReason, setApprovalReason] = useState('');

  // DSAR Vault
  const [isSealingVault, setIsSealingVault] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Direct Citizen Connector Dispatch
  const [requestJobs, setRequestJobs] = useState<any[]>([]);
  const [isDispatchingJob, setIsDispatchingJob] = useState(false);
  const [dispatchMessage, setDispatchMessage] = useState<string | null>(null);

  const fetchRequestJobs = async (reqId: string) => {
    try {
      const res = await fetch(`/api/v1/requests/${reqId}/connector-dispatch`);
      if (res.ok) {
        const data = await res.json();
        setRequestJobs(data.jobs || []);
      }
    } catch {}
  };

  useEffect(() => {
    if (selectedRequest?.id) {
      fetchRequestJobs(selectedRequest.id);
    }
  }, [selectedRequest?.id]);

  useEffect(() => {
    fetch('/api/v1/me')
      .then((r) => r.json())
      .then((d) => {
        const slug = d.session?.organizationSlug || d.user?.memberships?.[0]?.organizationSlug;
        if (slug) {
          setOrgSlug(slug);
        } else if (d.session?.organizationId) {
          fetch('/api/v1/portal')
            .then((res) => res.json())
            .then((portalData) => {
              const matched = portalData.organizations?.find((o: any) => o.id === d.session.organizationId);
              if (matched?.slug) setOrgSlug(matched.slug);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/requests');
      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = '/login';
        }
        return;
      }
      const data = await res.json();
      if (data?.requests) {
        setRequests(data.requests);
        if (data.requests.length > 0 && !selectedRequest) {
          setSelectedRequest(data.requests[0]);
        } else if (selectedRequest) {
          const found = data.requests.find((r: any) => r.id === selectedRequest.id);
          if (found) setSelectedRequest(found);
        }
      }
    } catch (e) {
      console.warn('Failed to fetch requests', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selectedRequest) return;
    const res = await fetch(`/api/v1/requests/${selectedRequest.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      await fetchRequests();
    }
  };

  const handleUpdateVerification = async (newVerStatus: string) => {
    if (!selectedRequest) return;
    const res = await fetch(`/api/v1/requests/${selectedRequest.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identityVerificationStatus: newVerStatus }),
    });
    if (res.ok) {
      await fetchRequests();
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !taskTitle.trim()) return;

    const res = await fetch(`/api/v1/requests/${selectedRequest.id}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: taskTitle.trim() }),
    });

    if (res.ok) {
      setTaskTitle('');
      await fetchRequests();
    }
  };

  const handleSendComm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !commSubject.trim() || !commMessage.trim()) return;

    const res = await fetch(`/api/v1/requests/${selectedRequest.id}/communications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject: commSubject.trim(),
        message: commMessage.trim(),
      }),
    });

    if (res.ok) {
      setCommSubject('');
      setCommMessage('');
      await fetchRequests();
    }
  };

  const handleApprovalDecision = async (approvalId: string, decision: 'APPROVED' | 'REJECTED') => {
    if (!selectedRequest) return;
    try {
      const res = await fetch(`/api/v1/requests/${selectedRequest.id}/approvals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approvalId,
          decision,
          reason: decision === 'APPROVED' ? 'Approved by authorized officer' : 'Rejected after policy review',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        await fetchRequests();
      } else {
        alert(data.error || 'Failed to record approval decision');
      }
    } catch {
      alert('Network error recording approval decision');
    }
  };

  const handleRequestApproval = async () => {
    if (!selectedRequest) return;
    try {
      const res = await fetch(`/api/v1/requests/${selectedRequest.id}/approvals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: approvalReason || 'Dual approval requested for high-impact action',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setApprovalReason('');
        await fetchRequests();
      } else {
        alert(data.error || 'Failed to request approval');
      }
    } catch {
      alert('Network error submitting approval request');
    }
  };

  const handleSealDsarVault = async () => {
    if (!selectedRequest) return;
    setIsSealingVault(true);
    try {
      const res = await fetch(`/api/v1/requests/${selectedRequest.id}/dsar-vault`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        await fetchRequests();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to seal DSAR package');
      }
    } catch {
      alert('Error communicating with DSAR vault engine');
    } finally {
      setIsSealingVault(false);
    }
  };

  const handleDispatchConnector = async (
    jobType: 'READ_ONLY_SEARCH' | 'APPROVAL_GATED_ERASURE' | 'APPROVAL_GATED_CORRECTION'
  ) => {
    if (!selectedRequest) return;
    setIsDispatchingJob(true);
    setDispatchMessage(null);
    try {
      const res = await fetch(`/api/v1/requests/${selectedRequest.id}/connector-dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobType }),
      });
      const data = await res.json();
      if (res.ok) {
        setDispatchMessage(`Dispatched to on-premise node '${data.connectorName}' targeting ${selectedRequest.requesterEmail}! Polling database execution...`);
        await fetchRequests();
        await fetchRequestJobs(selectedRequest.id);

        let count = 0;
        const poller = setInterval(async () => {
          count++;
          await fetchRequestJobs(selectedRequest.id);
          await fetchRequests();
          if (count >= 8) {
            clearInterval(poller);
            setDispatchMessage(null);
          }
        }, 1500);
      } else {
        alert(data.message || data.error || 'Failed to dispatch connector job');
      }
    } catch {
      alert('Network error dispatching connector job');
    } finally {
      setIsDispatchingJob(false);
    }
  };

  const filteredRequests = requests.filter((r) => {
    const matchesStatus = !statusFilter || r.status === statusFilter;
    const matchesType = !typeFilter || r.requestType === typeFilter;
    const matchesRef =
      !searchRef ||
      r.referenceNumber.toLowerCase().includes(searchRef.toLowerCase()) ||
      r.requesterName.toLowerCase().includes(searchRef.toLowerCase()) ||
      r.requesterEmail.toLowerCase().includes(searchRef.toLowerCase());
    return matchesStatus && matchesType && matchesRef;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Rights requests
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Intake verification, task assignment, dual-approvals, and auditable resolution.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchRequests}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* 2. Workspace: Left Queue + Right Detail Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Requests Queue (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Search & Filter Bar */}
          <div className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/50">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchRef}
                onChange={(e) => setSearchRef(e.target.value)}
                placeholder="Search reference or requester..."
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-700 text-xs"
              >
                <option value="">All Statuses</option>
                <option value="INTAKE">INTAKE</option>
                <option value="IN_REVIEW">IN_REVIEW</option>
                <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="REJECTED">REJECTED</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-700 text-xs"
              >
                <option value="">All Categories</option>
                <option value="ACCESS">ACCESS</option>
                <option value="CORRECTION">CORRECTION</option>
                <option value="ERASURE">ERASURE</option>
                <option value="GRIEVANCE">GRIEVANCE</option>
              </select>
            </div>
          </div>

          {/* List items */}
          <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
            {filteredRequests.map((req) => {
              const isSelected = selectedRequest?.id === req.id;
              return (
                <button
                  key={req.id}
                  onClick={() => setSelectedRequest(req)}
                  className={`w-full text-left p-4 transition-colors flex flex-col space-y-2 cursor-pointer ${
                    isSelected ? 'bg-blue-50/50 border-l-4 border-blue-600' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {req.referenceNumber}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                        req.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : req.status === 'PENDING_APPROVAL'
                          ? 'bg-amber-50 text-amber-700'
                          : req.status === 'IN_REVIEW'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>

                  <div>
                    <div className="font-bold text-xs text-slate-900">{req.requesterName}</div>
                    <div className="text-[11px] text-slate-400 truncate">{req.requesterEmail}</div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="font-semibold text-slate-600">{req.requestType}</span>
                    <span>Due: {req.dueAt ? new Date(req.dueAt).toLocaleDateString() : '30 days'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Request Details & Action Panel (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {selectedRequest ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    ACTIVE REQUEST
                  </div>
                  <h2 className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                    {selectedRequest.referenceNumber}
                  </h2>
                  <div className="text-xs text-slate-500 mt-1">
                    Requester: <strong>{selectedRequest.requesterName}</strong> ({selectedRequest.requesterEmail})
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.open(`/api/v1/requests/${selectedRequest.id}/dpbi-dossier`, '_blank')}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Export official regulatory complaint schedule formatted for Data Protection Board of India"
                  >
                    <FileText className="w-3.5 h-3.5 text-purple-600" />
                    <span>DPBI Dossier ↗</span>
                  </button>

                  {/* DPDP Section 11: Encrypted DSAR Vault Button */}
                  {selectedRequest.requestType === 'ACCESS' ? (
                    <button
                      onClick={handleSealDsarVault}
                      disabled={isSealingVault}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      title="Generate cryptographically signed Section 11 Personal Data Archive with 7-day expiring download token"
                    >
                      <Lock className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isSealingVault ? 'Sealing...' : 'Seal DSAR Vault'}</span>
                    </button>
                  ) : (
                    <span
                      className="px-2.5 py-1.5 text-[11px] font-medium rounded-xl border border-slate-200 bg-slate-50 text-slate-400 flex items-center gap-1.5 cursor-help"
                      title="DSAR Vault download packages are exclusively for Section 11 ACCESS requests (e.g. DPR-2026-0009). For ERASURE requests, use 'Execute Database Erasure' below."
                    >
                      <Lock className="w-3 h-3 text-slate-400" />
                      <span>DSAR Vault (Access Only)</span>
                    </span>
                  )}

                  <span className="text-xs font-medium text-slate-500">Status:</span>
                  <select
                    value={selectedRequest.status}
                    onChange={(e) => handleUpdateStatus(e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white shadow-xs"
                  >
                    <option value="INTAKE">INTAKE</option>
                    <option value="IN_REVIEW">IN_REVIEW</option>
                    <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
                    <option value="EXECUTING">EXECUTING</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>

              {/* Section 11 DSAR Vault Info if generated */}
              {(() => {
                try {
                  const meta = JSON.parse(selectedRequest.resolutionNotes || '{}');
                  if (meta.dsarVault) {
                    const vault = meta.dsarVault;
                    const downloadUrl = `${window.location.origin}/api/v1/requests/${selectedRequest.id}/dsar-vault/download?token=${vault.token}`;
                    return (
                      <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-bold text-blue-900">
                            <Lock className="w-3.5 h-3.5 text-blue-600" />
                            <span>Section 11 DSAR Vault Sealed & Active</span>
                          </div>
                          <span className="text-[10px] font-mono bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">
                            7-Day Token Active
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 font-mono truncate">
                          SHA-256 Seal: {vault.sha256Seal}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-blue-200/60">
                          <span className="text-[10px] text-slate-500">
                            Expires: {new Date(vault.expiresAt).toLocaleDateString()}
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(downloadUrl);
                              setCopiedLink(true);
                              setTimeout(() => setCopiedLink(false), 2000);
                            }}
                            className="px-2.5 py-1 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg text-blue-700 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ExternalLink className="w-3 h-3" />
                            {copiedLink ? 'Copied!' : 'Copy 7-Day Download Link'}
                          </button>
                        </div>
                      </div>
                    );
                  }
                } catch {}
                return null;
              })()}

              {/* Section 12 Requested Data Corrections Callout if present */}
              {(() => {
                try {
                  const meta = JSON.parse(selectedRequest.resolutionNotes || '{}');
                  if (meta.correction?.requestedChanges) {
                    const isApplied = !!meta.correction.appliedAt;
                    return (
                      <div className={`p-3.5 rounded-xl border text-xs space-y-2 ${isApplied ? 'bg-emerald-50/70 border-emerald-200' : 'bg-sky-50/70 border-sky-200'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className={`flex items-center gap-1.5 font-bold ${isApplied ? 'text-emerald-900' : 'text-sky-900'}`}>
                            <FileText className={`w-3.5 h-3.5 ${isApplied ? 'text-emerald-600' : 'text-sky-600'}`} />
                            <span>DPDP Section 12: Requested Data Corrections</span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isApplied ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'}`}>
                            {isApplied ? 'Applied Live to DB' : 'Awaiting Execution'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {Object.entries(meta.correction.requestedChanges).map(([col, val]: [string, any]) => (
                            <div key={col} className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/70 flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] text-slate-500">{col}:</span>
                              <span className="font-bold text-slate-900 truncate">{String(val)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }
                } catch {}
                return null;
              })()}

              {/* Section 14 Nominee Details Callout if present */}
              {(() => {
                try {
                  const meta = JSON.parse(selectedRequest.resolutionNotes || '{}');
                  if (meta.nominee) {
                    return (
                      <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 text-xs space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-purple-900">
                          <Users className="w-3.5 h-3.5 text-purple-600" />
                          <span>DPDP Section 14 Designated Nominee:</span>
                        </div>
                        <p className="text-purple-950 leading-relaxed pl-5 font-medium">
                          <strong>{meta.nominee.nomineeName}</strong> ({meta.nominee.nomineeRelationship}) · Contact: {meta.nominee.nomineeContact}
                        </p>
                      </div>
                    );
                  }
                } catch {}
                return null;
              })()}

              {/* Requester Message / Notes Callout */}
              {selectedRequest.communications?.some((c: any) => c.direction === 'INBOUND') && (
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-blue-900">
                    <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                    <span>Citizen&apos;s Submitted Notes / Scope:</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed pl-5 font-medium">
                    &ldquo;{selectedRequest.communications.find((c: any) => c.direction === 'INBOUND')?.message}&rdquo;
                  </p>
                </div>
              )}

              {/* Identity Verification Stage */}
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <UserCheck className="w-4 h-4 text-slate-500" />
                    <span>Identity Verification Stage</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Must be verified before disclosing personal data summaries.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      selectedRequest.identityVerificationStatus === 'VERIFIED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : selectedRequest.identityVerificationStatus === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {selectedRequest.identityVerificationStatus}
                  </span>

                  {selectedRequest.identityVerificationStatus !== 'VERIFIED' && (
                    <button
                      onClick={() => handleUpdateVerification('VERIFIED')}
                      className="px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs"
                    >
                      Mark Verified
                    </button>
                  )}
                  {selectedRequest.identityVerificationStatus !== 'REJECTED' && (
                    <button
                      onClick={() => handleUpdateVerification('REJECTED')}
                      className="px-3 py-1 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>

              {/* DPO Dual Approval Gate */}
              <div className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <Shield className="w-4 h-4 text-amber-600" />
                    <span>High-Impact Action Dual Approval Gate</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">
                    DPO / Officer Required
                  </span>
                </div>

                {selectedRequest.approvals?.length > 0 ? (
                  <div className="space-y-2">
                    {selectedRequest.approvals.map((appr: any) => (
                      <div
                        key={appr.id}
                        className="p-3 bg-white rounded-xl border border-amber-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900">
                            Decision: <span className={appr.decision === 'APPROVED' ? 'text-emerald-600' : appr.decision === 'REJECTED' ? 'text-rose-600' : 'text-amber-600'}>{appr.decision}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{appr.reason || 'High-impact erasure review'}</div>
                          {appr.decidedBy && (
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Decided by: {appr.decidedBy} at {new Date(appr.decidedAt).toLocaleString()}
                            </div>
                          )}
                        </div>

                        {appr.decision === 'PENDING' && (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleApprovalDecision(appr.id, 'APPROVED')}
                              className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-xs"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleApprovalDecision(appr.id, 'REJECTED')}
                              className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-xs"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Reason for requesting DPO dual approval..."
                      value={approvalReason}
                      onChange={(e) => setApprovalReason(e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-amber-200 rounded-xl text-xs bg-white"
                    />
                    <button
                      onClick={handleRequestApproval}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs rounded-xl shadow-xs"
                    >
                      Request Approval
                    </button>
                  </div>
                )}
              </div>

              {/* Direct On-Premise Data Connector Execution */}
              <div className="p-4 rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/60 to-blue-50/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                    <Database className="w-4 h-4 text-indigo-600" />
                    <span>On-Premise Data Connector Execution</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Node Active
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Directly dispatch allowlisted discovery, search, or erasure jobs targeting{' '}
                  <strong className="text-slate-900 font-mono">{selectedRequest.requesterEmail}</strong> across internal customer databases.
                </p>

                {(() => {
                  const latestSearchJob = requestJobs.find(
                    (j: any) => j.jobType === 'READ_ONLY_SEARCH' && j.status === 'COMPLETED'
                  );
                  let notesMeta: Record<string, any> = {};
                  try {
                    if (selectedRequest.resolutionNotes) {
                      notesMeta = JSON.parse(selectedRequest.resolutionNotes);
                    }
                  } catch {}

                  const searchCount =
                    typeof latestSearchJob?.resultMetadata?.matchCount === 'number'
                      ? latestSearchJob.resultMetadata.matchCount
                      : typeof notesMeta?.lastSearchMatchCount === 'number'
                      ? notesMeta.lastSearchMatchCount
                      : undefined;
                  const isZeroMatchFake = searchCount === 0 || notesMeta?.flaggedAsPotentialFake === true;
                  const hasConfirmedMatch = typeof searchCount === 'number' && searchCount > 0;
                  const hasDpoApproval = selectedRequest.approvals?.some((a: any) => a.decision === 'APPROVED');

                  return (
                    <>
                      {isZeroMatchFake && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-[11px] space-y-2">
                          <div className="font-bold flex items-center gap-1.5 text-rose-800">
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>Potential Fake / Unmatched Request (0 Database Records Found)</span>
                          </div>
                          <p className="text-rose-700 leading-relaxed">
                            No customer record matched <strong className="font-mono">{selectedRequest.requesterEmail}</strong> in your database. Correction and erasure execution are blocked.
                          </p>
                          {selectedRequest.status !== 'REJECTED' && (
                            <button
                              onClick={() => handleUpdateStatus('REJECTED')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer transition-colors"
                            >
                              <span>Reject as Fake / No Record Found</span>
                            </button>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          onClick={() => handleDispatchConnector('READ_ONLY_SEARCH')}
                          disabled={isDispatchingJob}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0b192c] hover:bg-[#132947] text-white text-xs font-semibold shadow-xs transition disabled:opacity-50 cursor-pointer"
                        >
                          <Search className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{isDispatchingJob ? 'Dispatching...' : 'Scan Database Records'}</span>
                        </button>

                        {selectedRequest.requestType === 'CORRECTION' ? (
                          (() => {
                            const canCorrect =
                              selectedRequest.identityVerificationStatus === 'VERIFIED' &&
                              hasDpoApproval &&
                              hasConfirmedMatch;
                            return (
                              <button
                                onClick={() => handleDispatchConnector('APPROVAL_GATED_CORRECTION')}
                                disabled={isDispatchingJob || !canCorrect}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer ${
                                  canCorrect
                                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                }`}
                                title={
                                  !hasConfirmedMatch
                                    ? 'Run Scan Database Records first and confirm at least 1 matching record exists'
                                    : selectedRequest.identityVerificationStatus !== 'VERIFIED'
                                    ? 'Identity must be marked VERIFIED first'
                                    : !hasDpoApproval
                                    ? 'DPO Dual Approval must be APPROVED before executing database correction'
                                    : 'Dispatch live SQL UPDATE to correct citizen record in customer database'
                                }
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Execute Database Correction</span>
                              </button>
                            );
                          })()
                        ) : (
                          (() => {
                            const canErase =
                              selectedRequest.identityVerificationStatus === 'VERIFIED' && hasConfirmedMatch;
                            return (
                              <button
                                onClick={() => handleDispatchConnector('APPROVAL_GATED_ERASURE')}
                                disabled={isDispatchingJob || !canErase}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer ${
                                  canErase
                                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                }`}
                                title={
                                  !hasConfirmedMatch
                                    ? 'Run Scan Database Records first and confirm at least 1 matching record exists'
                                    : selectedRequest.identityVerificationStatus !== 'VERIFIED'
                                    ? 'Identity must be marked VERIFIED before executing database erasure'
                                    : 'Dispatch live deletion / anonymization to customer database'
                                }
                              >
                                <Zap className="w-3.5 h-3.5" />
                                <span>Execute Database Erasure</span>
                              </button>
                            );
                          })()
                        )}
                      </div>

                      {!isZeroMatchFake && !hasConfirmedMatch && (
                        <p className="text-[10px] text-blue-800 bg-blue-50 border border-blue-200/70 rounded-lg px-2.5 py-1.5 font-medium">
                          Verification step: Click <strong>Scan Database Records</strong> first to confirm this citizen exists in your database before executing updates or erasure.
                        </p>
                      )}
                    </>
                  );
                })()}

                {selectedRequest.requestType === 'CORRECTION' &&
                  (selectedRequest.identityVerificationStatus !== 'VERIFIED' ||
                    !selectedRequest.approvals?.some((a: any) => a.decision === 'APPROVED')) && (
                    <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1.5 font-medium">
                      Gate check: Complete <strong>Identity Verification</strong> and obtain <strong>DPO Approval</strong> above to unlock live database correction.
                    </p>
                  )}

                {dispatchMessage && (
                  <div className="p-2.5 rounded-xl bg-blue-100/70 border border-blue-200 text-blue-900 text-[11px] flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin flex-shrink-0 text-blue-700" />
                    <span>{dispatchMessage}</span>
                  </div>
                )}

                {/* Real-time Connector Execution History for this Citizen */}
                {requestJobs.length > 0 && (
                  <div className="pt-2 border-t border-indigo-100 space-y-2">
                    <div className="text-[10px] font-bold text-indigo-900 uppercase tracking-wider">
                      Recent Database Executions for this Citizen:
                    </div>
                    {requestJobs.map((j) => (
                      <div
                        key={j.id}
                        className="p-2.5 rounded-lg bg-white border border-indigo-100/80 text-[11px] space-y-1 shadow-2xs"
                      >
                        <div className="flex items-center justify-between font-mono">
                          <span className="font-bold text-slate-900 flex items-center gap-1">
                            <Terminal className="w-3 h-3 text-slate-500" />
                            {j.jobType}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              j.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : j.status === 'PENDING'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {j.status}
                          </span>
                        </div>
                        <div className="text-slate-600 text-[11px]">
                          <strong>Target System:</strong> {j.dataSourceName} &bull; <strong>Node:</strong> {j.connectorName}
                        </div>
                        {j.resultMetadata && (
                          <div className="space-y-2 pt-1 border-t border-indigo-100/60">
                            {/* Query Engine Header */}
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-bold text-indigo-900 flex items-center gap-1">
                                <Code2 className="w-3.5 h-3.5 text-indigo-600" />
                                <span>In-VPC Query Orchestration Engine</span>
                              </span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                                Zero Cloud Credentials
                              </span>
                            </div>

                            {/* Live Synthesized SQL Statement */}
                            {(() => {
                              const queryToShow =
                                j.resultMetadata.executedSql ||
                                (j.jobType === 'APPROVAL_GATED_ERASURE'
                                  ? `UPDATE "customer_accounts"\nSET full_name = '[ERASED_UNDER_DPDP_SEC_12]',\n    email = CONCAT('erased-', gen_random_uuid(), '@erased.dpdp.local'),\n    phone_number = NULL, pan_number = NULL, aadhaar_number = NULL\nWHERE "email"::text = $1;`
                                  : j.jobType === 'APPROVAL_GATED_CORRECTION'
                                  ? `UPDATE "customer_accounts"\nSET ... = $1\nWHERE "email"::text = $2;`
                                  : `SELECT * FROM "${j.dataSourceName?.includes('HRMS') ? 'employees' : 'customer_accounts'}"\nWHERE "full_name" ILIKE $1 OR "email" ILIKE $1 OR "phone_number" ILIKE $1\nLIMIT 50;`);
                              const paramsToShow = j.resultMetadata.parameters || [selectedRequest.requesterEmail];
                              return (
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                                    <span className="flex items-center gap-1 font-medium">
                                      <Terminal className="w-3 h-3 text-indigo-500" />
                                      <span>Live Synthesized Prepared SQL:</span>
                                    </span>
                                    <span className="font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 text-[9px]">
                                      Bound: {JSON.stringify(paramsToShow)}
                                    </span>
                                  </div>
                                  <div className="bg-slate-950 text-emerald-400 font-mono text-[10px] p-2.5 rounded-lg border border-slate-800 overflow-x-auto whitespace-pre-wrap select-all leading-relaxed shadow-inner">
                                    {queryToShow}
                                  </div>
                                </div>
                              );
                            })()}

                            {/* Execution Telemetry Note */}
                            <div className="text-emerald-800 bg-emerald-50/80 p-1.5 rounded border border-emerald-100 text-[10px] font-mono flex items-center justify-between">
                              <span>
                                {j.resultMetadata.note ||
                                  (j.resultMetadata.rowsAffected !== undefined
                                    ? `Executed: ${j.resultMetadata.rowsAffected} row(s) updated/anonymized`
                                    : `${j.resultMetadata.matchCount || (j.resultMetadata.records ? j.resultMetadata.records.length : 0)} records found`)}
                              </span>
                              <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                                {j.resultMetadata.action || j.jobType}
                              </span>
                            </div>

                            {/* Post-Update Record Verification Preview */}
                            {j.resultMetadata.updatedRecord && (
                              <div className="space-y-1 pt-1">
                                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                                  Updated Record Verified (Live DB State):
                                </span>
                                <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-2 font-mono text-[10px] flex flex-wrap gap-x-3 gap-y-1 text-slate-800">
                                  {Object.entries(j.resultMetadata.updatedRecord).map(([k, v]: [string, any]) => (
                                    <span key={k}>
                                      <span className="text-slate-500">{k}:</span>{' '}
                                      <span className="font-bold text-emerald-950">{String(v)}</span>
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Discovered Records Preview */}
                            {j.resultMetadata.records && j.resultMetadata.records.length > 0 && (
                              <div className="space-y-1 pt-1">
                                <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                                  Discovered PII (Section 8 Minimized):
                                </span>
                                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 max-h-32 overflow-y-auto space-y-1 font-mono text-[10px]">
                                  {j.resultMetadata.records.map((rec: any, idx: number) => (
                                    <div key={idx} className="p-1 bg-white rounded border border-slate-200/60 text-slate-700 flex flex-wrap gap-x-2 gap-y-0.5">
                                      <span className="text-indigo-600 font-bold">{rec.sourceTable || 'record'}:</span>
                                      {rec.attributes && Object.entries(rec.attributes).map(([k, v]: [string, any]) => (
                                        <span key={k}>
                                          <span className="text-slate-400">{k}:</span> <span className="font-semibold text-slate-800">{String(v)}</span>
                                        </span>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Task Checklist */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <ListTodo className="w-3.5 h-3.5 text-slate-500" />
                    <span>Fulfillment Task Checklist ({selectedRequest.tasks?.length || 0})</span>
                  </h4>
                </div>

                <div className="space-y-2">
                  {selectedRequest.tasks?.map((tsk: any) => (
                    <div
                      key={tsk.id}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className={`w-4 h-4 ${tsk.status === 'COMPLETED' ? 'text-emerald-600' : 'text-slate-300'}`} />
                        <span className={tsk.status === 'COMPLETED' ? 'line-through text-slate-400 font-medium' : 'text-slate-900 font-semibold'}>
                          {tsk.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200/60">
                        {tsk.status}
                      </span>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddTask} className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Add a fulfillment action..."
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-medium"
                  >
                    Add Task
                  </button>
                </form>
              </div>

              {/* Official Communications Feed */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                  <span>Communications with Data Principal</span>
                </h4>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedRequest.communications?.map((comm: any) => (
                    <div key={comm.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              comm.direction === 'INBOUND'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {comm.direction === 'INBOUND' ? 'Citizen Note' : 'Official Notice'}
                          </span>
                          <span className="font-bold text-slate-800">{comm.subject}</span>
                        </div>
                        <span>{new Date(comm.sentAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-slate-600 leading-relaxed pl-1">{comm.message}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendComm} className="space-y-2 pt-1">
                  <input
                    type="text"
                    required
                    placeholder="Subject line..."
                    value={commSubject}
                    onChange={(e) => setCommSubject(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
                  />
                  <div className="flex gap-2">
                    <textarea
                      required
                      rows={2}
                      placeholder="Message to requester..."
                      value={commMessage}
                      onChange={(e) => setCommMessage(e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold self-end flex items-center gap-1 shadow-xs"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400 text-xs">
              Select a request from the queue to review.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
