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
} from 'lucide-react';

export default function OrgDashboardPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = () => {
    setLoading(true);
    fetch('/api/v1/reports/overview')
      .then((r) => r.json())
      .then((data) => {
        setMetrics(data.metrics);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
            Tenant Operational Overview
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            DPDP Compliance Executive Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Real-time compliance operational status, request pipelines, and connector telemetry.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchMetrics}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Telemetry</span>
          </button>
          <Link
            href="/org/requests"
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow transition"
          >
            <span>Process Requests</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Data Principal Requests */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Principal Requests</span>
            <FileText className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {metrics?.requests?.total ?? '--'}
          </div>
          <div className="text-[11px] text-slate-500 flex items-center space-x-1">
            <span className="text-amber-600 font-semibold">
              {metrics?.requests?.byStatus?.PENDING_APPROVAL || 0} pending approval
            </span>
          </div>
        </div>

        {/* Card 2: Cataloged Inventory */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Data Inventory Items</span>
            <Layers className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {metrics?.inventory?.totalItems ?? '--'}
          </div>
          <div className="text-[11px] text-slate-500">
            Across {metrics?.inventory?.totalSources || 0} approved data sources
          </div>
        </div>

        {/* Card 3: Active Connectors */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Data Connector Nodes</span>
            <Radio className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
            <span>{metrics?.connectors?.active ?? '--'}</span>
            <span className="text-xs font-normal text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Online
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            {metrics?.connectors?.total || 0} instances enrolled in cluster
          </div>
        </div>

        {/* Card 4: Security Incidents */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Security Incidents</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {metrics?.incidents?.open ?? '--'}
          </div>
          <div className="text-[11px] text-slate-500">
            {metrics?.incidents?.total || 0} total registered incidents
          </div>
        </div>
      </div>

      {/* Two Column Layout: Request Breakdown & Quick Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Request Pipeline Breakdown */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="font-bold text-slate-900 text-sm">
              Data Principal Request Pipeline (DPDP Section 11-14)
            </div>
            <Link
              href="/org/requests"
              className="text-xs text-indigo-600 hover:text-indigo-500 font-semibold"
            >
              View Full Queue →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] font-semibold text-slate-500">INTAKE</span>
              <div className="text-lg font-bold text-slate-900">
                {metrics?.requests?.byStatus?.INTAKE || 0}
              </div>
              <span className="text-[10px] text-slate-400">Awaiting triage</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] font-semibold text-slate-500">IN REVIEW</span>
              <div className="text-lg font-bold text-indigo-600">
                {metrics?.requests?.byStatus?.IN_REVIEW || 0}
              </div>
              <span className="text-[10px] text-slate-400">Verifying identity</span>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <span className="text-[10px] font-semibold text-amber-700">APPROVAL PENDING</span>
              <div className="text-lg font-bold text-amber-900">
                {metrics?.requests?.byStatus?.PENDING_APPROVAL || 0}
              </div>
              <span className="text-[10px] text-amber-600 font-medium">DPO Gate</span>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
              <span className="text-[10px] font-semibold text-emerald-700">COMPLETED</span>
              <div className="text-lg font-bold text-emerald-900">
                {metrics?.requests?.byStatus?.COMPLETED || 0}
              </div>
              <span className="text-[10px] text-emerald-600 font-medium">Evidence archived</span>
            </div>
          </div>

          {/* SLA Assurance Notice */}
          <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-start space-x-3 text-xs text-indigo-900">
            <Shield className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
            <p>
              Under DPDP statutory timelines, organizations must acknowledge, verify, and resolve
              data access, correction, and grievance requests within 30 calendar days.
            </p>
          </div>
        </div>

        {/* Right: Quick Operational Links */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            Quick Compliance Actions
          </div>
          <div className="space-y-2">
            <Link
              href="/org/connectors"
              className="p-3 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-slate-50 transition flex items-center justify-between text-xs group"
            >
              <div className="flex items-center space-x-2.5">
                <Radio className="w-4 h-4 text-emerald-600" />
                <div>
                  <div className="font-semibold text-slate-900">Dispatch Connector Job</div>
                  <div className="text-[11px] text-slate-500">Run read-only discovery/search</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition" />
            </Link>

            <Link
              href="/org/retention"
              className="p-3 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-slate-50 transition flex items-center justify-between text-xs group"
            >
              <div className="flex items-center space-x-2.5">
                <Clock className="w-4 h-4 text-purple-600" />
                <div>
                  <div className="font-semibold text-slate-900">Simulate Retention Dry-Run</div>
                  <div className="text-[11px] text-slate-500">Identify expired candidates safely</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition" />
            </Link>

            <Link
              href="/org/audit"
              className="p-3 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-slate-50 transition flex items-center justify-between text-xs group"
            >
              <div className="flex items-center space-x-2.5">
                <Shield className="w-4 h-4 text-sky-600" />
                <div>
                  <div className="font-semibold text-slate-900">Inspect Tamper-Evident Audit</div>
                  <div className="text-[11px] text-slate-500">Inspect immutable action logs</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition" />
            </Link>

            <Link
              href="/org/reports"
              className="p-3 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-slate-50 transition flex items-center justify-between text-xs group"
            >
              <div className="flex items-center space-x-2.5">
                <FileText className="w-4 h-4 text-amber-600" />
                <div>
                  <div className="font-semibold text-slate-900">Export Evidence Package</div>
                  <div className="text-[11px] text-slate-500">Auditor-grade CSV/JSON download</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
