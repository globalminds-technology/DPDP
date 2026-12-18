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

  // Map current route to clean 4-pillar breadcrumb & page title for better UX
  const routeMeta: Record<string, { pillar: string; title: string }> = {
    '/org/dashboard': { pillar: '1. Overview', title: 'Executive Overview' },
    '/org/notices': { pillar: '2. Consent & Notices', title: 'Notices & Consents' },
    '/org/inventory': { pillar: '2. Consent & Notices', title: 'Data Inventory & Purposes' },
    '/org/consent-banner': { pillar: '2. Consent & Notices', title: 'Web Consent Banner SDK' },
    '/org/retention': { pillar: '2. Consent & Notices', title: 'Retention & Controlled Deletion' },
    '/org/requests': { pillar: '3. Privacy Ops & Rights', title: 'Rights & Grievances' },
    '/org/incidents': { pillar: '3. Privacy Ops & Rights', title: 'Breach Management' },
    '/org/children-data': { pillar: '3. Privacy Ops & Rights', title: "Children's Data (Sec. 9)" },
    '/org/vendors': { pillar: '3. Privacy Ops & Rights', title: 'Vendor Risk (Sec. 8)' },
    '/org/dpia': { pillar: '3. Privacy Ops & Rights', title: 'DPIA Assessments (Sec. 10)' },
    '/org/connectors': { pillar: '4. Infrastructure & Governance', title: 'In-VPC Data Connectors' },
    '/org/reports': { pillar: '4. Infrastructure & Governance', title: 'Compliance & SLA Reports' },
    '/org/notifications': { pillar: '4. Infrastructure & Governance', title: 'Citizen Notifications' },
    '/org/audit': { pillar: '4. Infrastructure & Governance', title: 'Immutable Audit Ledger' },
    '/org/settings': { pillar: '4. Infrastructure & Governance', title: 'Settings & Team' },
    '/platform': { pillar: '4. Infrastructure & Governance', title: 'SaaS Tenants Hub' },
  };
  const currentMeta = routeMeta[pathname] || { pillar: 'Workspace', title: 'DPDP Compliance' };

  return (
    <div className="min-h-screen bg-[#f4f7f9] text-slate-900 flex font-sans antialiased selection:bg-emerald-100 selection:text-emerald-950">
      {/* 1. Deep Executive Navy Sidebar */}
      <aside className="w-68 bg-[#0b192c] text-slate-200 border-r border-[#162c4a] flex flex-col justify-between shrink-0 select-none h-screen sticky top-0 z-30 shadow-xl">
        <div className="p-4 space-y-5 overflow-y-auto">
          {/* Organization Workspace Switcher Header */}
          <div className="relative pb-3.5 border-b border-[#193050]">
            <button
              onClick={() => setShowOrgDropdown(!showOrgDropdown)}
              className="w-full flex items-center justify-between p-2 rounded-xl bg-[#112540]/70 hover:bg-[#152d4d] border border-[#1e3a5f]/70 transition-colors group cursor-pointer text-left"
              title="Click to switch active organization"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-extrabold text-sm shadow-xs shrink-0">
                  {orgName.charAt(0).toUpperCase()}
                </div>
                <div className="truncate min-w-0">
                  <div className="text-xs font-bold text-white leading-tight truncate">
                    {orgName}
                  </div>
                  <div className="text-[10px] text-emerald-300/90 font-medium flex items-center gap-1 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>Active Workspace</span>
                  </div>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-transform shrink-0" />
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

          {/* 4-Pillar Navigation Groups */}
          <nav className="space-y-5">
            {/* Pillar 1: OVERVIEW */}
            <div>
              <div className="text-[10px] font-bold text-slate-400/80 tracking-widest uppercase px-3 mb-1.5 select-none pointer-events-none">
                1. OVERVIEW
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

            {/* Pillar 2: CONSENT & NOTICES */}
            <div>
              <div className="text-[10px] font-bold text-slate-400/80 tracking-widest uppercase px-3 mb-1.5 select-none pointer-events-none">
                2. CONSENT &amp; NOTICES
              </div>
              <div className="space-y-0.5">
                <NavItem
                  href="/org/notices"
                  active={pathname === '/org/notices'}
                  icon={ShieldCheck}
                  label="Notices & Consents"
                  badge={<span className="bg-emerald-500/15 text-emerald-300 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-emerald-500/30">Live</span>}
                />
                <NavItem
                  href="/org/inventory"
                  active={pathname === '/org/inventory'}
                  icon={FileText}
                  label="Inventory & Purposes"
                />
                <NavItem
                  href="/org/consent-banner"
                  active={pathname === '/org/consent-banner'}
                  icon={Code2}
                  label="Web Consent Banner"
                  badge={<span className="bg-teal-500/15 text-teal-300 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-teal-500/30">SDK</span>}
                />
                <NavItem
                  href="/org/retention"
                  active={pathname === '/org/retention'}
                  icon={Bell}
                  label="Retention Policies"
                />
              </div>
            </div>

            {/* Pillar 3: PRIVACY OPS & RIGHTS */}
            <div>
              <div className="text-[10px] font-bold text-slate-400/80 tracking-widest uppercase px-3 mb-1.5 select-none pointer-events-none">
                3. PRIVACY OPS &amp; RIGHTS
              </div>
              <div className="space-y-0.5">
                <NavItem
                  href="/org/requests"
                  active={pathname === '/org/requests'}
                  icon={Users}
                  label="Rights & Grievances"
                  badge={<span className="bg-slate-800 text-slate-300 font-semibold text-[10px] px-1.5 py-0.5 rounded-full">Sec. 12</span>}
                />
                <NavItem
                  href="/org/incidents"
                  active={pathname === '/org/incidents'}
                  icon={AlertTriangle}
                  label="Breach Management"
                />
                <NavItem
                  href="/org/children-data"
                  active={pathname === '/org/children-data'}
                  icon={Baby}
                  label="Children's Data"
                  badge={<span className="bg-amber-500/15 text-amber-300 font-semibold text-[10px] px-1.5 py-0.5 rounded-full border border-amber-500/30">Sec. 9</span>}
                />
                <NavItem
                  href="/org/vendors"
                  active={pathname === '/org/vendors'}
                  icon={Building}
                  label="Vendor Risk"
                  badge={<span className="bg-sky-500/15 text-sky-300 font-semibold text-[10px] px-1.5 py-0.5 rounded-full border border-sky-500/30">Sec. 8</span>}
                />
                <NavItem
                  href="/org/dpia"
                  active={pathname === '/org/dpia'}
                  icon={FileCheck2}
                  label="DPIA Assessments"
                  badge={<span className="bg-indigo-500/15 text-indigo-300 font-semibold text-[10px] px-1.5 py-0.5 rounded-full border border-indigo-500/30">Sec. 10</span>}
                />
              </div>
            </div>

            {/* Pillar 4: INFRASTRUCTURE & GOVERNANCE */}
            <div>
              <div className="text-[10px] font-bold text-slate-400/80 tracking-widest uppercase px-3 mb-1.5 select-none pointer-events-none">
                4. INFRASTRUCTURE &amp; GOVERNANCE
              </div>
              <div className="space-y-0.5">
                <NavItem
                  href="/org/connectors"
                  active={pathname === '/org/connectors'}
                  icon={Layers}
                  label="Data Connectors"
                />
                <NavItem
                  href="/org/reports"
                  active={pathname === '/org/reports'}
                  icon={Activity}
                  label="Compliance Reports"
                />
                <NavItem
                  href="/org/notifications"
                  active={pathname === '/org/notifications'}
                  icon={Mail}
                  label="Notifications"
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
                    badge={<span className="bg-emerald-500/20 text-emerald-300 font-semibold text-[10px] px-1.5 py-0.5 rounded-full border border-emerald-500/30">Admin</span>}
                  />
                )}
              </div>
            </div>
          </nav>
        </div>

        {/* User Profile Card */}
        <div className="p-3.5 border-t border-[#193050] bg-[#081322] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">
              {getInitials(displayName)}
            </div>
            <div className="truncate">
              <div className="text-xs font-bold text-white truncate">
                {displayName}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {displayRole}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Sign out of platform"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        {/* Top utility & breadcrumb bar */}
        <header className="h-14 px-8 flex items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 backdrop-blur-sm sticky top-0 z-20">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#0b192c] text-emerald-300 font-semibold tracking-wide shrink-0">
              {currentMeta.pillar}
            </span>
            <span className="text-slate-300">/</span>
            <span className="font-bold text-slate-800 truncate">{currentMeta.title}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href={portalUrl}
              target="_blank"
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 text-xs text-slate-700 hover:text-emerald-700 flex items-center gap-1.5 font-semibold transition-colors shadow-2xs"
            >
              <span>Citizen Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2.5 py-1 rounded-full text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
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
      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 group cursor-pointer ${
        active
          ? 'bg-emerald-500/15 text-white font-semibold border border-emerald-400/30 shadow-xs'
          : 'text-slate-300 hover:bg-[#132947] hover:text-white'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon
          className={`w-4 h-4 shrink-0 transition-colors ${
            active ? 'text-emerald-400' : 'text-slate-400 group-hover:text-emerald-300'
          }`}
        />
        <span className="truncate">{label}</span>
      </div>
      {badge}
    </Link>
  );
}
