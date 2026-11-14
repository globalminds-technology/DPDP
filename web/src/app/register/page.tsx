'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Shield,
  Building,
  ArrowRight,
  Lock,
  Mail,
  User,
  Globe,
  CheckCircle2,
  Cpu,
} from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    organizationName: '',
    slug: '',
    industry: 'Healthcare & Hospitals',
    adminName: '',
    email: '',
    password: '',
    dpoContact: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const autoSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    setFormData((prev) => ({
      ...prev,
      organizationName: name,
      slug: prev.slug === '' || prev.slug === autoSlug.slice(0, -1) ? autoSlug : prev.slug,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok) {
        // Automatically redirects straight into their new workspace!
        router.push('/org/dashboard');
        router.refresh();
      } else {
        setError(data.error || 'Failed to register organization.');
      }
    } catch {
      setError('Network error occurred during registration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-center items-center p-4 py-12 selection:bg-blue-100 selection:text-blue-900">
      <div className="max-w-xl w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-xs font-semibold">
            <Shield className="w-3.5 h-3.5 text-blue-600" />
            <span>DPDP Act 2023 Compliance Onboarding</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Register Your Organization
          </h1>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Set up an isolated enterprise workspace for Data Principal Rights, automated in-VPC deletion, and 72-hour breach compliance.
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-sm space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200/60 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 text-xs">
            {/* Section 1: Company Profile */}
            <div className="space-y-3">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-slate-400" />
                <span>1. Organization Profile</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">
                    Legal Organization Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apollo Hospitals Enterprise Ltd"
                    value={formData.organizationName}
                    onChange={handleNameChange}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Dedicated URL Slug *
                  </label>
                  <div className="flex items-center">
                    <span className="text-slate-400 bg-slate-100 px-2.5 py-2.5 rounded-l-xl border border-r-0 border-slate-200 text-[11px]">
                      /portal/
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="apollo-hospitals"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-r-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors font-mono text-[11px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Industry Sector</label>
                  <select
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors text-xs"
                  >
                    <option value="Healthcare & Hospitals">Healthcare & Hospitals</option>
                    <option value="Banking & Financial Services">Banking & Financial Services</option>
                    <option value="E-Commerce & Quick Commerce">E-Commerce & Quick Commerce</option>
                    <option value="Software & SaaS Products">Software & SaaS Products</option>
                    <option value="Telecom & Internet">Telecom & Internet</option>
                    <option value="Education & EdTech">Education & EdTech</option>
                    <option value="Logistics & Supply Chain">Logistics & Supply Chain</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Primary Admin Credentials */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>2. Primary Administrator (Org Admin)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. K. Prathap"
                    value={formData.adminName}
                    onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Work Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="admin@company.in"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Account Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Create a strong master password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Encrypted with bcrypt one-way hashing before storage.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature Highlights Banner */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 space-y-1.5 text-[11px] text-slate-600">
              <div className="flex items-center gap-2 font-medium text-slate-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Automatic Provisions on Registration:</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-slate-500 pl-1">
                <li>Isolated multi-tenant database boundary</li>
                <li>Pre-generated in-VPC Data Connector machine token</li>
                <li>Branded public citizen intake portal at <code className="font-mono text-slate-700">/portal/{formData.slug || 'your-slug'}</code></li>
              </ul>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span>Provisioning Tenant Workspace...</span>
              ) : (
                <>
                  <span>Register & Launch Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Links */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Already have an account?</span>
            <Link href="/login" className="text-blue-600 font-semibold hover:underline">
              Sign In to Existing Workspace ↗
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
