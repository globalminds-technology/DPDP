'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Lock, ArrowRight, UserCheck, CheckCircle2 } from 'lucide-react';

const DEMO_PERSONAS = [
  { role: 'PLATFORM_ADMIN', email: 'admin@dpdp-platform.gov', name: 'Super Admin', desc: 'Platform tenant orchestration & global oversight' },
  { role: 'ORG_ADMIN', email: 'orgadmin@acmecorp.in', name: 'Vikram Mehta', desc: 'Tenant administrator, source & connector configuration' },
  { role: 'PRIVACY_OFFICER', email: 'privacy@acmecorp.in', name: 'Neha Singhal', desc: 'Inventory catalog, requests review & retention management' },
  { role: 'DPO', email: 'dpo@acmecorp.in', name: 'Arjun Nambiar', desc: 'Data Protection Officer, dual approvals & legal holds' },
  { role: 'REQUEST_HANDLER', email: 'handler@acmecorp.in', name: 'Kavita Rao', desc: 'Processes Data Principal requests & verifies identity' },
  { role: 'AUDITOR', email: 'auditor@auditfirm.com', name: 'Deepak Joshi', desc: 'Read-only access to tamper-evident audit logs & evidence' },
  { role: 'INCIDENT_RESPONDER', email: 'security@acmecorp.in', name: 'Rohan Deshmukh', desc: 'Security breach intake, triage & evidence repository' },
  { role: 'DATA_PRINCIPAL', email: 'priya.sharma@example.com', name: 'Priya Sharma', desc: 'Requester tracking their personal data requests' },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('orgadmin@acmecorp.in');
  const [password, setPassword] = useState('Password@12345');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (res.ok) {
        router.push('/org/dashboard');
        router.refresh();
      } else {
        setError(data.error || 'Authentication failed');
      }
    } catch {
      setError('Network error during login');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPersona = async (personaEmail: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/auth/switch-demo-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: personaEmail }),
      });
      if (res.ok) {
        router.push('/org/dashboard');
        router.refresh();
      } else {
        setError('Failed to switch persona');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-8">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold">
          <Shield className="w-3.5 h-3.5" />
          <span>DPDP Secure Authentication & RBAC</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900">Sign in to DPDP Platform</h1>
        <p className="text-sm text-slate-600">
          Select a pre-configured role persona or sign in with your enterprise credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Left: 1-Click Persona Quick-Login */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="font-bold text-slate-900 text-sm flex items-center space-x-1.5">
              <UserCheck className="w-4 h-4 text-indigo-600" />
              <span>1-Click Role Persona Testing</span>
            </div>
            <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Instant Access
            </span>
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {DEMO_PERSONAS.map((p) => (
              <button
                key={p.email}
                disabled={loading}
                onClick={() => handleQuickPersona(p.email)}
                className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/50 transition group flex items-center justify-between"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-xs text-slate-900 group-hover:text-indigo-600 transition">
                    {p.name}
                  </div>
                  <div className="text-[11px] text-slate-500">{p.desc}</div>
                  <div className="text-[10px] font-mono text-slate-400">{p.email}</div>
                </div>
                <div className="px-2 py-1 rounded bg-slate-100 group-hover:bg-indigo-600 group-hover:text-white text-[10px] font-bold text-slate-600 transition">
                  {p.role}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Manual Login */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center space-x-1.5">
            <Lock className="w-4 h-4 text-indigo-600" />
            <span>Standard Credentials Login</span>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Corporate Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="text-[11px] text-slate-500">
              Demo credentials: password for all demo accounts is <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">Password@12345</code>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md transition disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
