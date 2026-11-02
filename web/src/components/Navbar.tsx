'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Shield,
  Layers,
  FileText,
  Clock,
  Radio,
  AlertTriangle,
  FileCheck,
  BarChart3,
  Users,
  ChevronDown,
  Building,
  UserCheck,
  ExternalLink,
  LogOut,
} from 'lucide-react';

interface SessionData {
  userId: string;
  email: string;
  displayName: string;
  organizationId: string;
  organizationName: string;
  role: string;
}

const DEMO_PERSONAS = [
  { role: 'PLATFORM_ADMIN', email: 'admin@dpdp-platform.gov', label: 'Super Admin (Platform)' },
  { role: 'ORG_ADMIN', email: 'orgadmin@acmecorp.in', label: 'Org Admin (Vikram)' },
  { role: 'PRIVACY_OFFICER', email: 'privacy@acmecorp.in', label: 'Privacy Officer (Neha)' },
  { role: 'DPO', email: 'dpo@acmecorp.in', label: 'DPO (Arjun Nambiar)' },
  { role: 'REQUEST_HANDLER', email: 'handler@acmecorp.in', label: 'Request Handler (Kavita)' },
  { role: 'AUDITOR', email: 'auditor@auditfirm.com', label: 'Auditor (Deepak Joshi)' },
  { role: 'INCIDENT_RESPONDER', email: 'security@acmecorp.in', label: 'Incident Responder (Rohan)' },
  { role: 'DATA_PRINCIPAL', email: 'priya.sharma@example.com', label: 'Data Principal (Priya Sharma)' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<SessionData | null>(null);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    fetch('/api/v1/me')
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated) {
          setSession(data.session);
        }
      })
      .catch(() => {});
  }, [pathname]);

  const handleRoleSwitch = async (email: string) => {
    setSwitching(true);
    try {
      const res = await fetch('/api/v1/auth/switch-demo-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        const data = await res.json();
        setSession(data.session);
        setShowRoleMenu(false);
        router.refresh();
      }
    } finally {
      setSwitching(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    setSession(null);
    router.push('/login');
  };

  // Nav items for organization workspace
  const navItems = [
    { name: 'Dashboard', href: '/org/dashboard', icon: BarChart3 },
    { name: 'Data Inventory', href: '/org/inventory', icon: Layers },
    { name: 'Principal Requests', href: '/org/requests', icon: FileText },
    { name: 'Retention & Erasure', href: '/org/retention', icon: Clock },
    { name: 'Notices & Consent', href: '/org/notices', icon: FileCheck },
    { name: 'Data Connectors', href: '/org/connectors', icon: Radio },
    { name: 'Incident Response', href: '/org/incidents', icon: AlertTriangle },
    { name: 'Audit Trail', href: '/org/audit', icon: Shield },
    { name: 'Reports', href: '/org/reports', icon: BarChart3 },
  ];

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50 shadow-md">
      {/* Top Banner: Tenant & Role Switcher */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between border-b border-slate-800 text-xs">
        <div className="flex items-center space-x-3">
          <Link href="/" className="flex items-center space-x-2 font-bold text-indigo-400 text-sm hover:text-indigo-300">
            <Shield className="w-5 h-5 text-indigo-400" />
            <span>DPDP Compliance Platform</span>
          </Link>
          <span className="text-slate-600">|</span>
          <div className="flex items-center space-x-1.5 text-slate-300">
            <Building className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-medium text-slate-200">
              {session?.organizationName || 'Acme Technologies India Pvt Ltd'}
            </span>
          </div>
        </div>

        {/* Quick Role Switcher */}
        <div className="flex items-center space-x-3">
          <Link
            href="/portal"
            className="flex items-center space-x-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 font-medium transition"
          >
            <span>Public Data Principal Portal</span>
            <ExternalLink className="w-3 h-3 ml-0.5" />
          </Link>

          {/* Persona selector dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-950 border border-indigo-700/60 text-indigo-200 hover:bg-indigo-900 transition font-medium"
            >
              <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>Role: <strong className="text-white">{session?.role || 'ORG_ADMIN'}</strong></span>
              <ChevronDown className="w-3 h-3 ml-1" />
            </button>

            {showRoleMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-2 z-50 text-slate-200">
                <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-700 pb-1 mb-1">
                  Switch Active Role Persona (1-Click)
                </div>
                {DEMO_PERSONAS.map((p) => (
                  <button
                    key={p.email}
                    disabled={switching}
                    onClick={() => handleRoleSwitch(p.email)}
                    className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-slate-700 transition ${
                      session?.role === p.role ? 'bg-indigo-900/60 text-indigo-300 font-semibold' : ''
                    }`}
                  >
                    <span>{p.label}</span>
                    <span className="text-[10px] text-slate-400 px-1.5 py-0.5 rounded bg-slate-900">
                      {p.role}
                    </span>
                  </button>
                ))}
                {session?.role === 'PLATFORM_ADMIN' && (
                  <div className="border-t border-slate-700 mt-1 pt-1">
                    <Link
                      href="/platform"
                      onClick={() => setShowRoleMenu(false)}
                      className="block px-3 py-1.5 text-xs text-amber-300 hover:bg-slate-700 font-medium"
                    >
                      🛡️ Open Platform Admin Portal
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {session ? (
            <button
              onClick={handleLogout}
              title="Logout"
              className="text-slate-400 hover:text-red-400 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          ) : (
            <Link href="/login" className="text-indigo-400 hover:underline">
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Main Navigation Bar */}
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-1 overflow-x-auto py-1.5 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
