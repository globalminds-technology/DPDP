'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Shield,
  Users,
  Building,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Lock,
  Save,
  X,
  Clock,
} from 'lucide-react';

interface MemberItem {
  id: string;
  userId: string;
  displayName: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
}

interface OrgSettingsData {
  organization: {
    id: string;
    name: string;
    slug: string;
    status: string;
    createdAt: string;
  };
  settings: {
    industry: string;
    dpoName: string;
    dpoEmail: string;
    dpoPhone: string;
    dpoAddress: string;
    timezone: string;
    retentionAlertDays: number;
    enforceDualApprovalForDeletion: boolean;
  };
  members: MemberItem[];
}

export default function OrgSettingsPage() {
  const [data, setData] = useState<OrgSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dpo' | 'team'>('dpo');

  // DPO Settings Form State
  const [dpoName, setDpoName] = useState('');
  const [dpoEmail, setDpoEmail] = useState('');
  const [dpoPhone, setDpoPhone] = useState('');
  const [dpoAddress, setDpoAddress] = useState('');
  const [industry, setIndustry] = useState('');
  const [retentionAlertDays, setRetentionAlertDays] = useState(30);
  const [enforceDualApproval, setEnforceDualApproval] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Add Member Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('PRIVACY_OFFICER');
  const [addingMember, setAddingMember] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/org/settings');
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setDpoName(json.settings.dpoName || '');
        setDpoEmail(json.settings.dpoEmail || '');
        setDpoPhone(json.settings.dpoPhone || '');
        setDpoAddress(json.settings.dpoAddress || '');
        setIndustry(json.settings.industry || '');
        setRetentionAlertDays(json.settings.retentionAlertDays || 30);
        setEnforceDualApproval(json.settings.enforceDualApprovalForDeletion !== false);
      }
    } catch (e) {
      console.error('Failed to load settings', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSaveSuccess(false);
    try {
      const res = await fetch('/api/v1/org/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dpoName,
          dpoEmail,
          dpoPhone,
          dpoAddress,
          industry,
          retentionAlertDays,
          enforceDualApprovalForDeletion: enforceDualApproval,
        }),
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
        await fetchSettings();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to save settings');
      }
    } catch {
      alert('Network error while saving settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingMember(true);
    setAddError(null);
    try {
      const res = await fetch('/api/v1/org/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: newMemberName,
          email: newMemberEmail,
          role: newMemberRole,
        }),
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewMemberName('');
        setNewMemberEmail('');
        await fetchSettings();
      } else {
        const err = await res.json();
        setAddError(err.error || 'Failed to add team member');
      }
    } catch {
      setAddError('Network error while adding member');
    } finally {
      setAddingMember(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'DPO':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
            DPO (Section 8)
          </span>
        );
      case 'ORG_ADMIN':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            Org Admin
          </span>
        );
      case 'PRIVACY_OFFICER':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
            Privacy Officer
          </span>
        );
      case 'REQUEST_HANDLER':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Request Handler
          </span>
        );
      case 'INCIDENT_RESPONDER':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            Incident Responder
          </span>
        );
      case 'AUDITOR':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            External Auditor
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            {role}
          </span>
        );
    }
  };

  const getInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-xs font-semibold mb-2">
            <Building className="w-3.5 h-3.5 text-blue-600" />
            <span>DPDP Act 2023 · Tenant Governance & Statutory Mandates</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <span>Organization Settings & Team Roles</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your statutory Data Protection Officer (DPO), public intake portal branding, and access control roster.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchSettings}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* 2. Top Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('dpo')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${activeTab === 'dpo'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Shield className="w-4 h-4" />
          <span>Statutory DPO & Grievance Desk</span>
        </button>

        <button
          onClick={() => setActiveTab('team')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${activeTab === 'team'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Users className="w-4 h-4" />
          <span>Team Members & Role Roster ({data?.members?.length || 0})</span>
        </button>
      </div>

      {/* 3. Tab 1: DPO & Statutory Settings */}
      {activeTab === 'dpo' && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          {/* Statutory DPO Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Designated Data Protection Officer (Section 8(9) DPDP Act)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Statutory officer publicly disclosed to Indian citizens for grievance redressal (Section 13) and DPBI regulatory correspondence.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Appointed DPO Full Legal Name *
                </label>
                <input
                  type="text"
                  required
                  value={dpoName}
                  onChange={(e) => setDpoName(e.target.value)}
                  placeholder="e.g. Arjun Nambiar"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Official Statutory DPO Email *
                </label>
                <input
                  type="email"
                  required
                  value={dpoEmail}
                  onChange={(e) => setDpoEmail(e.target.value)}
                  placeholder="e.g. dpo@acmecorp.in"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Grievance Helpline Telephone Number
                </label>
                <input
                  type="text"
                  value={dpoPhone}
                  onChange={(e) => setDpoPhone(e.target.value)}
                  placeholder="e.g. +91 (080) 4129-9000"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Industry Classification
                </label>
                <input
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. Banking & Financial Services"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  Statutory Registered Office Physical Address (Mandatory for DPDP Sec. 8(9) Indian Residency)
                </label>
                <input
                  type="text"
                  value={dpoAddress}
                  onChange={(e) => setDpoAddress(e.target.value)}
                  placeholder="e.g. Level 4, Embassy Tech Village, Outer Ring Road, Bengaluru - 560103"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Governance & Safeguards */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-blue-600" />
              <span>Compliance & Enforcement Gates</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                <input
                  type="checkbox"
                  id="dualApproval"
                  checked={enforceDualApproval}
                  onChange={(e) => setEnforceDualApproval(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer mt-0.5"
                />
                <div>
                  <label htmlFor="dualApproval" className="font-bold text-slate-900 cursor-pointer">
                    Enforce Dual-Approval Gate for Database Deletion (Section 12 Erasure)
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Requires explicit sign-off from both the assigned Request Handler and the Data Protection Officer before the in-VPC Data Connector executes any destructive SQL erasure.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Statutory SLA Alert Countdown (Days)
                  </label>
                  <input
                    type="number"
                    value={retentionAlertDays}
                    onChange={(e) => setRetentionAlertDays(Number(e.target.value))}
                    min={7}
                    max={30}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-xs"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Statutory deadline under Section 11–13 (Standard is 30 calendar days).
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between pt-2">
            <div>
              {saveSuccess && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Statutory DPO settings saved and synchronized to public portal!</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving Changes...' : 'Save Statutory Changes'}</span>
            </button>
          </div>
        </form>
      )}

      {/* 4. Tab 2: Team Members & Role Roster */}
      {activeTab === 'team' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Internal Team Roster & DPDP Responsibilities ({data?.members?.length || 0})</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Role-Based Access Control (RBAC) governing intake verification, connector execution, and incident handling.
              </p>
            </div>

            <button
              onClick={() => setShowAddModal(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Team Member</span>
            </button>
          </div>

          {/* Members Table */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 tracking-wider uppercase bg-slate-50/50">
                    <th className="px-5 py-3.5">MEMBER</th>
                    <th className="px-5 py-3.5">ROLE & PERMISSION</th>
                    <th className="px-5 py-3.5">STATUS</th>
                    <th className="px-5 py-3.5 text-right">JOINED</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.members?.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {getInitials(m.displayName)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{m.displayName}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{m.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        {getRoleBadge(m.role)}
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span>{m.status}</span>
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right text-slate-400 font-mono text-[11px]">
                        {new Date(m.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Add Team Member</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {addError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{addError}</span>
              </div>
            )}

            <form onSubmit={handleAddMember} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="e.g. Radhika Nair"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="e.g. radhika@company.in"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned DPDP Role *</label>
                <select
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white font-medium"
                >
                  <option value="DPO">Data Protection Officer (DPO - Sec. 8 & 13)</option>
                  <option value="PRIVACY_OFFICER">Privacy Officer (DSAR Reviewer)</option>
                  <option value="REQUEST_HANDLER">Request Handler (Connector Operator)</option>
                  <option value="INCIDENT_RESPONDER">Incident Responder (Sec. 8(6) Breach Lead)</option>
                  <option value="AUDITOR">External Auditor (Read-Only Sec. 10 Verification)</option>
                  <option value="ORG_ADMIN">Organization Administrator</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingMember}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition cursor-pointer"
                >
                  {addingMember ? 'Adding...' : 'Add to Organization'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
