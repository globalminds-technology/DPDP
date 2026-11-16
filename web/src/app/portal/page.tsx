'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Shield,
  ArrowRight,
  Send,
  HelpCircle,
  Lock,
  ExternalLink,
  Building2,
} from 'lucide-react';

export default function DataPrincipalPortalPage() {
  const [activeTab, setActiveTab] = useState<'submit' | 'track'>('submit');

  // Organizations
  const [organizations, setOrganizations] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');

  // Submission Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [requestType, setRequestType] = useState('ACCESS');
  const [priority, setPriority] = useState('MEDIUM');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Tracking State
  const [searchRef, setSearchRef] = useState('');
  const [trackedRequest, setTrackedRequest] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/portal')
      .then((res) => res.json())
      .then((data) => {
        if (data.organizations && data.organizations.length > 0) {
          setOrganizations(data.organizations);
          setSelectedOrgId(data.organizations[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/v1/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: selectedOrgId || undefined,
          requesterName: fullName,
          requesterEmail: email,
          requesterPhone: phone,
          requestType,
          priority,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSubmittedRef(data.request.referenceNumber);
        setFullName('');
        setEmail('');
        setPhone('');
      } else {
        alert(data.error || 'Failed to submit request');
      }
    } catch {
      alert('Network error submitting request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchRef.trim()) return;

    setIsSearching(true);
    setSearchError(null);
    setTrackedRequest(null);

    try {
      const res = await fetch(`/api/v1/requests?reference=${encodeURIComponent(searchRef.trim())}`);
      const data = await res.json();
      if (res.ok && data.requests && data.requests.length > 0) {
        setTrackedRequest(data.requests[0]);
      } else {
        setSearchError('No request found with this reference number.');
      }
    } catch {
      setSearchError('Failed to look up request.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm text-center space-y-3">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
          <Shield className="w-3.5 h-3.5" />
          <span>Data Principal Rights Portal (DPDP Act, 2023)</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Exercise Your Personal Data Rights
        </h1>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">
          Under the Digital Personal Data Protection Act, you have the right to access summaries of personal data,
          request correction, demand erasure of unneeded records, or lodge a grievance.
        </p>

        {/* Tab Controls */}
        <div className="inline-flex rounded-lg p-1 bg-slate-100 border border-slate-200 mt-4">
          <button
            onClick={() => setActiveTab('submit')}
            className={`px-5 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'submit' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Submit New Request
          </button>
          <button
            onClick={() => setActiveTab('track')}
            className={`px-5 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'track' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Track Existing Request
          </button>
        </div>
      </div>

      {/* Tab 1: Submit Form */}
      {activeTab === 'submit' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm">
          {submittedRef ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Request Successfully Registered!</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Your request has been logged. Please save your unique tracking reference number:
              </p>
              <div className="inline-block px-5 py-3 rounded-lg bg-slate-900 text-indigo-300 font-mono text-lg font-bold tracking-wider">
                {submittedRef}
              </div>
              <div className="pt-4 flex justify-center gap-3">
                <button
                  onClick={() => {
                    setSearchRef(submittedRef);
                    setActiveTab('track');
                  }}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition"
                >
                  Track This Request Now
                </button>
                <button
                  onClick={() => setSubmittedRef(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {organizations.length > 0 && (
                <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <label className="block text-xs font-bold text-slate-800">
                      Target Organization (Data Fiduciary) *
                    </label>
                    <span className="text-[11px] text-slate-500">
                      Select which organization holds your personal data
                    </span>
                  </div>
                  <select
                    value={selectedOrgId}
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name} (/portal/{org.slug})
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const matched = organizations.find((o) => o.id === selectedOrgId);
                    if (!matched) return null;
                    return (
                      <div className="pt-1 flex items-center justify-between text-[11px] text-slate-600">
                        <span>Direct tenant link: <code className="font-mono text-indigo-700 font-semibold">/portal/{matched.slug}</code></span>
                        <Link
                          href={`/portal/${matched.slug}`}
                          className="text-indigo-600 font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          <span>Open Branded Portal</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Legal Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Registered Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. priya.sharma@example.com"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contact Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Request Category (DPDP Section 11-14) *
                  </label>
                  <select
                    value={requestType}
                    onChange={(e) => setRequestType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  >
                    <option value="ACCESS">Access & Summary of Personal Data</option>
                    <option value="CORRECTION">Correction & Updating of Inaccurate Data</option>
                    <option value="ERASURE">Erasure / Deletion of Personal Data</option>
                    <option value="NOMINATION">Nomination of Nominee in Case of Death/Incapacity</option>
                    <option value="GRIEVANCE">Grievance Redressal with DPO</option>
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start space-x-3">
                <Lock className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900">Identity Verification Notice</div>
                  <p>
                    In accordance with DPDP rules, we may verify your identity using one-time verification
                    codes or official identifier match before releasing personal data summaries or executing erasure.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md transition disabled:opacity-50"
              >
                {isSubmitting ? 'Registering Request...' : 'Submit Request'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Tab 2: Track Form */}
      {activeTab === 'track' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <form onSubmit={handleTrack} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchRef}
                  onChange={(e) => setSearchRef(e.target.value)}
                  placeholder="Enter tracking reference (e.g. DPR-2026-0001)"
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg text-xs font-mono uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-500 transition disabled:opacity-50"
              >
                {isSearching ? 'Searching...' : 'Lookup'}
              </button>
            </form>

            {searchError && (
              <div className="mt-3 p-3 rounded-lg bg-red-50 text-red-700 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4" />
                <span>{searchError}</span>
              </div>
            )}
          </div>

          {/* Tracked Request Details */}
          {trackedRequest && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-mono font-semibold text-slate-400">
                    REFERENCE NUMBER
                  </span>
                  <h3 className="text-xl font-bold font-mono text-indigo-600">
                    {trackedRequest.referenceNumber}
                  </h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Filed on {new Date(trackedRequest.createdAt).toLocaleDateString()} for{' '}
                    <strong>{trackedRequest.requesterName}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      trackedRequest.status === 'COMPLETED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : trackedRequest.status === 'REJECTED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    STATUS: {trackedRequest.status}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      trackedRequest.identityVerificationStatus === 'VERIFIED'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Identity: {trackedRequest.identityVerificationStatus}
                  </span>
                </div>
              </div>

              {/* Progress Stepper */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Request Processing Timeline
                </h4>
                <div className="border-l-2 border-indigo-200 pl-4 space-y-4">
                  {trackedRequest.statusEvents && trackedRequest.statusEvents.length > 0 ? (
                    trackedRequest.statusEvents.map((evt: any, idx: number) => (
                      <div key={idx} className="relative">
                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-600 ring-4 ring-white" />
                        <div className="text-xs font-semibold text-slate-900">
                          {evt.toStatus} — {evt.reason || 'Status update'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(evt.occurredAt).toLocaleString()}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-slate-500">Request in intake queue.</div>
                  )}
                </div>
              </div>

              {/* Official Communications */}
              {trackedRequest.communications && trackedRequest.communications.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Official Communications from Compliance Officer
                  </h4>
                  <div className="space-y-2">
                    {trackedRequest.communications.map((c: any) => (
                      <div key={c.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <div className="flex items-center justify-between font-semibold text-slate-900 mb-1">
                          <span>{c.subject}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(c.sentAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-slate-600">{c.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

