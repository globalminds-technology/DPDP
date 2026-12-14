'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutGrid,
  Bell,
  FileText,
  ShieldCheck,
  Users,
  MessageSquare,
  AlertTriangle,
  Activity,
  Layers,
  Settings,
  ChevronDown,
  ExternalLink,
  LogOut,
  Building,
  Code2,
  Baby,
  FileCheck2,
  Mail,
} from 'lucide-react';

interface SessionData {
  userId: string;
  email: string;
  displayName: string;
  organizationId: string;
  organizationName: string;
  role: string;
}

export default function ModernAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<SessionData | null>(null);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [showOrgDropdown, setShowOrgDropdown] = useState(false);

  // Check if current route is public (like /portal, /portal/*, /login, /register, or landing /)
  const isPublicPage = pathname === '/' || pathname.startsWith('/portal') || pathname === '/login' || pathname === '/register';

  useEffect(() => {
    fetch('/api/v1/me')
      .then((r) => (r.ok ? r.json().catch(() => null) : null))
      .then(async (data) => {
        if (!data) return;
        if (data.authenticated) {
          setSession(data.session);
        } else if (!isPublicPage) {
          // Enforce explicit authentication; redirect unauthenticated users to /login
          router.push('/login');
        }
      })
      .catch(() => {});

    fetch('/api/v1/organizations')
      .then((r) => (r.ok ? r.json().catch(() => null) : null))
      .then((data) => {
        if (data?.organizations) {
          setOrganizations(data.organizations);
        }
      })
      .catch(() => {});
  }, [pathname]);

  const handleSwitchOrg = async (orgId: string) => {
    try {
      const res = await fetch('/api/v1/auth/switch-org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId: orgId }),
      });
      if (res.ok) {
        setShowOrgDropdown(false);
        window.location.reload();
      }
    } catch (err) {
      console.error('Failed to switch workspace', err);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    setSession(null);
    router.push('/login');
    router.refresh();
  };

  // If public page (like /portal, /login, / landing), render clean layout
  if (isPublicPage) {
    return <div className="min-h-screen bg-slate-50 text-slate-900">{children}</div>;
  }

  // Get user avatar initials
  const getInitials = (name?: string) => {
    if (!name) return 'VM';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const displayName = session?.displayName || 'Vikram Mehta';
  const displayRole = session?.role === 'ORG_ADMIN' ? 'Org Admin' : (session?.role || 'Org Admin');
  const orgName = session?.organizationName || 'Acme Technologies';

  const currentOrg = organizations.find((o) => o.id === session?.organizationId);
  const portalUrl = currentOrg?.slug ? `/portal/${currentOrg.slug}` : '/portal';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex font-sans antialiased selection:bg-blue-100 selection:text-blue-900">
      {/* 1. Left Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200/80 flex flex-col justify-between shrink-0 select-none h-screen sticky top-0 z-30">
        <div className="p-4 space-y-5 overflow-y-auto">
          {/* Organization Workspace Switcher Header */}
          <div className="relative pb-3 border-b border-slate-100">
            <button
              onClick={() => setShowOrgDropdown(!showOrgDropdown)}
              className="w-full flex items-center justify-between p-1 rounded-xl hover:bg-slate-50 transition-colors group cursor-pointer text-left"
              title="Click to switch active organization"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                  {orgName.charAt(0).toUpperCase()}
                </div>
                <div className="truncate min-w-0">
                  <div className="text-xs font-bold text-slate-900 leading-tight truncate">
                    {orgName}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                    <span>Active Workspace</span>
                  </div>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-transform shrink-0" />
            </button>

            {/* Dropdown Menu */}
            {showOrgDropdown && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowOrgDropdown(false)}
                />
                <div className="absolute left-0 top-full mt-1 w-full bg-white rounded-xl border border-slate-200 shadow-xl z-50 p-1.5 space-y-1">
                  <div className="text-[10px] font-semibold text-slate-400 px-2 py-1 uppercase tracking-wider">
                    Switch Workspace
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-0.5">
                    {organizations.map((org) => {
                      const isSelected = org.id === session?.organizationId || org.name === orgName;
                      return (
                        <button
                          key={org.id}
                          onClick={() => handleSwitchOrg(org.id)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50 text-blue-700 font-semibold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="truncate min-w-0 pr-1">
                            <div className="truncate">{org.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono truncate">{org.slug}</div>
                          </div>
                          {isSelected && <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="pt-1 border-t border-slate-100">
                    {session?.role === 'PLATFORM_ADMIN' ? (
                      <Link
                        href="/platform"
                        onClick={() => setShowOrgDropdown(false)}
                        className="w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] text-blue-600 hover:bg-blue-50 font-medium transition-colors cursor-pointer"
                      >
                        <Building className="w-3.5 h-3.5" />
                        <span>SaaS Platform Admin Hub</span>
                      </Link>
                    ) : (
                      <Link
                        href="/register"
                        onClick={() => setShowOrgDropdown(false)}
                        className="w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] text-blue-600 hover:bg-blue-50 font-medium transition-colors cursor-pointer"
                      >
                        <Building className="w-3.5 h-3.5" />
                        <span>+ Register Subsidiary / Business</span>
                      </Link>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Navigation Groups */}
          <nav className="space-y-5">
            {/* Group 1: OVERVIEW */}
            <div>
              <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase px-3.5 mb-1.5 select-none pointer-events-none">
                OVERVIEW
              </div>
              <div className="space-y-0.5">
                <NavItem
                  href="/org/dashboard"
                  active={pathname === '/org/dashboard'}
                  icon={LayoutGrid}
                  label="Overview"
                />
              </div>
            </div>

            {/* Group 2: CONSENT OPS */}
            <div>
              <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase px-3.5 mb-1.5 select-none pointer-events-none">
                CONSENT OPS
              </div>
              <div className="space-y-0.5">
                <NavItem
                  href="/org/notices"
                  active={pathname === '/org/notices'}
                  icon={ShieldCheck}
                  label="Notices & consents"
                  badge={<span className="bg-blue-50 text-blue-600 font-semibold text-[11px] px-2 py-0.5 rounded-full">Live</span>}
                />
                <NavItem
                  href="/org/inventory"
                  active={pathname === '/org/inventory'}
                  icon={FileText}
                  label="Purposes"
                />
                <NavItem
                  href="/org/consent-banner"
                  active={pathname === '/org/consent-banner'}
                  icon={Code2}
                  label="Web Consent Banner"
                  badge={<span className="bg-emerald-50 text-emerald-600 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-emerald-100">SDK</span>}
                />
              </div>
            </div>

            {/* Group 3: PRIVACY OPS */}
            <div>
              <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase px-3.5 mb-1.5 select-none pointer-events-none">
                PRIVACY OPS
              </div>
              <div className="space-y-0.5">
                <NavItem
                  href="/org/requests"
                  active={pathname === '/org/requests'}
                  icon={Users}
                  label="Rights & grievances"
                  badge={<span className="text-slate-400 text-xs font-medium group-hover:text-blue-600">12</span>}
                />
                <NavItem
                  href="/org/incidents"
                  active={pathname === '/org/incidents'}
                  icon={AlertTriangle}
                  label="Breach management"
                />
                <NavItem
                  href="/org/children-data"
                  active={pathname === '/org/children-data'}
                  icon={Baby}
                  label="Children's data"
                  badge={<span className="bg-amber-50 text-amber-700 font-semibold text-[10px] px-1.5 py-0.5 rounded-full border border-amber-200">Sec. 9</span>}
                />
                <NavItem
                  href="/org/vendors"
                  active={pathname === '/org/vendors'}
                  icon={Building}
                  label="Vendor risk"
                  badge={<span className="bg-blue-50 text-blue-700 font-semibold text-[10px] px-1.5 py-0.5 rounded-full border border-blue-200">Sec. 8</span>}
                />
                <NavItem
                  href="/org/dpia"
                  active={pathname === '/org/dpia'}
                  icon={FileCheck2}
                  label="DPIA assessments"
                  badge={<span className="bg-purple-50 text-purple-700 font-semibold text-[10px] px-1.5 py-0.5 rounded-full border border-purple-200">Sec. 10</span>}
                />
                <NavItem
                  href="/org/reports"
                  active={pathname === '/org/reports'}
                  icon={Activity}
                  label="Compliance"
                />
              </div>
            </div>

            {/* Group 4: PLATFORM */}
            <div>
              <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase px-3.5 mb-1.5 select-none pointer-events-none">
                PLATFORM
              </div>
              <div className="space-y-0.5">
                <NavItem
                  href="/org/connectors"
                  active={pathname === '/org/connectors'}
                  icon={Layers}
                  label="Integrations"
                />
                <NavItem
                  href="/org/notifications"
                  active={pathname === '/org/notifications'}
                  icon={Mail}
                  label="Notifications"
                  badge={<span className="bg-emerald-50 text-emerald-700 font-semibold text-[10px] px-1.5 py-0.5 rounded-full border border-emerald-200">Sec. 12</span>}
                />
                <NavItem
                  href="/org/audit"
                  active={pathname === '/org/audit'}
                  icon={ShieldCheck}
                  label="Audit Ledger"
                />
                <NavItem
                  href="/org/settings"
                  active={pathname === '/org/settings'}
                  icon={Settings}
                  label="Settings & Team"
                />
                {session?.role === 'PLATFORM_ADMIN' && (
                  <NavItem
                    href="/platform"
                    active={pathname === '/platform'}
                    icon={Building}
                    label="SaaS Tenants Hub"
                    badge={<span className="bg-purple-50 text-purple-700 font-semibold text-[10px] px-1.5 py-0.5 rounded-full border border-purple-200">Super Admin</span>}
                  />
                )}
              </div>
            </div>
          </nav>
        </div>

        {/* User Profile Card (Strictly Locked to Authenticated User; Sign Out to Switch Account) */}
        <div className="p-3.5 border-t border-slate-100 bg-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#0c162d] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
              {getInitials(displayName)}
            </div>
            <div className="truncate">
              <div className="text-xs font-bold text-slate-900 truncate">
                {displayName}
              </div>
              <div className="text-[10px] text-slate-500 truncate">
                {displayRole}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Sign out of platform"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        {/* Top utility sub-bar: Citizen Portal + Live badge on the top right */}
        <div className="h-12 px-8 flex items-center justify-end gap-3 border-b border-slate-200/50 bg-white/50 backdrop-blur-xs">
          <Link
            href={portalUrl}
            target="_blank"
            className="text-xs text-slate-500 hover:text-blue-600 flex items-center gap-1.5 font-medium transition-colors"
          >
            <span>Citizen Portal</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </Link>

          {/* Live badge set near Citizen Portal */}
          <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-0.5 rounded-full text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live</span>
          </div>
        </div>

        <main className="flex-1 p-8 max-w-7xl w-full">
          {children}
        </main>
      </div>
    </div>
  );
}

function NavItem({
  href,
  active,
  icon: Icon,
  label,
  badge,
}: {
  href: string;
  active: boolean;
  icon: any;
  label: string;
  badge?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 group cursor-pointer ${
        active
          ? 'bg-blue-50 text-blue-600 font-semibold shadow-2xs border border-blue-100/60'
          : 'text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:font-medium'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <Icon
          className={`w-4 h-4 transition-colors ${
            active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'
          }`}
        />
        <span>{label}</span>
      </div>
      {badge}
    </Link>
  );
}
