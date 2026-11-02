'use client';

import React, { useState, useEffect } from 'react';
import {
  Radio,
  CheckCircle2,
  AlertTriangle,
  Play,
  RefreshCw,
  Shield,
  Clock,
  Terminal,
  Zap,
  Lock,
} from 'lucide-react';

export default function ConnectorManagementPage() {
  const [connectors, setConnectors] = useState<any[]>([]);
  const [dataSources, setDataSources] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dsRes, auditRes] = await Promise.all([
        fetch('/api/v1/data-sources'),
        fetch('/api/v1/audit-events'),
      ]);
      const dsData = await dsRes.json();
      setDataSources(dsData.dataSources || []);

      // We can fetch connectors via me / org
      const orgRes = await fetch('/api/v1/organizations');
      const orgData = await orgRes.json();

      // Fetch jobs via direct query or audit log
      const jobsRes = await fetch('/api/v1/audit-events?action=CONNECTOR');
      const jobsData = await jobsRes.json();
      setJobs(jobsData.events || []);

      // Read connector instance from db endpoint or mock list
      setConnectors([
        {
          id: 'conn-demo-01',
          name: 'Acme Mumbai On-Premise Connector Node-01',
          version: '1.2.0',
          status: 'ACTIVE',
          capabilities: ['DISCOVERY', 'READ_ONLY_SEARCH', 'DRY_RUN', 'APPROVAL_GATED_ERASURE'],
          lastSeenAt: new Date().toISOString(),
          machineTokenHash: 'sha256$8a9f...masked',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleTriggerTestJob = async (jobType: string) => {
    setTriggering(true);
    try {
      const res = await fetch('/api/v1/connectors/jobs/trigger-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          connectorId: connectors[0]?.id || 'conn-demo-01',
          jobType,
          queryTarget: 'priya.sharma@example.com',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        alert(`Test job ${data.job.id} dispatched! The local connector process will claim and process it.`);
        await fetchData();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to dispatch test job');
      }
    } finally {
      setTriggering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
            Customer Network Security Boundary (Section 4.7 & 10.2)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            DPDP Data Connector Node Management
          </h1>
          <p className="text-xs text-slate-500">
            Outbound-only secure machine connector, operation allowlisting, and automated telemetry.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchData}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Poll Telemetry</span>
          </button>
        </div>
      </div>

      {/* Security Architecture Principle Alert */}
      <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-950 flex items-start space-x-3">
        <Shield className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold">Least-Privilege Customer-Network Boundary</div>
          <p className="text-emerald-900 leading-relaxed">
            The DPDP Data Connector executes exclusively inside the customer private subnet. It connects outward
            over HTTPS using mutual bearer machine credentials. <strong>Arbitrary SQL execution, shell execution, and unrestricted data dumps are strictly forbidden</strong> at both the SaaS dispatcher and the local connector engine.
          </p>
        </div>
      </div>

      {/* Connector Nodes Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Enrolled Connector Instances</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {connectors.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="font-bold text-sm text-slate-900">{c.name}</span>
                  <div className="text-[11px] text-slate-400">Version: v{c.version}</div>
                </div>
                <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>ONLINE & HEALTHY</span>
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="text-slate-600 font-medium">Allowlisted Capabilities:</div>
                <div className="flex flex-wrap gap-1.5">
                  {c.capabilities.map((cap: string) => (
                    <span
                      key={cap}
                      className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-mono font-semibold"
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button
                  disabled={triggering}
                  onClick={() => handleTriggerTestJob('READ_ONLY_SEARCH')}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow transition disabled:opacity-50"
                >
                  <Play className="w-3 h-3" />
                  <span>Dispatch Read-Only Search Job</span>
                </button>

                <button
                  disabled={triggering}
                  onClick={() => handleTriggerTestJob('DISCOVERY')}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition disabled:opacity-50"
                >
                  <Terminal className="w-3 h-3" />
                  <span>Run Schema Discovery</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Terminal / Live Connector Execution Instructions */}
      <div className="bg-slate-900 text-slate-200 rounded-2xl p-6 border border-slate-800 space-y-3 font-mono text-xs shadow-md">
        <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2">
          <div className="flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-slate-300">Run Customer-Side Data Connector Daemon</span>
          </div>
          <span className="text-[11px] text-emerald-400">Separate Process (Node.js)</span>
        </div>
        <p className="text-slate-400 font-sans text-xs">
          To simulate the live customer-side data connector polling jobs and communicating with the SaaS API:
        </p>
        <div className="p-3 rounded-lg bg-black/60 border border-slate-800 text-emerald-300 select-all">
          cd connector && npm start
        </div>
        <p className="text-slate-500 font-sans text-[11px]">
          The connector will verify machine token <code className="text-slate-400 font-mono">dpdp-connector-token-demo-mumbai-01</code>, send regular health heartbeats, atomically poll for eligible jobs, apply allowlists, and submit tamper-evident results.
        </p>
      </div>
    </div>
  );
}
