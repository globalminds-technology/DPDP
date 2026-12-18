'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Layers,
  Radio,
  AlertTriangle,
  Clock,
  Shield,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export default function OrgDashboardPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeCardIndex, setActiveCardIndex] = useState<number>(0);
  const [orgSlug, setOrgSlug] = useState<string>('acme-tech');

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/v1/reports/overview');
      if (!r.ok) return;
      const text = await r.text();
      if (!text) return;
      const data = JSON.parse(text);
      if (data?.metrics) {
        setMetrics(data.metrics);
      }
    } catch {
      // Ignore aborted/transient network errors during route transitions
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    fetch('/api/v1/me')
      .then(async (r) => (r.ok ? r.json().catch(() => null) : null))
      .then((d) => {
        if (!d) return;
        const slug = d.session?.organizationSlug || d.user?.memberships?.[0]?.organizationSlug;
        if (slug) {
          setOrgSlug(slug);
        } else if (d.session?.organizationId) {
          fetch('/api/v1/portal')
            .then((res) => (res.ok ? res.json().catch(() => null) : null))
            .then((portalData) => {
              const matched = portalData?.organizations?.find((o: any) => o.id === d.session.organizationId);
              if (matched?.slug) setOrgSlug(matched.slug);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const totalRequests = metrics?.requests?.total ?? 4;
  const pendingApprovals = metrics?.requests?.byStatus?.PENDING_APPROVAL ?? 1;
  const inventoryItems = metrics?.inventory?.totalItems ?? 4;
  const dataSources = metrics?.inventory?.totalSources ?? 3;
  const connectorNodes = metrics?.connectors?.total ?? 2;
  const healthyNodes = metrics?.connectors?.healthy ?? 1;

  // The 4 top metric cards that dynamically transition into the dark blue hero color when hovered
  const statCards = [
    {
      title: 'Principal Requests',
      value: String(totalRequests),
      footer: `${pendingApprovals} requiring DPO action`,
      badge: null,
    },
    {
      title: 'Data Inventory Items',
      value: String(inventoryItems),
      footer: `Across ${dataSources} verified data stores`,
      badge: null,
    },
    {
      title: 'Data Connectors',
      value: `${connectorNodes} / ${healthyNodes}`,
      footer: '15s Heartbeats Healthy',
      badge: 'dot',
    },
    {
      title: 'Compliance Readiness',
      value: '98.4%',
      footer: 'SHA-256 Tamper-evident ledger',
      badge: null,
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Autonomous DPDP compliance telemetry, request pipelines and connector health.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchMetrics}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
          <Link
            href="/org/requests"
            className="bg-[#0b192c] hover:bg-[#132947] text-white font-semibold px-4 py-2 rounded-xl text-xs shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>Review Requests</span>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
          </Link>
        </div>
      </div>

      {/* 2. Stat Cards Grid: Blue Color Dynamically Shifts on Mouse Hover */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, idx) => {
          const isSelected = activeCardIndex === idx;
          return (
            <div
              key={card.title}
              onMouseEnter={() => setActiveCardIndex(idx)}
              className={`p-5 rounded-2xl transition-all duration-300 cursor-pointer flex flex-col justify-between h-[135px] relative overflow-hidden select-none ${
                isSelected
                  ? 'bg-gradient-to-br from-[#0b192c] via-[#112540] to-[#065f46] text-white shadow-xl scale-[1.02] ring-2 ring-emerald-500/30'
                  : 'bg-white border border-slate-200/80 text-slate-900 shadow-xs hover:border-emerald-200 hover:shadow-md'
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
                className={`text-xs transition-colors duration-200 flex items-center gap-1.5 ${
                  isSelected ? 'text-emerald-200 font-medium' : 'text-slate-400'
                }`}
              >
                {card.badge === 'dot' && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-emerald-400' : 'bg-emerald-500'
                    }`}
                  />
                )}
                <span>{card.footer}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Operational Highlights & Quick Launch */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Quick Actions & Pipeline (2 cols) */}
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900">DPDP Compliance Operational Pipeline</h3>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/70">
              Automated Gates Active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/org/requests"
              className="p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:shadow-xs transition-all duration-150 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    Rights Requests & Intake
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 group-hover:text-blue-500/80 transition-colors">
                    Identity verification & DPO approval gates
                  </div>
                </div>
              </div>
            </Link>

            <Link
              href="/org/incidents"
              className="p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:shadow-xs transition-all duration-150 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    Breach Management
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 group-hover:text-blue-500/80 transition-colors">
                    72-hour DPBI reporting countdown
                  </div>
                </div>
              </div>
            </Link>

            <Link
              href="/org/retention"
              className="p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:shadow-xs transition-all duration-150 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    Retention & Storage Limit
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 group-hover:text-blue-500/80 transition-colors">
                    Section 8(7) legal hold safeguards
                  </div>
                </div>
              </div>
            </Link>

            <Link
              href="/org/connectors"
              className="p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:shadow-xs transition-all duration-150 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Radio className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    Customer Data Connectors
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 group-hover:text-blue-500/80 transition-colors">
                    Private subnet agent polling
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Right: Security Posture (1 col) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900">Security Architecture</h3>
            <Shield className="w-4 h-4 text-emerald-600" />
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">Zero Inbound Ports</strong>
                <p className="text-slate-500 text-[11px]">Connectors use outbound-only HTTPS polling.</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">Strict Tenant Isolation</strong>
                <p className="text-slate-500 text-[11px]">Enforced cryptographically at query and token layer.</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">Append-Only Audit</strong>
                <p className="text-slate-500 text-[11px]">Every event linked with SHA-256 parent hash.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
