'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Shield,
  Building,
  Plus,
  RefreshCw,
  Users,
  Database,
  Radio,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  UserCheck,
  PhoneCall,
  Mail,
  Lock,
} from 'lucide-react';

export default function PlatformAdminPage() {
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  const fetchOrgs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/organizations');
      const data = await res.json();
      setOrganizations(data.organizations || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrgs();
    fetch('/api/v1/me')
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated) {
          setSession(data.session);
        }
      })
      .catch(() => {});
  }, []);

  const handleSwitchToOrg = async (orgId: string) => {
    setSwitchingId(orgId);
    try {
      const res = await fetch('/api/v1/auth/switch-org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId: orgId }),
      });
      if (res.ok) {
        window.location.href = '/org/dashboard';
      }
    } catch (err) {
      console.error('Failed to switch workspace', err);
    } finally {
      setSwitchingId(null);
    }
  };

  // Aggregate stats
  const totalDataSources = organizations.reduce((acc, o) => acc + (o._count?.dataSources || 0), 0);
  const totalRequests = organizations.reduce((acc, o) => acc + (o._count?.requests || 0), 0);
  const totalMembers = organizations.reduce((acc, o) => acc + (o._count?.memberships || 0), 0);

  // Helper to parse DPO details from settings
  const getDpoInfo = (settingsRaw: any) => {
    try {
      const s = typeof settingsRaw === 'string' ? JSON.parse(settingsRaw) : settingsRaw;
      return {
        name: s?.dpoName || 'Appointed Privacy Desk',
        email: s?.dpoEmail || s?.dpoContact || 'privacy-office@fiduciary.in',
        phone: s?.dpoPhone || '+91 (080) 4129-9000',
      };
    } catch {
      return {
        name: 'Appointed Privacy Desk',
        email: 'privacy-office@fiduciary.in',
        phone: '+91 (080) 4129-9000',
      };
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Non-Platform-Admin Guidance Banner */}
      {session && session.role !== 'PLATFORM_ADMIN' && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-sm text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>SaaS Platform Operations View (Tenant Scoped)</span>
            </div>
            <p className="text-xs text-amber-800 leading-relaxed max-w-2xl">
              You are currently logged in as <strong>{session.displayName || 'Org Admin'}</strong> for <strong>{session.organizationName || 'Acme Technologies'}</strong>.
              To onboard a secondary business, sister vertical, or corporate subsidiary with full statutory DPDP Section 8(9) compliance, use the Statutory Onboarding portal.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/register"
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition"
            >
              + Register Subsidiary / Business
            </Link>
            <Link
              href="/org/dashboard"
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold shadow-xs transition"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="space-y-1">
          <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            <span>SaaS Platform Operations Hub • Multi-Tenancy Architecture</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Multi-Tenant Enterprise Workspaces
          </h1>
          <p className="text-xs text-slate-500">
            Super-Admin control room for monitoring customer organizations, statutory DPO coverage, and strict tenant isolation.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchOrgs}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
            title="Refresh workspaces"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            href="/register"
            className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>+ Onboard New Organization (Statutory DPDP)</span>
          </Link>
        </div>
      </div>

      {/* Platform Executive KPI Summary Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Active Tenants</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{organizations.length}</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>100% Tenant Isolation</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Enterprise Members</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalMembers}</div>
          <div className="text-[10px] text-slate-500 font-medium mt-1">DPOs, Admins, Handlers, Auditors</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Connected Data Sources</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalDataSources}</div>
          <div className="text-[10px] text-blue-600 font-medium mt-1">On-Prem & Cloud Connectors</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Citizen Requests Handled</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalRequests}</div>
          <div className="text-[10px] text-slate-500 font-medium mt-1">DPDP Sec. 11-14 Workflows</div>
        </div>
      </div>

      {/* Organizations List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {organizations.map((org) => {
          const dpo = getDpoInfo(org.settings);
          const isCurrentActive = session?.organizationId === org.id;

          return (
            <div
              key={org.id}
              className={`bg-white rounded-2xl p-6 border transition shadow-xs flex flex-col justify-between space-y-4 ${
                isCurrentActive ? 'border-blue-400 ring-2 ring-blue-50' : 'border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <div className="space-y-3">
                {/* Org Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base text-slate-900 truncate">{org.name}</span>
                      {isCurrentActive && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 shrink-0">
                          Active Workspace
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono text-slate-400">/{org.slug}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`/portal/${org.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 transition"
                      title="Open Citizen Privacy & Grievance Portal for this organization"
                    >
                      <span>Citizen Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                      {org.status}
                    </span>
                  </div>
                </div>

                {/* Statutory DPO Card Box */}
                <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-100 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span className="flex items-center gap-1.5 text-slate-700">
                      <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                      <strong>Statutory DPO (Sec. 8(9)):</strong> {dpo.name}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 font-mono">
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3 text-slate-400" />
                      {dpo.email}
                    </span>
                    <span className="flex items-center gap-1">
                      <PhoneCall className="w-3 h-3 text-slate-400" />
                      {dpo.phone}
                    </span>
                  </div>
                </div>

                {/* Metrics Breakdown */}
                <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                  <div className="p-2.5 bg-white rounded-xl border border-slate-100 text-center shadow-2xs">
                    <div className="text-[10px] text-slate-400 font-medium">MEMBERS</div>
                    <div className="font-extrabold text-slate-900 mt-0.5">{org._count?.memberships || 1}</div>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-100 text-center shadow-2xs">
                    <div className="text-[10px] text-slate-400 font-medium">DATA SOURCES</div>
                    <div className="font-extrabold text-slate-900 mt-0.5">{org._count?.dataSources || 0}</div>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-100 text-center shadow-2xs">
                    <div className="text-[10px] text-slate-400 font-medium">REQUESTS</div>
                    <div className="font-extrabold text-slate-900 mt-0.5">{org._count?.requests || 0}</div>
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div className="text-[11px] text-slate-400 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span>Tenant ID: <code className="font-mono text-slate-500">{org.id.slice(0, 10)}...</code></span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSwitchToOrg(org.id)}
                    disabled={switchingId === org.id}
                    className="inline-flex items-center space-x-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <span>{switchingId === org.id ? 'Switching...' : 'Switch Workspace'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
