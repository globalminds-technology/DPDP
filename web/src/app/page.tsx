'use client';

import React from 'react';
import Link from 'next/link';
import {
  Shield,
  Layers,
  FileText,
  Clock,
  Radio,
  AlertTriangle,
  Lock,
  CheckCircle2,
  ArrowRight,
  Database,
  Building2,
  Terminal,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="space-y-10 py-4">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-8 sm:p-12 shadow-xl border border-indigo-900/50">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30">
            <Shield className="w-3.5 h-3.5 text-indigo-400" />
            <span>Digital Personal Data Protection Act (DPDP) 2023 Compliant Model</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            DPDP Compliance Management System
          </h1>
          <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
            Multi-tenant SaaS platform and customer-side DPDP Data Connector for enterprise privacy operations,
            verifiable Data Principal requests, data inventory mapping, dry-run retention, and tamper-evident audit trails.
          </p>
          <div className="pt-4 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium shadow-md transition"
            >
              <Building2 className="w-4 h-4 text-white" />
              <span>Register Your Organization</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/org/dashboard"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-md transition"
            >
              <span>Open Organization Dashboard</span>
            </Link>
            <Link
              href="/portal"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium border border-slate-700 transition"
            >
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>Public Requester Portal</span>
            </Link>
            <Link
              href="/org/connectors"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 font-medium border border-slate-700 transition"
            >
              <Radio className="w-4 h-4 text-emerald-400" />
              <span>Data Connector Node</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Architecture Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
            <Building2 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-lg">Strict Multi-Tenancy</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every inventory item, request, audit log, and connector job is cryptographically bounded to the
            tenant context. Cross-tenant access is prohibited at both API and repository layers.
          </p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Radio className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-lg">DPDP Data Connector</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Separate Node.js process deployed inside the customer network. Uses machine authentication, allowlisted
            operations only, and denies arbitrary SQL/shell executions.
          </p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-lg">Governed Retention & Approvals</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Safe dry-run previews before any deletion. Mandatory DPO dual-approval gates and legal hold
            exceptions prevent accidental or unauthorized data loss.
          </p>
        </div>
      </div>

      {/* Modules Grid */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Core Functional Modules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Data Inventory & Purposes',
              desc: 'Catalog processing activities, lawful grounds, categories & sources.',
              href: '/org/inventory',
              icon: Layers,
              badge: 'Section 4.3',
            },
            {
              title: 'Principal Requests (DSR/DPR)',
              desc: 'Intake, reference tracking, identity verification & task workflow.',
              href: '/org/requests',
              icon: FileText,
              badge: 'Section 4.5',
            },
            {
              title: 'Retention & Controlled Deletion',
              desc: 'Dry-run preview, legal hold checks, approval-gated deletion.',
              href: '/org/retention',
              icon: Clock,
              badge: 'Section 4.6',
            },
            {
              title: 'Privacy Notices & Consent',
              desc: 'Versioned notices, multi-lingual drafts, consent event ledger.',
              href: '/org/notices',
              icon: CheckCircle2,
              badge: 'Section 4.4',
            },
            {
              title: 'DPDP Data Connector',
              desc: 'Machine token enrollment, heartbeat, allowlisted discovery & search.',
              href: '/org/connectors',
              icon: Radio,
              badge: 'Section 4.7',
            },
            {
              title: 'Incident & Breach Management',
              desc: 'Severity triage, response timeline, evidence vault & closure.',
              href: '/org/incidents',
              icon: AlertTriangle,
              badge: 'Section 4.8',
            },
            {
              title: 'Tamper-Evident Audit Trail',
              desc: 'Append-only event log capturing actor, tenant, action & outcome.',
              href: '/org/audit',
              icon: Shield,
              badge: 'Section 4.9',
            },
            {
              title: 'Compliance Reports & Analytics',
              desc: 'SLA metrics, request throughput, and audited evidence exports.',
              href: '/org/reports',
              icon: Database,
              badge: 'Section 4.10',
            },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.title}
                href={m.href}
                className="group bg-white rounded-xl p-5 border border-slate-200 hover:border-indigo-500 shadow-sm hover:shadow transition flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="p-2 rounded-lg bg-slate-100 group-hover:bg-indigo-50 text-slate-700 group-hover:text-indigo-600 transition">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400 px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200">
                      {m.badge}
                    </span>
                  </div>
                  <h4 className="font-semibold text-slate-900 text-sm group-hover:text-indigo-600 transition">
                    {m.title}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">{m.desc}</p>
                </div>
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center text-xs text-indigo-600 font-medium">
                  <span>Open Module</span>
                  <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Role Personas Quick Reference */}
      <div className="bg-slate-900 text-white rounded-xl p-6 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="font-bold text-base">9 Configured Role Personas</h3>
            <p className="text-xs text-slate-400">
              Use the top-right persona selector at any time to switch views and verify RBAC permissions.
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded bg-indigo-900/60 text-indigo-300 border border-indigo-700/50">
            Section 3.1 Blueprint Matrix
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <div className="font-semibold text-indigo-300">🛡️ Platform Admin</div>
            <div className="text-slate-400 text-[11px]">System health & cross-tenant lifecycle</div>
          </div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <div className="font-semibold text-emerald-300">🏢 Org Admin</div>
            <div className="text-slate-400 text-[11px]">Members, sources & connector enrollment</div>
          </div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <div className="font-semibold text-purple-300">📋 Privacy Officer</div>
            <div className="text-slate-400 text-[11px]">Inventories, requests & retention reviews</div>
          </div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <div className="font-semibold text-amber-300">⚖️ DPO</div>
            <div className="text-slate-400 text-[11px]">Dual approvals & legal hold oversight</div>
          </div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <div className="font-semibold text-sky-300">⚙️ Request Handler</div>
            <div className="text-slate-400 text-[11px]">Processes assigned principal requests</div>
          </div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <div className="font-semibold text-cyan-300">🔍 Auditor</div>
            <div className="text-slate-400 text-[11px]">Read-only evidence inspection & logs</div>
          </div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <div className="font-semibold text-rose-300">🚨 Incident Responder</div>
            <div className="text-slate-400 text-[11px]">Breach registration, evidence & containment</div>
          </div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <div className="font-semibold text-orange-300">👤 Data Principal</div>
            <div className="text-slate-400 text-[11px]">Submits and tracks own requests</div>
          </div>
        </div>
      </div>
    </div>
  );
}

