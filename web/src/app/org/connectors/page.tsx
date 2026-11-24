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
  Copy,
  Check,
  Container,
} from 'lucide-react';

export default function IntegrationsPage() {
  const [connectors, setConnectors] = useState<any[]>([]);
  const [dataSources, setDataSources] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [daemonTab, setDaemonTab] = useState<'docker' | 'compose' | 'node'>('docker');
  const [copied, setCopied] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dsRes, connRes, jobsRes] = await Promise.all([
        fetch('/api/v1/data-sources'),
        fetch('/api/v1/connectors'),
        fetch('/api/v1/connectors/jobs'),
      ]);

      if (connRes.status === 401) {
        const auto = await fetch('/api/v1/auth/switch-demo-role', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'orgadmin@acmecorp.in' }),
        });
        if (auto.ok) {
          window.location.reload();
          return;
        }
      }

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
          {connectors.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-slate-400 text-xs shadow-xs">
              No enrolled connector instances found. Enroll a new instance or switch to an organization with active connectors.
            </div>
          ) : (
            connectors.map((c) => {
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
            })
          )}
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

      {/* 5. Terminal Instructions Card (Docker & CLI Modes) */}
      <div className="bg-[#0b1220] rounded-2xl p-6 text-white shadow-sm space-y-4 font-mono text-xs border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-slate-400 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2 text-slate-200 font-sans font-bold">
            <Container className="w-4 h-4 text-emerald-400" />
            <span>Deploy Customer-Side Data Connector Daemon</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800 font-sans">
            <button
              onClick={() => setDaemonTab('docker')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                daemonTab === 'docker' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Docker (Container)
            </button>
            <button
              onClick={() => setDaemonTab('compose')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                daemonTab === 'compose' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Docker Compose
            </button>
            <button
              onClick={() => setDaemonTab('node')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                daemonTab === 'node' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Node.js CLI
            </button>
          </div>
        </div>

        <div className="text-slate-400 font-sans text-xs leading-relaxed">
          {daemonTab === 'docker' && (
            <span>Run the lightweight isolated Docker container inside your corporate network or private cloud VPC:</span>
          )}
          {daemonTab === 'compose' && (
            <span>Run the multi-container configuration with auto-restart and isolated logging using Docker Compose:</span>
          )}
          {daemonTab === 'node' && (
            <span>Run directly on any bare-metal server or developer machine with Node.js installed:</span>
          )}
        </div>

        {/* Code Snippet Box */}
        {daemonTab === 'docker' && (
          <div className="relative bg-black/60 p-4 rounded-xl border border-slate-800 text-emerald-400 select-all font-mono text-[11px] leading-relaxed">
            <button
              onClick={() => {
                navigator.clipboard.writeText('docker run -d --name dpdp-connector --restart unless-stopped -e SAAS_BASE_URL=http://host.docker.internal:3000 -e MACHINE_TOKEN=dpdp-connector-token-demo-mumbai-01 dpdp-connector');
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title="Copy Command"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <div className="text-slate-500"># 1. Build local container image</div>
            <div>cd connector && docker build -t dpdp-connector .</div>
            <div className="mt-2 text-slate-500"># 2. Run background daemon connected to SaaS</div>
            <div>docker run -d --name dpdp-connector --restart unless-stopped \</div>
            <div className="pl-4">-e SAAS_BASE_URL=http://host.docker.internal:3000 \</div>
            <div className="pl-4">-e MACHINE_TOKEN=dpdp-connector-token-demo-mumbai-01 \</div>
            <div className="pl-4">dpdp-connector</div>
          </div>
        )}

        {daemonTab === 'compose' && (
          <div className="relative bg-black/60 p-4 rounded-xl border border-slate-800 text-emerald-400 select-all font-mono text-[11px] leading-relaxed">
            <button
              onClick={() => {
                navigator.clipboard.writeText('docker compose -f docker-compose.connector.yml up -d');
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title="Copy Command"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <div className="text-slate-500"># Start connector in detached background mode</div>
            <div>docker compose -f docker-compose.connector.yml up -d</div>
            <div className="mt-2 text-slate-500"># Stream live audit and polling logs</div>
            <div>docker compose -f docker-compose.connector.yml logs -f</div>
          </div>
        )}

        {daemonTab === 'node' && (
          <div className="relative bg-black/60 p-4 rounded-xl border border-slate-800 text-emerald-400 select-all font-mono text-[11px] leading-relaxed">
            <button
              onClick={() => {
                navigator.clipboard.writeText('cd connector && npm install && npm start');
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title="Copy Command"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <div className="text-slate-500"># Install dependencies & run connector daemon</div>
            <div>cd connector && npm install && npm start</div>
          </div>
        )}
      </div>
    </div>
  );
}
