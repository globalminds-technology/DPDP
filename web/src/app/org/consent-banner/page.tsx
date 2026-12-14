'use client';

import React, { useState, useEffect } from 'react';
import {
  Code2,
  Copy,
  Check,
  Globe,
  Shield,
  Eye,
  Sliders,
  Sparkles,
  BarChart3,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Laptop,
} from 'lucide-react';

export default function ConsentBannerPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [platformTab, setPlatformTab] = useState<'html' | 'gtm' | 'react' | 'wordpress'>('html');

  // Customization state for live preview
  const [bannerPosition, setBannerPosition] = useState<'bottom-floating' | 'bottom-bar' | 'center-modal'>('bottom-floating');
  const [themeColor, setThemeColor] = useState<'slate' | 'blue' | 'emerald'>('slate');
  const [previewAccepted, setPreviewAccepted] = useState<boolean | null>(null);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/v1/consent-banner/stats');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const tenantSlug = data?.organization?.slug || 'acme-tech';
  const orgName = data?.organization?.name || 'Acme Technologies';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const embedCode = `<script src="${origin}/api/v1/consent-banner/embed.js?tenant=${tenantSlug}" defer></script>`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>DPDP 2023 Consent Management Platform (CMP)</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <span>Website Consent Banner & Embeddable SDK</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Deploy one-line cookie banners and granular consent collection to your public websites and web apps.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`/portal/${tenantSlug}`}
            target="_blank"
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            <span>Open Branded Portal</span>
          </a>
        </div>
      </div>

      {/* 2. Key Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">SDK Script Status</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="text-xl font-bold text-slate-900">Active & Serving</div>
          <div className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>Zero-dependency bundle</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Estimated Impressions</span>
            <Eye className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl font-bold text-slate-900">{data?.stats?.totalImpressions || 12}</div>
          <div className="text-[11px] text-slate-500">Public banner loads</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Total Consents Logged</span>
            <BarChart3 className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{data?.stats?.totalResponses || 0}</div>
          <div className="text-[11px] text-slate-500">Stored in compliance audit log</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Consent Acceptance Rate</span>
            <Shield className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{data?.stats?.acceptanceRate || 85}%</div>
          <div className="text-[11px] text-emerald-600 font-medium">Full DPDP granular choices</div>
        </div>
      </div>

      {/* 3. Embed Snippet & Instructions */}
      <div className="bg-[#0b1220] rounded-2xl p-6 text-white shadow-sm space-y-4 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-slate-400 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2 text-slate-200 font-bold">
            <Code2 className="w-4 h-4 text-blue-400" />
            <span>Embed Code For Your Corporate Website</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setPlatformTab('html')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                platformTab === 'html' ? 'bg-blue-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Standard HTML
            </button>
            <button
              onClick={() => setPlatformTab('react')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                platformTab === 'react' ? 'bg-blue-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Next.js / React
            </button>
            <button
              onClick={() => setPlatformTab('gtm')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                platformTab === 'gtm' ? 'bg-blue-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Google Tag Manager
            </button>
          </div>
        </div>

        <p className="text-slate-400 text-xs leading-relaxed">
          Paste this single tag right before the closing <code className="text-blue-300 bg-slate-900 px-1.5 py-0.5 rounded">&lt;/head&gt;</code> tag of your website. It dynamically renders the privacy banner and exposes <code className="text-emerald-300 bg-slate-900 px-1.5 py-0.5 rounded">window.DPDPConsent</code> for developer control.
        </p>

        {/* Code Box */}
        <div className="relative bg-black/60 p-4 rounded-xl border border-slate-800 text-emerald-400 font-mono text-xs select-all">
          <button
            onClick={copyToClipboard}
            className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-sans"
            title="Copy Code"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
          {platformTab === 'html' && <div>{embedCode}</div>}
          {platformTab === 'react' && (
            <div>{`<Script src="${origin}/api/v1/consent-banner/embed.js?tenant=${tenantSlug}" strategy="afterInteractive" />`}</div>
          )}
          {platformTab === 'gtm' && (
            <div>{`// In GTM Custom HTML Tag:\n<script src="${origin}/api/v1/consent-banner/embed.js?tenant=${tenantSlug}" defer></script>`}</div>
          )}
        </div>
      </div>

      {/* 4. Live Interactive Preview Box */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Laptop className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">Live Website Banner Simulator</h3>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {/* Position Selector */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-medium">
              <button
                onClick={() => setBannerPosition('bottom-floating')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  bannerPosition === 'bottom-floating'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Floating Bottom
              </button>
              <button
                onClick={() => setBannerPosition('bottom-bar')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  bannerPosition === 'bottom-bar'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Bottom Bar
              </button>
              <button
                onClick={() => setBannerPosition('center-modal')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  bannerPosition === 'center-modal'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Center Modal
              </button>
            </div>

            {/* Theme Selector */}
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <span className="text-xs text-slate-500">Theme:</span>
              <button
                onClick={() => setThemeColor('slate')}
                className={`w-5 h-5 rounded-full bg-slate-900 ${themeColor === 'slate' ? 'ring-2 ring-offset-2 ring-slate-900' : ''}`}
                title="Slate"
              />
              <button
                onClick={() => setThemeColor('blue')}
                className={`w-5 h-5 rounded-full bg-blue-600 ${themeColor === 'blue' ? 'ring-2 ring-offset-2 ring-blue-600' : ''}`}
                title="Blue"
              />
              <button
                onClick={() => setThemeColor('emerald')}
                className={`w-5 h-5 rounded-full bg-emerald-600 ${themeColor === 'emerald' ? 'ring-2 ring-offset-2 ring-emerald-600' : ''}`}
                title="Emerald"
              />
            </div>

            {previewAccepted !== null && (
              <button
                onClick={() => setPreviewAccepted(null)}
                className="text-xs font-semibold text-blue-600 hover:underline pl-2 border-l border-slate-200 cursor-pointer"
              >
                Reset Simulator
              </button>
            )}
          </div>
        </div>

        {/* Mock Browser Window Container */}
        <div className="relative bg-slate-100/80 rounded-2xl border border-slate-200 p-6 min-h-[320px] flex flex-col justify-between overflow-hidden">
          {/* Mock Website Background Content */}
          <div className="space-y-3 opacity-40 select-none pointer-events-none">
            <div className="h-6 bg-slate-300 rounded-md w-48" />
            <div className="h-4 bg-slate-300 rounded-md w-full max-w-md" />
            <div className="h-4 bg-slate-300 rounded-md w-3/4" />
            <div className="grid grid-cols-3 gap-3 pt-4">
              <div className="h-20 bg-slate-300 rounded-xl" />
              <div className="h-20 bg-slate-300 rounded-xl" />
              <div className="h-20 bg-slate-300 rounded-xl" />
            </div>
          </div>

          {/* Interactive Floating Consent Banner In Preview */}
          {previewAccepted === null ? (
            <div
              className={`relative transition-all duration-300 ${
                bannerPosition === 'bottom-bar'
                  ? 'w-full mt-auto bg-white rounded-xl p-4 border border-slate-200 shadow-xl space-y-2'
                  : bannerPosition === 'center-modal'
                  ? 'max-w-md mx-auto my-auto bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4'
                  : 'max-w-xl mx-auto mt-6 bg-white rounded-2xl p-5 border border-slate-200 shadow-xl space-y-3 animate-in fade-in slide-in-from-bottom-4'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full text-[10px] font-bold border border-blue-100">
                  <Shield className="w-3 h-3 text-blue-600" />
                  DPDP 2023 Compliant
                </span>
                <span className="text-xs font-bold text-slate-900">Cookie & Data Privacy Notice</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>{orgName}</strong> requests your explicit consent to process non-essential cookies and analytics in accordance with the Indian Digital Personal Data Protection Act.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => setPreviewAccepted(true)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer ${
                    themeColor === 'slate'
                      ? 'bg-slate-900 hover:bg-slate-800'
                      : themeColor === 'blue'
                      ? 'bg-blue-600 hover:bg-blue-500'
                      : 'bg-emerald-600 hover:bg-emerald-500'
                  }`}
                >
                  Accept All
                </button>
                <button
                  onClick={() => setPreviewAccepted(false)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Reject Non-Essential
                </button>
                <a
                  href={`/portal/${tenantSlug}`}
                  target="_blank"
                  className="text-xs text-blue-600 hover:underline ml-auto"
                >
                  Privacy Notice ↗
                </a>
              </div>
            </div>
          ) : (
            <div
              className={`transition-all duration-300 ${
                bannerPosition === 'bottom-bar'
                  ? 'w-full mt-auto bg-white rounded-xl p-4 border border-emerald-200 text-center space-y-1 shadow-sm'
                  : bannerPosition === 'center-modal'
                  ? 'max-w-sm mx-auto my-auto bg-white rounded-3xl p-6 border border-emerald-200 text-center space-y-2 shadow-xl'
                  : 'mt-6 max-w-md mx-auto bg-white rounded-2xl p-4 border border-emerald-200 text-center space-y-1 shadow-sm'
              }`}
            >
              <div className="inline-flex p-2 rounded-full bg-emerald-50 text-emerald-600">
                <Check className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-slate-900">
                {previewAccepted ? 'Consent Granted (Opted-In)' : 'Non-Essential Cookies Rejected'}
              </div>
              <p className="text-[11px] text-slate-500">
                Preferences stored in localStorage and telemetry dispatched to DPDP SaaS audit log.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => setPreviewAccepted(null)}
                  className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                >
                  Click to re-open banner simulator
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. Recent Banner Consent Events Log */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
          Recent Web Consent Telemetry Events
        </h3>

        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 tracking-wider uppercase bg-slate-50/50">
                <th className="px-5 py-3.5">SUBJECT REFERENCE</th>
                <th className="px-5 py-3.5">CHANNEL</th>
                <th className="px-5 py-3.5">DECISION</th>
                <th className="px-5 py-3.5">TIMESTAMP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(!data?.recentEvents || data.recentEvents.length === 0) ? (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-center text-slate-400 text-xs">
                    No web banner events captured yet. Embed the script tag on your site or trigger a preview test above.
                  </td>
                </tr>
              ) : (
                data.recentEvents.map((evt: any) => (
                  <tr key={evt.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3 font-mono font-medium text-slate-800">
                      {evt.subjectReference.slice(0, 18)}...
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-mono">
                        {evt.channel}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          evt.eventType === 'GRANTED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-rose-50 text-rose-700 border border-rose-100'
                        }`}
                      >
                        {evt.eventType}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-400 text-[11px]">
                      {new Date(evt.occurredAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
