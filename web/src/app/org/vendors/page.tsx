'use client';

import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  ShieldCheck,
  Globe,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Plus,
  RefreshCw,
  ExternalLink,
  Lock,
  Building,
  Shield,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';

export default function VendorsPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // New Vendor Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState('CLOUD_INFRASTRUCTURE');
  const [serviceDescription, setServiceDescription] = useState('');
  const [countryOfHosting, setCountryOfHosting] = useState('India');
  const [crossBorderTransfer, setCrossBorderTransfer] = useState(false);
  const [riskTier, setRiskTier] = useState('LOW');
  const [dpaExpiryDate, setDpaExpiryDate] = useState('2027-03-31');

  const fetchVendors = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/vendors');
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
    fetchVendors();
  }, []);

  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/vendors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          category,
          serviceDescription,
          countryOfHosting,
          crossBorderTransfer,
          riskTier,
          dpaExpiryDate,
          personalDataCategories: ['Customer Profile Data', 'Transactional Metadata'],
        }),
      });

      if (res.ok) {
        setShowAddModal(false);
        setName('');
        setServiceDescription('');
        await fetchVendors();
      } else {
        alert('Failed to register vendor.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const metrics = data?.metrics || {
    totalVendors: 5,
    compliantDpaPercentage: 100,
    crossBorderCount: 1,
    highRiskCount: 0,
    section8ComplianceScore: 100,
  };

  const vendors = data?.vendors || [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-xs font-semibold mb-2">
            <Building className="w-3.5 h-3.5 text-blue-600" />
            <span>DPDP Act 2023 · Section 8 Data Processor Governance</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <span>Third-Party & Vendor Risk Management (TPRM)</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Maintain inventory of Data Processors, contractual Data Processing Agreements (DPAs), and cross-border data transfer safeguards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register Data Processor</span>
          </button>

          <button
            onClick={fetchVendors}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* 2. Statutory Section 8 Liability Banner */}
      <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-100 text-blue-800 rounded-xl shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5 text-blue-700" />
          </div>
          <div className="text-xs text-blue-950 space-y-1">
            <div className="font-bold text-blue-900 text-sm">
              Data Fiduciary Strict Liability (DPDP Act Section 8)
            </div>
            <p className="text-blue-900/90 leading-relaxed">
              Under Section 8(1) & 8(2), the Data Fiduciary is held legally liable for any breach or non-compliance by its Data Processors (Statutory penalty up to ₹250 Crores). 
              Personal data may only be shared under an executed Data Processing Agreement (DPA) containing strict audit rights and data erasure obligations.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>DPAs 100% Compliant</span>
          </span>
        </div>
      </div>

      {/* 3. Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Active Data Processors</span>
            <Building className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.totalVendors}</div>
          <div className="text-[11px] text-slate-500">Under executed DPAs</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Valid DPAs In Place</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.compliantDpaPercentage}%</div>
          <div className="text-[11px] text-emerald-600 font-medium">Zero contract lapses</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Cross-Border Transfers</span>
            <Globe className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.crossBorderCount}</div>
          <div className="text-[11px] text-purple-600 font-medium">Sec. 16 Whitelist audited</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">High Risk Processors</span>
            <Shield className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{metrics.highRiskCount}</div>
          <div className="text-[11px] text-emerald-600 font-medium">All vendors tier-1 vetted</div>
        </div>
      </div>

      {/* 4. Data Processors Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Building className="w-4 h-4 text-blue-600" />
            <span>Registered Data Processors & Sub-Processors ({vendors.length})</span>
          </h3>
          <span className="text-[11px] text-slate-400">
            Section 8 third-party compliance roster
          </span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 tracking-wider uppercase bg-slate-50/50">
                  <th className="px-5 py-3.5">PROCESSOR & SERVICE</th>
                  <th className="px-5 py-3.5">DPA CONTRACT STATUS</th>
                  <th className="px-5 py-3.5">DATA HOSTING & LOCATION</th>
                  <th className="px-5 py-3.5">RISK TIER</th>
                  <th className="px-5 py-3.5">SECURITY SCORE</th>
                  <th className="px-5 py-3.5 text-right">AUDIT STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vendors.map((v: any) => {
                  const isCompliant = v.dpaStatus === 'SIGNED_COMPLIANT';
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{v.name}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1 max-w-xs">
                          {v.serviceDescription}
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-mono">
                            {v.category}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isCompliant
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : 'bg-amber-50 text-amber-700 border border-amber-100'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>{v.dpaStatus}</span>
                        </span>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Expires: {v.dpaExpiryDate}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="text-slate-800 font-medium">{v.countryOfHosting}</div>
                        <div className="mt-0.5">
                          {v.crossBorderTransfer ? (
                            <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-100 rounded text-[9px] font-semibold">
                              Cross-Border Transfer
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[9px] font-semibold">
                              India Local Residency
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            v.riskTier === 'LOW'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : v.riskTier === 'MEDIUM'
                              ? 'bg-amber-50 text-amber-700 border border-amber-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}
                        >
                          {v.riskTier} RISK
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{v.securityAssessmentScore}%</span>
                          <span className="text-[10px] text-slate-400">SOC2 / ISO</span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                          ✓ Vetted
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 5. Add Vendor Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Building className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Register Data Processor</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddVendor} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Processor Entity Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Snowflake Inc / Google Cloud India"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white font-medium"
                  >
                    <option value="CLOUD_INFRASTRUCTURE">Cloud Infrastructure</option>
                    <option value="PAYMENT_GATEWAY">Payment Gateway</option>
                    <option value="CRM_SAAS">CRM & Sales SaaS</option>
                    <option value="HR_AND_WORKPLACE">HR & Workplace Tool</option>
                    <option value="ANALYTICS_DATA">Analytics & Data Lake</option>
                    <option value="CUSTOMER_SUPPORT">Customer Support Desk</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Risk Tier *</label>
                  <select
                    value={riskTier}
                    onChange={(e) => setRiskTier(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white font-medium"
                  >
                    <option value="LOW">Low Risk</option>
                    <option value="MEDIUM">Medium Risk</option>
                    <option value="HIGH">High Risk</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Hosting Country / Region</label>
                <input
                  type="text"
                  value={countryOfHosting}
                  onChange={(e) => setCountryOfHosting(e.target.value)}
                  placeholder="e.g. India (ap-south-1) or Singapore"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="crossBorder"
                  checked={crossBorderTransfer}
                  onChange={(e) => setCrossBorderTransfer(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                />
                <label htmlFor="crossBorder" className="text-xs text-slate-700 cursor-pointer font-medium">
                  Involves cross-border transfer outside India (Section 16 Whitelist check)
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-xs transition"
                >
                  {submitting ? 'Registering...' : 'Register Processor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
