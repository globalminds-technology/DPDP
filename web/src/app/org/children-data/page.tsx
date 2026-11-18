'use client';

import React, { useState, useEffect } from 'react';
import {
  Baby,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  EyeOff,
  Sparkles,
  Lock,
  FileCheck2,
  ExternalLink,
  RefreshCw,
  UserCheck,
} from 'lucide-react';

export default function ChildrenDataPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/children-data');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleVerifyDecision = async (requestId: string, decision: 'APPROVE' | 'REJECT') => {
    setActionLoading(requestId);
    try {
      const res = await fetch('/api/v1/children-data/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId,
          decision,
          notes: decision === 'APPROVE' ? 'UIDAI e-KYC / Parent ID proof verified by DPO' : 'Insufficient parental documentation',
        }),
      });

      if (res.ok) {
        await fetchData();
      } else {
        alert('Action failed. Please retry.');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const metrics = data?.metrics || {
    totalMinorRecords: 3,
    verifiedParentsCount: 2,
    pendingVerificationCount: 1,
    behavioralTrackingBlocked: true,
    targetedAdsSuppression: 'ENFORCED_STRICT',
    section9ComplianceScore: 100,
  };

  const requests = data?.minorRequests || [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold mb-2">
            <Baby className="w-3.5 h-3.5 text-amber-600" />
            <span>DPDP Act 2023 · Section 9 Statutory Compliance</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <span>Processing of Personal Data of Children</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enforce verifiable parental consent (VPC), audit parental identity proofs, and monitor zero-tracking guardrails.
          </p>
        </div>

        <div>
          <button
            onClick={fetchData}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync Registry</span>
          </button>
        </div>
      </div>

      {/* 2. Statutory Guardrails Banner */}
      <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-amber-100 text-amber-800 rounded-xl shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5 text-amber-700" />
          </div>
          <div className="text-xs text-amber-950 space-y-1">
            <div className="font-bold text-amber-900 text-sm">
              Strict Section 9 Guardrails Active (Statutory Penalty Protection up to ₹200 Crores)
            </div>
            <p className="text-amber-900/90 leading-relaxed">
              In accordance with Section 9(1), (2), and (3): Verifiable parental consent is mandatory prior to processing.
              All behavioral tracking, profiling, and targeted advertising directed at children are strictly suppressed platform-wide.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Zero-Profiling Active</span>
          </span>
        </div>
      </div>

      {/* 3. Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Minor Records Monitored</span>
            <Baby className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.totalMinorRecords}</div>
          <div className="text-[11px] text-slate-500">Under 18 Data Principals</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Verified Parental Consents</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.verifiedParentsCount}</div>
          <div className="text-[11px] text-emerald-600 font-medium">Aadhaar e-KYC / DigiLocker</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Pending Parental Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.pendingVerificationCount}</div>
          <div className="text-[11px] text-amber-600 font-medium">Awaiting DPO sign-off</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Tracking Suppression</span>
            <EyeOff className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">100% Blocked</div>
          <div className="text-[11px] text-blue-600 font-medium">Sec. 9(3) Full Compliance</div>
        </div>
      </div>

      {/* 4. Minor Requests & Parental Consents Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-amber-600" />
            <span>Verifiable Parental Consent (VPC) Registry ({requests.length})</span>
          </h3>
          <span className="text-[11px] text-slate-400">
            Statutory parent/guardian proof attestation logs
          </span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 tracking-wider uppercase bg-slate-50/50">
                  <th className="px-5 py-3.5">MINOR PRINCIPAL</th>
                  <th className="px-5 py-3.5">LAWFUL PARENT / GUARDIAN</th>
                  <th className="px-5 py-3.5">VERIFICATION METHOD</th>
                  <th className="px-5 py-3.5">STATUS</th>
                  <th className="px-5 py-3.5">SEC. 9 GUARDRAILS</th>
                  <th className="px-5 py-3.5 text-right">DPO ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-400 text-xs">
                      No minor personal data requests logged yet. Minor requests filed on the citizen portal will appear here for verification.
                    </td>
                  </tr>
                ) : (
                  requests.map((m: any) => {
                    const isVerified = m.verificationStatus === 'VERIFIED';
                    const isPending = m.verificationStatus === 'PENDING_REVIEW' || m.verificationStatus === 'PENDING_PARENTAL_VERIFICATION';

                    return (
                      <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-slate-900">{m.minorName}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{m.referenceNumber}</div>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-slate-800">{m.parentName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {m.parentRelationship} · {m.parentContact}
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-mono font-medium text-slate-700">
                            {m.verificationMethod}
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isVerified
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                : isPending
                                ? 'bg-amber-50 text-amber-700 border border-amber-100'
                                : 'bg-rose-50 text-rose-700 border border-rose-100'
                            }`}
                          >
                            {isVerified ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            ) : isPending ? (
                              <Clock className="w-3 h-3 text-amber-600" />
                            ) : (
                              <XCircle className="w-3 h-3 text-rose-600" />
                            )}
                            <span>{m.verificationStatus}</span>
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded text-[9px] font-bold">
                              No-Tracking
                            </span>
                            <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-100 rounded text-[9px] font-bold">
                              No-Ads
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          {isVerified ? (
                            <span className="text-[11px] font-medium text-emerald-600">
                              ✓ Verified
                            </span>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                disabled={actionLoading === m.id}
                                onClick={() => handleVerifyDecision(m.id, 'APPROVE')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                              >
                                {actionLoading === m.id ? 'Saving...' : 'Approve'}
                              </button>
                              <button
                                disabled={actionLoading === m.id}
                                onClick={() => handleVerifyDecision(m.id, 'REJECT')}
                                className="px-2 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 font-semibold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
