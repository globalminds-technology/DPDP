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
  Download,
  FileArchive,
  FolderDown,
  Server,
  ArrowRight,
  Key,
} from 'lucide-react';

export default function IntegrationsPage() {
  const [connectors, setConnectors] = useState<any[]>([]);
  const [dataSources, setDataSources] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [daemonTab, setDaemonTab] = useState<'docker' | 'compose' | 'node'>('docker');
  const [copied, setCopied] = useState(false);
  const [showEnrollForm, setShowEnrollForm] = useState(false);
  const [newNodeName, setNewNodeName] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [enrolledCreds, setEnrolledCreds] = useState<{ name: string; token: string } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dsRes, connRes, jobsRes] = await Promise.all([
        fetch('/api/v1/data-sources'),
        fetch('/api/v1/connectors'),
        fetch('/api/v1/connectors/jobs'),
      ]);

      if (connRes.status === 401) {
        window.location.href = '/login';
        return;
      }

      const [dsData, connData, jobsData] = await Promise.all([
        dsRes.ok ? dsRes.json().catch(() => ({})) : Promise.resolve({}),
        connRes.ok ? connRes.json().catch(() => ({})) : Promise.resolve({}),
        jobsRes.ok ? jobsRes.json().catch(() => ({})) : Promise.resolve({}),
      ]);

      setDataSources(dsData?.dataSources || []);
      setConnectors(connData?.connectors || []);
      setJobs(jobsData?.jobs || []);
    } catch {
      // Ignore transient/aborted network errors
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

  const handleEnrollConnector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeName.trim()) return;
    setEnrolling(true);
    try {
      const res = await fetch('/api/v1/connectors/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newNodeName.trim(),
          capabilities: [
            'DISCOVERY',
            'READ_ONLY_SEARCH',
            'DRY_RUN',
            'APPROVAL_GATED_ERASURE',
            'APPROVAL_GATED_CORRECTION',
          ],
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        setEnrolledCreds({ name: data.name, token: data.token });
        setNewNodeName('');
        setShowEnrollForm(false);
        await fetchData();
      } else {
        alert(`Enrollment failed: ${data.error || 'Unknown error'}`);
      }
    } finally {
      setEnrolling(false);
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

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowEnrollForm((v) => !v)}
            className="bg-[#0b192c] hover:bg-[#132947] text-white font-semibold px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Key className="w-3.5 h-3.5 text-emerald-400" />
            <span>Enroll New Connector</span>
          </button>
          <button
            onClick={fetchData}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {showEnrollForm && (
        <form
          onSubmit={handleEnrollConnector}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1 space-y-1">
            <label className="text-xs font-bold text-slate-700">Connector Node Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Vikram Production VPC Node-01"
              value={newNodeName}
              onChange={(e) => setNewNodeName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit"
            disabled={enrolling}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
          >
            {enrolling ? 'Generating Token...' : 'Generate Machine Token'}
          </button>
        </form>
      )}

      {enrolledCreds && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-emerald-900">
              Connector Enrolled: {enrolledCreds.name} (Copy this token now—shown only once!)
            </div>
            <a
              href={`/api/v1/connectors/env?token=${encodeURIComponent(enrolledCreds.token)}&name=${encodeURIComponent(enrolledCreds.name)}`}
              download=".env"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .env with This Token</span>
            </a>
          </div>
          <pre className="p-3 rounded-xl bg-white border border-emerald-200 text-xs font-mono text-slate-800 overflow-x-auto">
            {`MACHINE_TOKEN="${enrolledCreds.token}"\nCONNECTOR_NAME="${enrolledCreds.name}"`}
          </pre>
        </div>
      )}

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
              const lastSeenMs = c.lastSeenAt ? Date.now() - new Date(c.lastSeenAt).getTime() : Infinity;
              const isHealthy = c.status === 'ACTIVE' && lastSeenMs < 45000;
              const caps: string[] = typeof c.capabilities === 'string' ? JSON.parse(c.capabilities || '[]') : (c.capabilities || []);

              const handleEnrollConnector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeName.trim()) return;
    setEnrolling(true);
    try {
      const res = await fetch('/api/v1/connectors/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newNodeName.trim(),
          capabilities: [
            'DISCOVERY',
            'READ_ONLY_SEARCH',
            'DRY_RUN',
            'APPROVAL_GATED_ERASURE',
            'APPROVAL_GATED_CORRECTION',
          ],
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        setEnrolledCreds({ name: data.name, token: data.token });
        setNewNodeName('');
        setShowEnrollForm(false);
        await fetchData();
      } else {
        alert(`Enrollment failed: ${data.error || 'Unknown error'}`);
      }
    } finally {
      setEnrolling(false);
    }
  };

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
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Dispatch Read-Only Search Job</span>
                    </button>

                    <button
                      disabled={triggering}
                      onClick={() => handleTriggerTestJob(c.id, 'DISCOVERY')}
                      className="py-2 px-3 rounded-xl bg-[#0b192c] hover:bg-[#132947] text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Terminal className="w-3.5 h-3.5 text-emerald-400" />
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
                    let executedSql: string | null = null;
                    try {
                      if (job.resultMetadata) {
                        const m = typeof job.resultMetadata === 'string' ? JSON.parse(job.resultMetadata) : job.resultMetadata;
                        if (m.executedSql) executedSql = m.executedSql;
                        if (m.matchCount !== undefined) metaText = `${m.matchCount} records found (${m.note || 'scanned'})`;
                        else if (m.tables) metaText = `${m.tables.length} tables discovered: ${m.tables.map((t: any) => t.name).join(', ')}`;
                        else if (m.success) metaText = `Record ${m.targetId || ''} purged`;
                        else if (m.info) metaText = m.info;
                        else if (m.error) metaText = `Error: ${m.error}`;
                      }
                    } catch {}

                    const handleEnrollConnector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeName.trim()) return;
    setEnrolling(true);
    try {
      const res = await fetch('/api/v1/connectors/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newNodeName.trim(),
          capabilities: [
            'DISCOVERY',
            'READ_ONLY_SEARCH',
            'DRY_RUN',
            'APPROVAL_GATED_ERASURE',
            'APPROVAL_GATED_CORRECTION',
          ],
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        setEnrolledCreds({ name: data.name, token: data.token });
        setNewNodeName('');
        setShowEnrollForm(false);
        await fetchData();
      } else {
        alert(`Enrollment failed: ${data.error || 'Unknown error'}`);
      }
    } finally {
      setEnrolling(false);
    }
  };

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
                        <td className="px-5 py-3.5 text-slate-600 text-[11px] max-w-sm">
                          <div>{metaText}</div>
                          {executedSql && (
                            <div className="mt-1 font-mono text-[9px] bg-slate-950 text-emerald-400 p-1.5 rounded border border-slate-800 truncate select-all" title={executedSql}>
                              {executedSql}
                            </div>
                          )}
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

      {/* 5. In-VPC Deployment Hub & Download Center */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold uppercase tracking-wider">
              <Download className="w-3 h-3" />
              <span>Customer In-VPC Deployment Hub</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Download & Deploy In-VPC Data Connector
            </h3>
            <p className="text-xs text-slate-500 max-w-2xl">
              Install this daemon inside your corporate network or private cloud VPC (AWS, Azure, GCP, or On-Prem). It executes strictly inside your network with zero inbound firewall ports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/downloads/dpdp-connector.zip"
              download="dpdp-connector.zip"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Connector Package (.zip)</span>
            </a>

            <a
              href="/api/v1/connectors/env"
              download=".env"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors cursor-pointer"
              title="Download pre-populated .env file with your organization machine token"
            >
              <Key className="w-3.5 h-3.5 text-slate-500" />
              <span>Download Pre-configured .env</span>
            </a>
          </div>
        </div>

        {/* 3-Step Setup Guide */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100 space-y-2">
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
              1
            </div>
            <h4 className="font-bold text-xs text-slate-900">Extract Inside Private VPC</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Download <code>dpdp-connector.zip</code> and extract it onto any internal server, VM (e.g. AWS EC2, Azure VM), or Kubernetes cluster that has network access to your database.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100 space-y-2">
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
              2
            </div>
            <h4 className="font-bold text-xs text-slate-900">Connect to Company Database</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Open <code>.env</code> and set <code>TARGET_POSTGRES_URL</code> to your local confidential database (e.g. <code>postgresql://user:pass@10.0.1.5:5432/crm_db</code>). Your database credentials never leave your VPC!
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100 space-y-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
              3
            </div>
            <h4 className="font-bold text-xs text-slate-900">Start Daemon & Pair</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Run <code>docker compose up -d</code> or <code>npm start</code>. The daemon calls out to SaaS using your <code>MACHINE_TOKEN</code>. This page will immediately turn green: <strong>ONLINE & HEALTHY</strong>!
            </p>
          </div>
        </div>

        {/* 6. Terminal Commands (Docker / Compose / Node.js) */}
        <div className="bg-[#0b1220] rounded-2xl p-5 text-white shadow-sm space-y-3 font-mono text-xs border border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-slate-400 border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2 text-slate-200 font-sans font-bold">
              <Container className="w-4 h-4 text-emerald-400" />
              <span>Launch Commands for Your IT Team</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800 font-sans">
              <button
                onClick={() => setDaemonTab('docker')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  daemonTab === 'docker' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Docker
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

          <div className="text-slate-400 font-sans text-[11px]">
            {daemonTab === 'docker' && <span>Run isolated Docker container with zero inbound open ports:</span>}
            {daemonTab === 'compose' && <span>Run detached multi-container stack with auto-restart on system reboot:</span>}
            {daemonTab === 'node' && <span>Run directly on any bare-metal Linux or Windows host:</span>}
          </div>

          {/* Code Snippet Box */}
          {daemonTab === 'docker' && (
            <div className="relative bg-black/60 p-4 rounded-xl border border-slate-800 text-emerald-400 select-all font-mono text-[11px] leading-relaxed">
              <button
                onClick={() => {
                  navigator.clipboard.writeText('docker run -d --name dpdp-connector --restart unless-stopped -e SAAS_BASE_URL=http://localhost:3000 -e MACHINE_TOKEN=dpdp-connector-token-demo-mumbai-01 dpdp-connector');
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                title="Copy Command"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <div className="text-slate-500"># 1. Unzip downloaded package and build image</div>
              <div>unzip dpdp-connector.zip && cd dpdp-connector</div>
              <div>docker build -t dpdp-connector .</div>
              <div className="mt-2 text-slate-500"># 2. Run background daemon connected to SaaS</div>
              <div>docker run -d --name dpdp-connector --restart unless-stopped \</div>
              <div className="pl-4">-e SAAS_BASE_URL=http://localhost:3000 \</div>
              <div className="pl-4">-e MACHINE_TOKEN=dpdp-connector-token-demo-mumbai-01 \</div>
              <div className="pl-4">dpdp-connector</div>
            </div>
          )}

          {daemonTab === 'compose' && (
            <div className="relative bg-black/60 p-4 rounded-xl border border-slate-800 text-emerald-400 select-all font-mono text-[11px] leading-relaxed">
              <button
                onClick={() => {
                  navigator.clipboard.writeText('unzip dpdp-connector.zip && docker compose -f docker-compose.connector.yml up -d');
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                title="Copy Command"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <div className="text-slate-500"># 1. Unzip package and start connector in detached mode</div>
              <div>unzip dpdp-connector.zip</div>
              <div>docker compose -f docker-compose.connector.yml up -d</div>
              <div className="mt-2 text-slate-500"># 2. Stream live heartbeat and polling logs</div>
              <div>docker compose -f docker-compose.connector.yml logs -f</div>
            </div>
          )}

          {daemonTab === 'node' && (
            <div className="relative bg-black/60 p-4 rounded-xl border border-slate-800 text-emerald-400 select-all font-mono text-[11px] leading-relaxed">
              <button
                onClick={() => {
                  navigator.clipboard.writeText('unzip dpdp-connector.zip && npm install && npm start');
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                title="Copy Command"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <div className="text-slate-500"># 1. Unzip package and install dependencies</div>
              <div>unzip dpdp-connector.zip</div>
              <div>npm install && npm start</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
