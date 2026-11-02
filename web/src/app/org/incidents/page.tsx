'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Shield,
  Clock,
  Plus,
  RefreshCw,
  FileCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
} from 'lucide-react';

export default function IncidentsManagementPage() {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<any | null>(null);

  // New incident modal
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('HIGH');

  // Timeline event
  const [eventType, setEventType] = useState('CONTAINMENT');
  const [eventDesc, setEventDesc] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/incidents');
      const data = await res.json();
      setIncidents(data.incidents || []);
      if (data.incidents?.length > 0 && !selectedIncident) {
        setSelectedIncident(data.incidents[0]);
      } else if (selectedIncident) {
        const found = data.incidents.find((i: any) => i.id === selectedIncident.id);
        if (found) setSelectedIncident(found);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description, severity }),
    });

    if (res.ok) {
      setShowModal(false);
      setTitle('');
      setDescription('');
      await fetchData();
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !eventDesc.trim()) return;

    const res = await fetch(`/api/v1/incidents/${selectedIncident.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType,
        eventDescription: eventDesc.trim(),
      }),
    });

    if (res.ok) {
      setEventDesc('');
      await fetchData();
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selectedIncident) return;
    const res = await fetch(`/api/v1/incidents/${selectedIncident.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: newStatus,
        postIncidentNotes: newStatus === 'CLOSED' ? 'Post-incident review concluded. Containment verified.' : undefined,
      }),
    });

    if (res.ok) {
      await fetchData();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-rose-600 uppercase tracking-wider">
            DPDP Section 8 Breach Response
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Personal Data Breach & Incident Management
          </h1>
          <p className="text-xs text-slate-500">
            Intake triage, evidence preservation, regulatory notification assessment, and containment.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Incident</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Incident list (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <span className="font-bold text-slate-900 text-xs">Registered Cases ({incidents.length})</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>

          <div className="divide-y divide-slate-100">
            {incidents.map((inc) => {
              const isSelected = selectedIncident?.id === inc.id;
              return (
                <button
                  key={inc.id}
                  onClick={() => setSelectedIncident(inc)}
                  className={`w-full text-left p-4 transition flex flex-col space-y-2 ${
                    isSelected ? 'bg-rose-50/70 border-l-4 border-rose-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-rose-700">
                      {inc.referenceNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        inc.severity === 'CRITICAL' || inc.severity === 'HIGH'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {inc.severity}
                    </span>
                  </div>

                  <div className="font-semibold text-xs text-slate-900">{inc.title}</div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Status: <strong className="text-slate-800">{inc.status}</strong></span>
                    <span>{new Date(inc.discoveredAt).toLocaleDateString()}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Incident Details & Timeline (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {selectedIncident ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-mono text-slate-400 font-semibold">
                    INCIDENT CASE
                  </span>
                  <h2 className="text-xl font-bold font-mono text-slate-900">
                    {selectedIncident.referenceNumber}
                  </h2>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Assigned Owner: <strong>{selectedIncident.ownerId}</strong>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-slate-500">Status:</span>
                  <select
                    value={selectedIncident.status}
                    onChange={(e) => handleUpdateStatus(e.target.value)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="REPORTED">REPORTED</option>
                    <option value="TRIAGING">TRIAGING</option>
                    <option value="CONTAINED">CONTAINED</option>
                    <option value="REMEDIATED">REMEDIATED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <div className="font-bold text-slate-900 mb-1">{selectedIncident.title}</div>
                <p>{selectedIncident.description}</p>
              </div>

              {/* Response Timeline */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Incident Response Timeline
                </h4>
                <div className="border-l-2 border-rose-200 pl-4 space-y-4">
                  {selectedIncident.events?.map((evt: any) => (
                    <div key={evt.id} className="relative">
                      <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-rose-600 ring-4 ring-white" />
                      <div className="text-xs font-semibold text-slate-900">
                        [{evt.eventType}] — {evt.description}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        By {evt.actorId} at {new Date(evt.occurredAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add event form */}
                <form onSubmit={handleAddEvent} className="flex gap-2 pt-2">
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    <option value="TRIAGE">TRIAGE</option>
                    <option value="CONTAINMENT">CONTAINMENT</option>
                    <option value="NOTIFICATION_ASSESSED">NOTIFICATION_ASSESSED</option>
                    <option value="REMEDIATION">REMEDIATION</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={eventDesc}
                    onChange={(e) => setEventDesc(e.target.value)}
                    placeholder="Log containment action..."
                    className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-rose-600 text-white font-semibold text-xs hover:bg-rose-500"
                  >
                    Log Event
                  </button>
                </form>
              </div>

              {/* Evidence Vault */}
              {selectedIncident.evidence && selectedIncident.evidence.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Preserved Evidence Records
                  </h4>
                  {selectedIncident.evidence.map((ev: any) => (
                    <div
                      key={ev.id}
                      className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs font-mono space-y-1"
                    >
                      <div className="flex items-center justify-between text-slate-900 font-semibold">
                        <span>{ev.storageReference}</span>
                        <span className="text-[10px] font-sans px-2 py-0.5 rounded bg-slate-200">
                          {ev.classification}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        SHA256 Hash: {ev.contentHash}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Modal to register incident */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Register Security Incident</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreateIncident} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Incident Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Unusual data export detected on legacy database"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Severity Classification *</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Discovery Notes / Scope *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Details of affected systems, personal data categories, discovery timestamp..."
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
                  className="px-4 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                >
                  Register Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
