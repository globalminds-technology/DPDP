'use client';

import React, { useState, useEffect } from 'react';
import {
  Clock,
  Shield,
  AlertTriangle,
  Play,
  CheckCircle2,
  FileCheck,
  Lock,
  RefreshCw,
  Plus,
  Eye,
} from 'lucide-react';

export default function RetentionManagementPage() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [activeReviewDetails, setActiveReviewDetails] = useState<any | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [polRes, revRes] = await Promise.all([
        fetch('/api/v1/retention-policies'),
        fetch('/api/v1/retention-reviews'),
      ]);
      const [polData, revData] = await Promise.all([
        polRes.ok ? polRes.json().catch(() => ({})) : Promise.resolve({}),
        revRes.ok ? revRes.json().catch(() => ({})) : Promise.resolve({}),
      ]);
      setPolicies(polData?.policies || []);
      setReviews(revData?.reviews || []);
    } catch {
      // Ignore transient/aborted network errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStartDryRun = async (policyId: string) => {
    setSimulating(true);
    try {
      const res = await fetch('/api/v1/retention-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ policyId, action: 'START_DRY_RUN' }),
      });
      if (res.ok) {
        const data = await res.json();
        await fetchData();
        try {
          const parsed = JSON.parse(data.review.candidateDetails);
          setActiveReviewDetails({ ...data.review, candidates: parsed });
        } catch {
          // ignore
        }
      }
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-purple-600 uppercase tracking-wider">
            DPDP Section 4.6 & Section 5.4 Safeguards
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Retention Policies & Controlled Deletion
          </h1>
          <p className="text-xs text-slate-500">
            Automated dry-run review, legal-hold exception checking, and dual approval-gated erasure.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchData}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Safety Notice Banner */}
      <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-200 text-xs text-purple-950 flex items-start space-x-3">
        <Lock className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold">Zero Data Loss Policy — Dry-Run Safety Boundary</div>
          <p className="text-purple-900 leading-relaxed">
            By architectural design (Section 5.4), production deletions are disabled by default.
            Retention reviews must first run in <strong>Dry-Run Mode</strong> to audit affected record scopes,
            validate against active legal holds, and obtain dual DPO approval before any connector erasure job is generated.
          </p>
        </div>
      </div>

      {/* Retention Policies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {policies.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{p.name}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {p.status}
                </span>
              </div>

              <div className="font-mono text-xs text-slate-500">Scope: {p.scope}</div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-2">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400">RETENTION DURATION</span>
                  <div className="font-bold text-slate-800">{p.retentionDays} Days</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400">REVIEW INTERVAL</span>
                  <div className="font-bold text-slate-800">{p.reviewInterval}</div>
                </div>
              </div>

              {/* Legal Hold alert if active */}
              {p.exceptions && p.exceptions.length > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span className="text-[11px] font-medium">
                    Legal Hold Active: {p.exceptions[0].reason}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Owner: {p.owner}</span>
              <button
                disabled={simulating}
                onClick={() => handleStartDryRun(p.id)}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow transition disabled:opacity-50"
              >
                <Play className="w-3 h-3" />
                <span>Simulate Dry-Run</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Review Queue & Dry-Run Inspector */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="font-bold text-slate-900 text-sm">
            Retention Reviews & Dry-Run Audit Results ({reviews.length})
          </div>
          <span className="text-xs text-slate-400 font-mono">Simulated Scopes</span>
        </div>

        <div className="space-y-3">
          {reviews.map((r) => {
            let candidates: any[] = [];
            try {
              candidates = JSON.parse(r.candidateDetails || '[]');
            } catch {
              candidates = [];
            }

            return (
              <div
                key={r.id}
                className="p-4 rounded-xl border border-slate-200 hover:border-purple-300 transition space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="font-bold text-xs text-slate-900">
                      Policy: {r.policy?.name || 'General Retention'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Initiated by <strong>{r.reviewedBy}</strong> on{' '}
                      {new Date(r.startedAt).toLocaleString()}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
                      STATUS: {r.status}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                      {r.candidateCount} Candidate Records
                    </span>
                  </div>
                </div>

                {/* Candidate Records Preview Table */}
                {candidates.length > 0 && (
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 text-xs space-y-2">
                    <div className="font-semibold text-slate-700 text-[11px]">
                      Dry-Run Sample Audit Preview:
                    </div>
                    <div className="divide-y divide-slate-200">
                      {candidates.map((c: any, idx: number) => (
                        <div key={idx} className="py-1.5 flex items-center justify-between text-[11px]">
                          <span className="font-mono text-slate-800">{c.id || c.leadId}</span>
                          <span className="text-slate-500">Age: {c.ageDays || '380+'} days</span>
                          {c.legalHold ? (
                            <span className="text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                              LOCKED: {c.holdReason || 'Statutory Hold'}
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              Eligible for Controlled Review
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

