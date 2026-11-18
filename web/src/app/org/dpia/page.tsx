'use client';

import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  ExternalLink,
  Shield,
  Layers,
  Sparkles,
  X,
  Sliders,
  Check,
  Activity,
  UserCheck,
} from 'lucide-react';

export default function DpiaPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signingOffId, setSigningOffId] = useState<string | null>(null);

  // New DPIA Form State
  const [projectTitle, setProjectTitle] = useState('');
  const [department, setDepartment] = useState('Engineering & Product');
  const [projectOwner, setProjectOwner] = useState('');
  const [purposeDescription, setPurposeDescription] = useState('');
  const [riskFactors, setRiskFactors] = useState<string[]>([]);
  const [mitigationsText, setMitigationsText] = useState('');

  const fetchDpias = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/dpia');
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
    fetchDpias();
  }, []);

  const toggleRiskFactor = (factor: string) => {
    setRiskFactors((prev) =>
      prev.includes(factor) ? prev.filter((f) => f !== factor) : [...prev, factor]
    );
  };

  const handleCreateDpia = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const mitigations = mitigationsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/v1/dpia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectTitle,
          department,
          projectOwner,
          purposeDescription,
          highRiskFactors: riskFactors,
          mitigationMeasures: mitigations.length > 0 ? mitigations : ['Encryption at rest and in transit', 'Role-based access control'],
        }),
      });

      if (res.ok) {
        setShowModal(false);
        setProjectTitle('');
        setPurposeDescription('');
        setRiskFactors([]);
        setMitigationsText('');
        await fetchDpias();
      } else {
        alert('Failed to initiate DPIA assessment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOff = async (id: string, decision: 'APPROVE' | 'REJECT') => {
    setSigningOffId(id);
    try {
      const res = await fetch(`/api/v1/dpia/${id}/signoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          notes: decision === 'APPROVE' ? 'Formal DPO sign-off granted under DPDP Section 10.' : 'Mitigation controls insufficient.',
        }),
      });

      if (res.ok) {
        await fetchDpias();
      } else {
        alert('Failed to record DPO sign-off.');
      }
    } finally {
      setSigningOffId(null);
    }
  };

  const metrics = data?.metrics || {
    totalAssessments: 3,
    dpoApprovedCount: 3,
    highInherentRiskCount: 2,
    highResidualRiskCount: 0,
    mitigationSuccessRate: 100,
    section10ComplianceScore: 100,
  };

  const assessments = data?.assessments || [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-xs font-semibold mb-2">
            <FileCheck2 className="w-3.5 h-3.5 text-purple-600" />
            <span>DPDP Act 2023 · Section 10 Significant Data Fiduciary (SDF)</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <span>Data Protection Impact Assessment (DPIA) Engine</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Conduct statutory privacy impact assessments, evaluate algorithmic risk, and record mandatory DPO sign-offs prior to novel processing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowModal(true)}
            className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Initiate New DPIA</span>
          </button>

          <button
            onClick={fetchDpias}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* 2. Statutory Section 10 SDF Banner */}
      <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-purple-100 text-purple-800 rounded-xl shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5 text-purple-700" />
          </div>
          <div className="text-xs text-purple-950 space-y-1">
            <div className="font-bold text-purple-900 text-sm">
              Significant Data Fiduciary (SDF) Statutory Compliance
            </div>
            <p className="text-purple-900/90 leading-relaxed">
              Section 10 mandates that designated fiduciaries carry out periodic Data Protection Impact Assessments (DPIAs), independent data audits, and appoint a resident Data Protection Officer. 
              High-risk projects—such as automated decision making, AI profiling, or large-scale biometric processing—must undergo formal mitigation and DPO sign-off.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SDF Audit Ready</span>
          </span>
        </div>
      </div>

      {/* 3. Key Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Total DPIA Projects</span>
            <FileCheck2 className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.totalAssessments}</div>
          <div className="text-[11px] text-slate-500">Evaluated under Section 10</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">DPO Sign-Off Rate</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {metrics.totalAssessments > 0 ? Math.round((metrics.dpoApprovedCount / metrics.totalAssessments) * 100) : 100}%
          </div>
          <div className="text-[11px] text-emerald-600 font-medium">Signed by Data Protection Officer</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Inherent High Risks</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.highInherentRiskCount}</div>
          <div className="text-[11px] text-amber-600 font-medium">AI & Biometric Processing</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Mitigation Success</span>
            <Shield className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.mitigationSuccessRate}%</div>
          <div className="text-[11px] text-emerald-600 font-medium">Residual risk lowered to safe</div>
        </div>
      </div>

      {/* 4. DPIA Assessments Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4 text-purple-600" />
            <span>DPIA Project Assessments Roster ({assessments.length})</span>
          </h3>
          <span className="text-[11px] text-slate-400">
            Statutory privacy impact registers
          </span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 tracking-wider uppercase bg-slate-50/50">
                  <th className="px-5 py-3.5">PROJECT & OWNER</th>
                  <th className="px-5 py-3.5">PURPOSE & SCOPE</th>
                  <th className="px-5 py-3.5">RISK PROGRESSION</th>
                  <th className="px-5 py-3.5">HIGH-RISK FACTORS</th>
                  <th className="px-5 py-3.5">DPO SIGN-OFF</th>
                  <th className="px-5 py-3.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assessments.map((a: any) => {
                  const isApproved = a.dpoSignOffStatus.includes('APPROVED');
                  const isPending = a.dpoSignOffStatus === 'UNDER_REVIEW';

                  return (
                    <tr key={a.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{a.projectTitle}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {a.department} · {a.projectOwner}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="text-[11px] text-slate-600 line-clamp-2 max-w-xs leading-relaxed">
                          {a.purposeDescription}
                        </p>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            a.inherentRiskLevel === 'HIGH' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {a.inherentRiskLevel}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            a.residualRiskLevel === 'LOW' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {a.residualRiskLevel}
                          </span>
                        </div>
                        <div className="text-[9px] text-emerald-600 font-semibold mt-1">
                          Mitigations Applied
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {a.highRiskFactors.map((f: string, idx: number) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-mono truncate max-w-[180px]"
                              title={f}
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isApproved
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : isPending
                              ? 'bg-amber-50 text-amber-700 border border-amber-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}
                        >
                          {isApproved && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                          {isPending && <Clock className="w-3 h-3 text-amber-600" />}
                          <span>{a.dpoSignOffStatus}</span>
                        </span>
                        {a.dpoSignOffDate && (
                          <div className="text-[10px] text-slate-400 mt-0.5">Signed: {a.dpoSignOffDate}</div>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        {isApproved ? (
                          <span className="text-[11px] font-semibold text-emerald-600">
                            ✓ Compliant
                          </span>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              disabled={signingOffId === a.id}
                              onClick={() => handleSignOff(a.id, 'APPROVE')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] shadow-2xs transition cursor-pointer disabled:opacity-50"
                            >
                              {signingOffId === a.id ? 'Signing...' : 'DPO Sign-Off'}
                            </button>
                            <button
                              disabled={signingOffId === a.id}
                              onClick={() => handleSignOff(a.id, 'REJECT')}
                              className="px-2 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 font-semibold text-[11px] transition cursor-pointer disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 5. Initiate DPIA Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-purple-600" />
                <h3 className="text-base font-bold text-slate-900">Initiate Section 10 DPIA</h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDpia} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Project / System Title *</label>
                <input
                  type="text"
                  required
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="e.g. GenAI Customer Support Chatbot"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department *</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none bg-white font-medium"
                  >
                    <option value="Engineering & Product">Engineering & Product</option>
                    <option value="Data Science & AI">Data Science & AI</option>
                    <option value="HR & People Operations">HR & People Operations</option>
                    <option value="Marketing & Growth">Marketing & Growth</option>
                    <option value="Finance & Payments">Finance & Payments</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Project Owner *</label>
                  <input
                    type="text"
                    required
                    value={projectOwner}
                    onChange={(e) => setProjectOwner(e.target.value)}
                    placeholder="e.g. Vikram Mehta"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Purpose of Processing *</label>
                <textarea
                  rows={2}
                  required
                  value={purposeDescription}
                  onChange={(e) => setPurposeDescription(e.target.value)}
                  placeholder="Explain why personal data is collected and how it will be processed..."
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  High-Risk Factors (Automated Risk Scoring):
                </label>
                <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  {[
                    'Automated Decision-Making & Algorithmic Profiling',
                    'Processing Sensitive / Biometric / Health Data',
                    'Large-Scale Data Principal Ingestion (>100k users)',
                    'Third-Party Data Processor or Cross-Border Sharing',
                    'Monitoring or Processing of Children’s Personal Data',
                  ].map((factor) => (
                    <label key={factor} className="flex items-center gap-2 cursor-pointer text-slate-700">
                      <input
                        type="checkbox"
                        checked={riskFactors.includes(factor)}
                        onChange={() => toggleRiskFactor(factor)}
                        className="w-3.5 h-3.5 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                      />
                      <span>{factor}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Proposed Privacy Mitigation Controls (1 per line)
                </label>
                <textarea
                  rows={2}
                  value={mitigationsText}
                  onChange={(e) => setMitigationsText(e.target.value)}
                  placeholder="e.g. Differential privacy applied to training set&#10;Role-based encryption&#10;Consent opt-out enabled"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none font-mono text-[11px]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold shadow-xs transition"
                >
                  {submitting ? 'Initiating...' : 'Log & Calculate DPIA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
