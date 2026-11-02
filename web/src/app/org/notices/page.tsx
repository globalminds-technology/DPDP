'use client';

import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Globe,
  Clock,
  Shield,
  Eye,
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
      const [notData, conData] = await Promise.all([notRes.json(), conRes.json()]);
      setNotices(notData.notices || []);
      setConsentEvents(conData.events || []);
      if (notData.notices?.length > 0 && !selectedNotice) {
        setSelectedNotice(notData.notices[0]);
      }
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
            DPDP Section 4.4 & Section 5 Notices
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Privacy Notices & Consent Event Ledger
          </h1>
          <p className="text-xs text-slate-500">
            Version-controlled privacy notices in regional languages and immutable consent events.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Publish New Notice</span>
          </button>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Notices Version Catalog (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="font-bold text-slate-900 text-sm">
              Published Privacy Notices ({notices.length})
            </div>
            <Globe className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3">
            {notices.map((n) => {
              const latestPub = n.publications?.[0];
              const isSelected = selectedNotice?.id === n.id;
              return (
                <button
                  key={n.id}
                  onClick={() => setSelectedNotice(n)}
                  className={`w-full text-left p-4 rounded-xl border transition flex flex-col space-y-2 ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/60 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{n.name}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      v{latestPub?.version || '1.0'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Language: <strong className="uppercase">{n.language}</strong></span>
                    <span>Status: {n.status}</span>
                  </div>

                  {latestPub && (
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      Content Hash: {latestPub.contentHash}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Notice Inspector (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {selectedNotice ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-slate-400 font-semibold uppercase">
                    Notice Viewer
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{selectedNotice.name}</h3>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 font-semibold">
                  Language: {selectedNotice.language.toUpperCase()}
                </span>
              </div>

              {selectedNotice.publications?.[0] ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed font-sans max-h-56 overflow-y-auto whitespace-pre-wrap">
                    {selectedNotice.publications[0].content}
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center justify-between">
                    <span>Published on {new Date(selectedNotice.publications[0].publishedAt).toLocaleDateString()}</span>
                    <span className="font-mono text-[10px]">Hash: {selectedNotice.publications[0].contentHash}</span>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-500">No publication content uploaded yet.</div>
              )}
            </div>
          ) : null}

          {/* Consent Event Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="font-bold text-slate-900 text-sm">
                Immutable Consent Event Ledger ({consentEvents.length})
              </div>
              <Shield className="w-4 h-4 text-emerald-600" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold text-[10px] uppercase">
                  <tr>
                    <th className="py-2 px-3">Subject Reference</th>
                    <th className="py-2 px-3">Purpose</th>
                    <th className="py-2 px-3">Event Type</th>
                    <th className="py-2 px-3">Channel</th>
                    <th className="py-2 px-3">Occurred At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {consentEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-800">
                        {ev.subjectReference}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {ev.purpose?.name || 'General'}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ev.eventType === 'GRANTED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {ev.eventType}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{ev.channel}</td>
                      <td className="py-2.5 px-3 text-slate-400 text-[11px]">
                        {new Date(ev.occurredAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modal to create notice */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Publish Privacy Notice</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreateNotice} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Notice Title *</label>
                <input
                  type="text"
                  required
                  value={noticeName}
                  onChange={(e) => setNoticeName(e.target.value)}
                  placeholder="e.g. Master Privacy Notice 2026"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Language *</label>
                <select
                  value={noticeLang}
                  onChange={(e) => setNoticeLang(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="en">English (en)</option>
                  <option value="hi">Hindi (hi)</option>
                  <option value="ta">Tamil (ta)</option>
                  <option value="te">Telugu (te)</option>
                  <option value="bn">Bengali (bn)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Notice Content *</label>
                <textarea
                  rows={4}
                  required
                  value={noticeContent}
                  onChange={(e) => setNoticeContent(e.target.value)}
                  placeholder="Notice legal body formulated under DPDP requirements..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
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
