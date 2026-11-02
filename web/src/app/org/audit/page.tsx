'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Terminal,
  Lock,
} from 'lucide-react';

export default function AuditTrailPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchAction, setSearchAction] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      let url = '/api/v1/audit-events';
      const params = new URLSearchParams();
      if (searchAction) params.set('action', searchAction);
      if (outcomeFilter) params.set('outcome', outcomeFilter);
      if (params.toString()) url += `?${params.toString()}`;

      const res = await fetch(url);
      const data = await res.json();
      setEvents(data.events || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [outcomeFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEvents();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
            DPDP Section 4.9 & 10.4 Non-Repudiation
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Tamper-Evident Audit Event Trail
          </h1>
          <p className="text-xs text-slate-500">
            Cryptographically attributed, append-only security and operational audit records.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchEvents}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Ledger</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchAction}
              onChange={(e) => setSearchAction(e.target.value)}
              placeholder="Search by action (e.g. AUTH, REQUEST, CONNECTOR)..."
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-500"
          >
            Filter
          </button>
        </form>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
          >
            <option value="">All Outcomes</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="FAILURE">FAILURE</option>
            <option value="DENIED">DENIED</option>
          </select>
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Target</th>
                <th className="py-2.5 px-3">Outcome</th>
                <th className="py-2.5 px-3">Correlation ID</th>
                <th className="py-2.5 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap text-[11px]">
                    {new Date(ev.occurredAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">
                    <div className="truncate max-w-[160px]">{ev.actorEmail || ev.actorId}</div>
                    <span className="text-[10px] text-slate-400 font-mono">[{ev.actorType}]</span>
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                    {ev.action}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 font-mono text-[11px]">
                    {ev.targetType}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ev.outcome === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ev.outcome === 'DENIED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ev.outcome === 'SUCCESS' ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <XCircle className="w-3 h-3 text-rose-600" />
                      )}
                      <span>{ev.outcome}</span>
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[10px] text-slate-400">
                    {ev.correlationId}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => setSelectedEvent(ev)}
                      className="px-2 py-1 rounded bg-slate-100 text-slate-700 font-medium hover:bg-indigo-50 hover:text-indigo-600 text-[11px]"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Metadata Inspector Drawer / Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-mono text-slate-400">EVENT AUDIT RECORD</span>
                <h3 className="font-bold text-slate-900 text-sm font-mono">{selectedEvent.action}</h3>
              </div>
              <button onClick={() => setSelectedEvent(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-lg font-mono text-[11px]">
                <div>Actor: <strong className="font-sans">{selectedEvent.actorEmail}</strong></div>
                <div>Outcome: <strong className="font-sans">{selectedEvent.outcome}</strong></div>
                <div>Target ID: <strong>{selectedEvent.targetId}</strong></div>
                <div>Correlation: <strong>{selectedEvent.correlationId}</strong></div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Immutable Event Payload Metadata
                </label>
                <pre className="p-3 bg-slate-900 text-emerald-300 rounded-lg text-[11px] font-mono overflow-x-auto max-h-48">
                  {JSON.stringify(JSON.parse(selectedEvent.metadata || '{}'), null, 2)}
                </pre>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
