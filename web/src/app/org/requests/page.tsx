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
} from 'lucide-react';

export default function RequestsManagementPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);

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

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/requests');
      const data = await res.json();
      setRequests(data.requests || []);
      if (data.requests?.length > 0 && !selectedRequest) {
        setSelectedRequest(data.requests[0]);
      } else if (selectedRequest) {
        const found = data.requests.find((r: any) => r.id === selectedRequest.id);
        if (found) setSelectedRequest(found);
      }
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
    const res = await fetch(`/api/v1/requests/${selectedRequest.id}/approvals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        approvalId,
        decision,
        reason: decision === 'APPROVED' ? 'Approved by authorized officer' : 'Rejected after policy review',
      }),
    });

    if (res.ok) {
      await fetchRequests();
    }
  };

  const handleRequestApproval = async () => {
    if (!selectedRequest) return;
    const res = await fetch(`/api/v1/requests/${selectedRequest.id}/approvals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reason: approvalReason || 'Dual approval requested for high-impact action',
      }),
    });

    if (res.ok) {
      setApprovalReason('');
      await fetchRequests();
    }
  };

  const filteredRequests = requests.filter((r) => {
    const matchesStatus = !statusFilter || r.status === statusFilter;
    const matchesType = !typeFilter || r.requestType === typeFilter;
    const matchesRef =
      !searchRef ||
      r.referenceNumber.toLowerCase().includes(searchRef.toLowerCase()) ||
      r.requesterName.toLowerCase().includes(searchRef.toLowerCase());
    return matchesStatus && matchesType && matchesRef;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
            DPDP Section 11-14 Workflows
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Data Principal Requests Management
          </h1>
          <p className="text-xs text-slate-500">
            Intake verification, task assignment, dual-approvals, and auditable resolution.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchRequests}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Workspace: 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Requests Queue (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Filter Bar */}
          <div className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/50">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchRef}
                onChange={(e) => setSearchRef(e.target.value)}
                placeholder="Search reference or requester..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2 py-1 border border-slate-300 rounded bg-white"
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
                className="px-2 py-1 border border-slate-300 rounded bg-white"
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
                  className={`w-full text-left p-4 transition flex flex-col space-y-1.5 ${
                    isSelected
                      ? 'bg-indigo-50/70 border-l-4 border-indigo-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-indigo-700">
                      {req.referenceNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        req.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.status === 'PENDING_APPROVAL'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>

                  <div className="font-semibold text-xs text-slate-900">{req.requesterName}</div>
                  <div className="text-[11px] text-slate-500">{req.requesterEmail}</div>

                  <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400">
                    <span className="font-semibold text-slate-600">{req.requestType}</span>
                    <span>Due: {new Date(req.dueAt).toLocaleDateString()}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Active Request Detail & Actions (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {selectedRequest ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-mono text-slate-400 font-semibold">
                    ACTIVE REQUEST
                  </span>
                  <h2 className="text-xl font-bold font-mono text-indigo-700">
                    {selectedRequest.referenceNumber}
                  </h2>
                  <div className="text-xs text-slate-600">
                    Requester: <strong>{selectedRequest.requesterName}</strong> ({selectedRequest.requesterEmail})
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-slate-500">Status:</span>
                  <select
                    value={selectedRequest.status}
                    onChange={(e) => handleUpdateStatus(e.target.value)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="INTAKE">INTAKE</option>
                    <option value="IN_REVIEW">IN_REVIEW</option>
                    <option value="TASKS_PENDING">TASKS_PENDING</option>
                    <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
                    <option value="EXECUTING">EXECUTING</option>
                    <option value="VERIFYING">VERIFYING</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>

              {/* Identity Verification Control */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                    <UserCheck className="w-4 h-4 text-indigo-600" />
                    <span>Identity Verification Stage</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Must be verified before disclosing personal data summaries.
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <span
                    className={`font-semibold px-2.5 py-1 rounded text-[11px] ${
                      selectedRequest.identityVerificationStatus === 'VERIFIED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : selectedRequest.identityVerificationStatus === 'REJECTED'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {selectedRequest.identityVerificationStatus}
                  </span>

                  <button
                    onClick={() => handleUpdateVerification('VERIFIED')}
                    className="px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold text-[11px] hover:bg-indigo-500"
                  >
                    Mark Verified
                  </button>
                  <button
                    onClick={() => handleUpdateVerification('REJECTED')}
                    className="px-2 py-1 rounded bg-slate-200 text-slate-700 text-[11px] hover:bg-slate-300"
                  >
                    Reject
                  </button>
                </div>
              </div>

              {/* Dual Approval Gate (DPO / Officer) */}
              <div className="border border-amber-200 bg-amber-50/50 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-xs text-amber-900 flex items-center space-x-1.5">
                    <Shield className="w-4 h-4 text-amber-600" />
                    <span>High-Impact Action Dual Approval Gate</span>
                  </div>
                  <span className="text-[10px] text-amber-700 font-semibold px-2 py-0.5 rounded bg-amber-100">
                    DPO / Officer Required
                  </span>
                </div>

                {selectedRequest.approvals && selectedRequest.approvals.length > 0 ? (
                  <div className="space-y-2">
                    {selectedRequest.approvals.map((app: any) => (
                      <div
                        key={app.id}
                        className="p-3 bg-white rounded-lg border border-amber-200 text-xs flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            Decision: <strong className={app.decision === 'APPROVED' ? 'text-emerald-600' : app.decision === 'REJECTED' ? 'text-red-600' : 'text-amber-600'}>{app.decision}</strong>
                          </div>
                          <div className="text-[11px] text-slate-500">{app.reason}</div>
                          {app.decidedBy && (
                            <div className="text-[10px] text-slate-400">
                              Decided by: {app.decidedBy} at {new Date(app.decidedAt).toLocaleString()}
                            </div>
                          )}
                        </div>

                        {app.decision === 'PENDING' && (
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => handleApprovalDecision(app.id, 'APPROVED')}
                              className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-500"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleApprovalDecision(app.id, 'REJECTED')}
                              className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold text-xs hover:bg-rose-500"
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
                      value={approvalReason}
                      onChange={(e) => setApprovalReason(e.target.value)}
                      placeholder="Reason for requesting DPO dual approval..."
                      className="flex-1 px-3 py-1.5 border border-amber-300 rounded-lg text-xs bg-white"
                    />
                    <button
                      onClick={handleRequestApproval}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-500"
                    >
                      Request Approval
                    </button>
                  </div>
                )}
              </div>

              {/* Operational Tasks Checklist */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                  <span className="flex items-center space-x-1.5">
                    <ListTodo className="w-4 h-4 text-indigo-600" />
                    <span>Fulfillment Task Checklist ({selectedRequest.tasks?.length || 0})</span>
                  </span>
                </div>

                <div className="space-y-2">
                  {selectedRequest.tasks?.map((t: any) => (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2">
                        <CheckCircle2
                          className={`w-4 h-4 ${
                            t.status === 'COMPLETED' ? 'text-emerald-600' : 'text-slate-300'
                          }`}
                        />
                        <span className={t.status === 'COMPLETED' ? 'line-through text-slate-400' : 'text-slate-800'}>
                          {t.title}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">{t.status}</span>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddTask} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Add a fulfillment action..."
                    className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700"
                  >
                    Add Task
                  </button>
                </form>
              </div>

              {/* Requester Communications */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                  <span className="flex items-center space-x-1.5">
                    <MessageSquare className="w-4 h-4 text-indigo-600" />
                    <span>Communications with Data Principal</span>
                  </span>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedRequest.communications?.map((c: any) => (
                    <div key={c.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span>{c.subject}</span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(c.sentAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-600">{c.message}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendComm} className="space-y-2 pt-2">
                  <input
                    type="text"
                    value={commSubject}
                    onChange={(e) => setCommSubject(e.target.value)}
                    placeholder="Subject line..."
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commMessage}
                      onChange={(e) => setCommMessage(e.target.value)}
                      placeholder="Message to requester..."
                      className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 flex items-center space-x-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
              Select a request from the left queue to inspect details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
