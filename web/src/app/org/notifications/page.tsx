'use client';

import React, { useState, useEffect } from 'react';
import {
  Bell,
  Mail,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Send,
  RefreshCw,
  Server,
  ShieldCheck,
  Search,
  ExternalLink,
} from 'lucide-react';

interface NotificationEntry {
  id: string;
  type: 'EMAIL' | 'SMS';
  recipient: string;
  subject: string;
  status: 'DELIVERED' | 'SIMULATED' | 'FAILED';
  channel: string;
  previewText: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export default function NotificationsPage() {
  const [data, setData] = useState<{
    status: string;
    smtpConfigured: boolean;
    smtpHost: string;
    fromAddress: string;
    recentDispatches: NotificationEntry[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ALL' | 'EMAIL' | 'SMS'>('ALL');
  const [search, setSearch] = useState('');

  // Test form state
  const [testType, setTestType] = useState<'EMAIL' | 'SMS'>('EMAIL');
  const [testRecipient, setTestRecipient] = useState('');
  const [testMessage, setTestMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/notifications');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testRecipient) return;
    setSending(true);
    setSendSuccess(null);
    try {
      const res = await fetch('/api/v1/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: testType,
          recipient: testRecipient,
          testMessage,
        }),
      });
      if (res.ok) {
        setSendSuccess(`Test ${testType} successfully dispatched!`);
        setTestRecipient('');
        setTestMessage('');
        fetchNotifications();
      }
    } catch {
      //
    } finally {
      setSending(false);
    }
  };

  const filtered = (data?.recentDispatches || []).filter((d) => {
    if (activeTab !== 'ALL' && d.type !== activeTab) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        d.recipient.toLowerCase().includes(q) ||
        d.subject.toLowerCase().includes(q) ||
        d.previewText.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Automated Statutory Notifications</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              DPDP Sec. 12 & 8(6)
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time audit log of citizen acknowledgments, statutory deadline reminders, and urgent DPO alerts.
          </p>
        </div>
        <button
          onClick={fetchNotifications}
          className="inline-flex items-center gap-2 px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Outbox
        </button>
      </div>

      {/* Gateway Telemetry Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email Transport</span>
            <span
              className={`p-1.5 rounded-lg ${
                data?.smtpConfigured ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
              }`}
            >
              <Mail className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold text-slate-900">
              {data?.smtpConfigured ? 'Production SMTP (Active)' : 'Simulated Outbox (Dev)'}
            </div>
            <div className="text-xs text-slate-500 mt-1 truncate">
              {data?.smtpHost} &bull; Sender: {data?.fromAddress}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">SMS Gateway</span>
            <span className="p-1.5 bg-purple-100 text-purple-700 rounded-lg">
              <MessageSquare className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold text-slate-900">TRAI DLT Registered</div>
            <div className="text-xs text-slate-500 mt-1">
              Statutory verification & acknowledgment templates approved
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Compliance SLA</span>
            <span className="p-1.5 bg-amber-100 text-amber-700 rounded-lg">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold text-slate-900">30-Day Auto Countdown</div>
            <div className="text-xs text-slate-500 mt-1">
              Automatic statutory receipt sent with citizen tracking URL
            </div>
          </div>
        </div>
      </div>

      {/* Test Dispatch Drawer & Live Dispatcher */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-lg">
        <div className="max-w-2xl">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Send className="w-4 h-4 text-blue-400" />
            Statutory Dispatch Sandbox
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Test immediate transactional delivery of Section 12 citizen acknowledgment notifications or DPO alerts.
          </p>

          <form onSubmit={handleSendTest} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 uppercase mb-1">Channel</label>
              <select
                value={testType}
                onChange={(e) => setTestType(e.target.value as any)}
                className="w-full bg-slate-700/80 border border-slate-600 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="EMAIL">Transactional Email</option>
                <option value="SMS">Statutory SMS</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-300 uppercase mb-1">
                Recipient {testType === 'EMAIL' ? 'Email Address' : 'Mobile Number (+91)'}
              </label>
              <div className="flex gap-2">
                <input
                  type={testType === 'EMAIL' ? 'email' : 'tel'}
                  required
                  placeholder={testType === 'EMAIL' ? 'citizen@example.com' : '+91 98765 43210'}
                  value={testRecipient}
                  onChange={(e) => setTestRecipient(e.target.value)}
                  className="flex-1 bg-slate-700/80 border border-slate-600 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow transition inline-flex items-center gap-1.5"
                >
                  {sending ? 'Sending...' : 'Send Test'}
                </button>
              </div>
            </div>
          </form>

          {sendSuccess && (
            <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              {sendSuccess}
            </div>
          )}
        </div>
      </div>

      {/* Outbox Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                activeTab === 'ALL' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Notifications ({data?.recentDispatches.length || 0})
            </button>
            <button
              onClick={() => setActiveTab('EMAIL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                activeTab === 'EMAIL' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Emails ({data?.recentDispatches.filter((d) => d.type === 'EMAIL').length || 0})
            </button>
            <button
              onClick={() => setActiveTab('SMS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                activeTab === 'SMS' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              SMS ({data?.recentDispatches.filter((d) => d.type === 'SMS').length || 0})
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by recipient or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Channel / Type</th>
                <th className="py-3 px-4">Recipient</th>
                <th className="py-3 px-4">Subject / Notification Text</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Dispatch Gateway</th>
                <th className="py-3 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No statutory notifications recorded yet. Submit a request in the citizen portal or send a test above!
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                          item.type === 'EMAIL'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-purple-50 text-purple-700 border border-purple-200'
                        }`}
                      >
                        {item.type === 'EMAIL' ? <Mail className="w-3.5 h-3.5" /> : <MessageSquare className="w-3.5 h-3.5" />}
                        {item.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">{item.recipient}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{item.subject}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{item.previewText}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'DELIVERED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'SIMULATED'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-500 font-mono">{item.channel}</td>
                    <td className="py-3 px-4 text-right text-slate-500 text-[11px]">
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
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
