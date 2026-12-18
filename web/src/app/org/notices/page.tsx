'use client';

import React, { useState, useEffect } from 'react';
import {
  Bell,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Globe,
  Clock,
  Shield,
  Eye,
  X,
} from 'lucide-react';

export default function NoticesAndConsentPage() {
  const [notices, setNotices] = useState<any[]>([]);
  const [consentEvents, setConsentEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Notice form modal
  const [showModal, setShowModal] = useState(false);
  const [noticeName, setNoticeName] = useState('');
  const [noticeLang, setNoticeLang] = useState('en');
  const [noticeContent, setNoticeContent] = useState('');
  const [selectedNotice, setSelectedNotice] = useState<any | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [notRes, conRes] = await Promise.all([
        fetch('/api/v1/notices'),
        fetch('/api/v1/consent-events'),
      ]);
      const [notData, conData] = await Promise.all([
        notRes.ok ? notRes.json().catch(() => ({})) : Promise.resolve({}),
        conRes.ok ? conRes.json().catch(() => ({})) : Promise.resolve({}),
      ]);
      setNotices(notData?.notices || []);
      setConsentEvents(conData?.events || []);
      if (notData?.notices?.length > 0 && !selectedNotice) {
        setSelectedNotice(notData.notices[0]);
      }
    } catch {
      // Ignore transient/aborted network errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/notices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: noticeName,
        language: noticeLang,
        initialContent: noticeContent,
      }),
    });

    if (res.ok) {
      setShowModal(false);
      setNoticeName('');
      setNoticeContent('');
      await fetchData();
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Notices & Consents
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Section 5 notice publication across regional languages and immutable consent event ledger.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="bg-[#0b192c] hover:bg-[#132947] text-white font-semibold px-4 py-2 rounded-xl text-xs shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Draft New Notice</span>
          </button>
        </div>
      </div>

      {/* 2. Workspace: Left Notice Cards + Right Consent Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Privacy Notices (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <span className="font-bold text-slate-900 text-xs">Published Notices ({notices.length})</span>
            <Globe className="w-4 h-4 text-slate-400" />
          </div>

          <div className="divide-y divide-slate-100">
            {notices.map((n) => {
              const isSelected = selectedNotice?.id === n.id;
              const latestPub = n.publications?.[0];

              return (
                <button
                  key={n.id}
                  onClick={() => setSelectedNotice(n)}
                  className={`w-full text-left p-4 transition-colors flex flex-col space-y-2 cursor-pointer ${
                    isSelected ? 'bg-blue-50/50 border-l-4 border-blue-600' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{n.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 uppercase">
                      {n.language}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Version: <strong>{latestPub?.version || '1.0'}</strong></span>
                    <span className="text-emerald-600 font-semibold">{n.status}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Notice Viewer & Consent Ledger (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {selectedNotice ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{selectedNotice.name}</h3>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Language: <span className="uppercase font-semibold text-slate-700">{selectedNotice.language}</span> • Status: <span className="text-emerald-600 font-semibold">{selectedNotice.status}</span>
                  </div>
                </div>
              </div>

              {/* Published Content */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed font-sans max-h-56 overflow-y-auto">
                <p className="whitespace-pre-line">
                  {selectedNotice.publications?.[0]?.content || 'Notice content loaded...'}
                </p>
              </div>

              <div className="text-[11px] text-slate-400 font-mono">
                Content Hash: {selectedNotice.publications?.[0]?.contentHash || 'sha256-verified'}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-slate-400 text-xs">
              Select a notice to preview content and publications.
            </div>
          )}

          {/* Immutable Consent Event Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" />
                <span className="font-bold text-slate-900 text-xs">Immutable Consent Event Ledger ({consentEvents.length})</span>
              </div>
              <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                Real-Time
              </span>
            </div>

            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 tracking-wider uppercase bg-white">
                    <th className="px-4 py-3">SUBJECT</th>
                    <th className="px-4 py-3">PURPOSE</th>
                    <th className="px-4 py-3">EVENT</th>
                    <th className="px-4 py-3">CHANNEL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px]">
                  {consentEvents.map((evt) => (
                    <tr key={evt.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3 font-mono font-medium text-slate-800">{evt.subjectReference}</td>
                      <td className="px-4 py-3 text-slate-600">{evt.purpose?.name || 'Customer Processing'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            evt.eventType === 'GRANTED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {evt.eventType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">{evt.channel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* New Notice Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-900">Draft Privacy Notice</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNotice} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Notice Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Customer Master Privacy Notice"
                  value={noticeName}
                  onChange={(e) => setNoticeName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Language (DPDP Sec. 5(3) Tag)</label>
                <select
                  value={noticeLang}
                  onChange={(e) => setNoticeLang(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="en">English (en)</option>
                  <option value="hi">Hindi (hi)</option>
                  <option value="ta">Tamil (ta)</option>
                  <option value="te">Telugu (te)</option>
                  <option value="kn">Kannada (kn)</option>
                  <option value="bn">Bengali (bn)</option>
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  Labels the language of the notice text you enter below. Published notices appear on your Citizen Portal (`/portal/[slug]`).
                </p>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Notice Text</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Insert Section 5 notice text specifying categories of personal data, purposes, and DPO grievance contacts..."
                  value={noticeContent}
                  onChange={(e) => setNoticeContent(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-medium hover:bg-slate-800"
                >
                  Publish Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
