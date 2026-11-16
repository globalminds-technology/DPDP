'use client';

import React, { useState, useEffect } from 'react';
import {
  Layers,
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

export default function IntegrationsPage() {
  const [connectors, setConnectors] = useState<any[]>([]);
  const [dataSources, setDataSources] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dsRes, connRes, jobsRes] = await Promise.all([
        fetch('/api/v1/data-sources'),
        fetch('/api/v1/connectors'),
        fetch('/api/v1/connectors/jobs'),
      ]);
      const dsData = await dsRes.json();
      const connData = await connRes.json();
      const jobsData = await jobsRes.json();

      setDataSources(dsData.dataSources || []);
      setConnectors(connData.connectors || []);
      setJobs(jobsData.jobs || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleTriggerTestJob = async (connectorId: string, jobType: string) => {
    setTriggering(true);
    try {
      const res = await fetch('/api/v1/connectors/jobs/trigger-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          connectorId,
          jobType,
          queryTarget: 'priya.sharma@example.com',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Test job ${data.jobId} dispatched! Watch your IDE terminal — the connector will poll and process it within 5 seconds.`);
        await fetchData();
      } else {
        alert(`Error: ${data.error || 'Failed to dispatch'}`);
      }
    } finally {
      setTriggering(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Integrations
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Least-privilege customer-side data connector instances, allowlists, and execution telemetry.
          </p>
        </div>

        <div>
          <button
            onClick={fetchData}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* 2. Security Banner */}
      <div className="p-5 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-start gap-3">
        <Shield className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-900 leading-relaxed">
          <strong>Least-Privilege Customer-Network Boundary:</strong> The DPDP Data Connector executes exclusively inside the customer private subnet. It connects outward over HTTPS using mutual bearer machine credentials. Arbitrary SQL execution, shell execution, and unrestricted data dumps are strictly forbidden at both the SaaS dispatcher and the local connector engine.
        </div>
      </div>

      {/* 3. Enrolled Connector Instances */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
          Enrolled Connector Instances
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {connectors.map((c) => {
            const isHealthy = c.status === 'ACTIVE' || c.status === 'ENROLLED';
            const caps: string[] = typeof c.capabilities === 'string' ? JSON.parse(c.capabilities || '[]') : (c.capabilities || []);

            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{c.name}</h4>
                    <p className="text-[11px] text-slate-400">Version: v{c.version || '1.2.0'}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      isHealthy
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        : 'bg-rose-50 text-rose-700 border border-rose-100'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isHealthy ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                    <span>{isHealthy ? 'ONLINE & HEALTHY' : 'OFFLINE'}</span>
                  </span>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Allowlisted Capabilities:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {caps.map((cap) => (
                      <span
                        key={cap}
                        className="px-2 py-0.5 bg-slate-50 border border-slate-200/60 rounded-md text-[10px] font-semibold text-slate-600 font-mono"
                      >
                        {cap}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                  <button
                    disabled={triggering}
                    onClick={() => handleTriggerTestJob(c.id, 'READ_ONLY_SEARCH')}
                    className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Dispatch Read-Only Search Job</span>
                  </button>

                  <button
                    disabled={triggering}
                    onClick={() => handleTriggerTestJob(c.id, 'DISCOVERY')}
                    className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Run Schema Discovery</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Live Jobs & Database Execution History Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            <span>Live Connector Execution History & Database Jobs ({jobs.length})</span>
          </h3>
          <span className="text-[11px] text-slate-400">
            Real-time telemetry reported from internal VPC daemon
          </span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 tracking-wider uppercase bg-slate-50/50">
                  <th className="px-5 py-3.5">JOB ID & OPERATION</th>
                  <th className="px-5 py-3.5">TARGET DATA SOURCE</th>
                  <th className="px-5 py-3.5">EXECUTED BY NODE</th>
                  <th className="px-5 py-3.5">STATUS</th>
                  <th className="px-5 py-3.5">TELEMETRY & RESULT</th>
                  <th className="px-5 py-3.5">TIME</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-400 text-xs">
                      No connector execution jobs recorded yet. Click &quot;Dispatch Read-Only Search Job&quot; or &quot;Run Schema Discovery&quot; above to trigger a live run.
                    </td>
                  </tr>
                ) : (
                  jobs.map((job) => {
                    const isSuccess = job.status === 'COMPLETED';
                    const isPending = job.status === 'PENDING' || job.status === 'CLAIMED';
                    let metaText = '—';
                    try {
                      if (job.resultMetadata) {
                        const m = typeof job.resultMetadata === 'string' ? JSON.parse(job.resultMetadata) : job.resultMetadata;
                        if (m.matchCount !== undefined) metaText = `${m.matchCount} records found (${m.note || 'scanned'})`;
                        else if (m.tables) metaText = `${m.tables.length} tables discovered: ${m.tables.map((t: any) => t.name).join(', ')}`;
                        else if (m.success) metaText = `Record ${m.erasedReference || ''} purged`;
                        else if (m.info) metaText = m.info;
                        else if (m.error) metaText = `Error: ${m.error}`;
                      }
                    } catch {}

                    return (
                      <tr key={job.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-mono font-bold text-slate-900">{job.id.slice(0, 14)}...</div>
                          <div className="text-[10px] font-semibold text-blue-600 font-mono mt-0.5">{job.jobType}</div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-slate-800">{job.dataSource?.name || 'Internal Database'}</div>
                          <div className="text-[10px] text-slate-400">{job.dataSource?.sourceType || 'PostgreSQL'}</div>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 text-[11px]">
                          {job.connectorInstance?.name || 'Acme Mumbai Node-01'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isSuccess
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                : isPending
                                ? 'bg-amber-50 text-amber-700 border border-amber-100'
                                : 'bg-rose-50 text-rose-700 border border-rose-100'
                            }`}
                          >
                            {isSuccess && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                            <span>{job.status}</span>
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 text-[11px] max-w-xs truncate">
                          {metaText}
                        </td>
                        <td className="px-5 py-3.5 text-slate-400 text-[11px] whitespace-nowrap">
                          {new Date(job.createdAt).toLocaleTimeString()}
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

      {/* 5. Terminal Instructions Card */}
      <div className="bg-[#0b1220] rounded-2xl p-5 text-white shadow-sm space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between text-slate-400">
          <div className="flex items-center gap-2 text-slate-200 font-sans font-bold">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>Run Customer-Side Data Connector Daemon</span>
          </div>
          <span className="text-[11px] text-slate-500 font-sans">Separate Process (Node.js)</span>
        </div>
        <p className="text-slate-400 font-sans text-xs">
          To simulate the live customer-side data connector polling jobs and communicating with the SaaS API:
        </p>
        <div className="bg-black/60 p-3 rounded-xl border border-slate-800 text-emerald-400 select-all">
          cd connector && npm start
        </div>
      </div>
    </div>
  );
}
