'use client';

import React, { useState, useEffect } from 'react';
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
  Globe,
} from 'lucide-react';

export default function PlatformAdminPage() {
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgSlug, setOrgSlug] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('Password@12345');
  const [provisionSuccess, setProvisionSuccess] = useState<any>(null);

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
  }, []);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/organizations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: orgName,
        slug: orgSlug,
        adminEmail: adminEmail || `admin@${orgSlug}.in`,
        adminPassword: adminPassword || 'Password@12345',
      }),
    });

    if (res.ok) {
      const data = await res.json();
      setProvisionSuccess(data);
      setOrgName('');
      setOrgSlug('');
      setAdminEmail('');
      await fetchOrgs();
    } else {
      const err = await res.json();
      alert(err.error || 'Failed to create organization');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
            SaaS Platform Admin Portal (Section 6.2)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Multi-Tenant Organization Workspaces
          </h1>
          <p className="text-xs text-slate-500">
            Provision and manage customer organizations with strict tenant isolation.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <a
            href="/portal"
            target="_blank"
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition"
            title="Open the central public directory portal"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>Central Directory</span>
          </a>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Provision Organization</span>
          </button>
        </div>
      </div>

      {/* Organizations List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {organizations.map((org) => (
          <div
            key={org.id}
            className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="font-bold text-sm text-slate-900">{org.name}</span>
                <div className="text-[11px] font-mono text-slate-400">slug: {org.slug}</div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`/portal/${org.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition"
                  title="Open Citizen Privacy Portal for this organization"
                >
                  <span>Citizen Portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                  {org.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs pt-1">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 text-center">
                <div className="text-[10px] text-slate-400">MEMBERS</div>
                <div className="font-bold text-slate-800">{org._count?.memberships || 1}</div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 text-center">
                <div className="text-[10px] text-slate-400">DATA SOURCES</div>
                <div className="font-bold text-slate-800">{org._count?.dataSources || 0}</div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 text-center">
                <div className="text-[10px] text-slate-400">REQUESTS</div>
                <div className="font-bold text-slate-800">{org._count?.requests || 0}</div>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 flex items-center justify-between">
              <span>Tenant ID: <code className="font-mono">{org.id.slice(0, 10)}...</code></span>
              <span>Enrolled: {new Date(org.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Provision New Tenant Organization</h3>
              <button onClick={() => { setShowModal(false); setProvisionSuccess(null); }} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            {provisionSuccess ? (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-2">
                  <div className="font-bold text-sm">Tenant Provisioned Successfully!</div>
                  <div><strong>Organization:</strong> {provisionSuccess.organization.name}</div>
                  <div><strong>Admin Login:</strong> <code className="bg-emerald-100 px-1 py-0.5 rounded">{provisionSuccess.adminEmail}</code></div>
                  <div><strong>Default Password:</strong> <code className="bg-emerald-100 px-1 py-0.5 rounded">{provisionSuccess.defaultPassword}</code></div>
                  <div><strong>Connector Token:</strong> <code className="bg-emerald-100 px-1 py-0.5 rounded text-[10px]">{provisionSuccess.connectorToken}</code></div>
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={() => { setShowModal(false); setProvisionSuccess(null); }}
                    className="px-4 py-2 bg-slate-900 text-white rounded-xl font-medium"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateOrg} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Organization Legal Name *</label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => {
                      setOrgName(e.target.value);
                      if (!orgSlug || orgSlug === orgName.toLowerCase().replace(/[^a-z0-9]/g, '-')) {
                        setOrgSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'));
                      }
                    }}
                    placeholder="e.g. Bharat Healthcare Pvt Ltd"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tenant Slug Identifier *</label>
                  <input
                    type="text"
                    required
                    value={orgSlug}
                    onChange={(e) => setOrgSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                    placeholder="e.g. bharat-health"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Primary Admin Work Email</label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder={`admin@${orgSlug || 'company'}.in`}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Defaults to admin@{orgSlug || 'company'}.in with password: Password@12345</p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <a href="/register" target="_blank" className="text-[11px] text-blue-600 hover:underline">
                    Looking for client self-service? Open /register ↗
                  </a>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold"
                  >
                    Provision Tenant
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

