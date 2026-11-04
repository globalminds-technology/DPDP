'use client';

import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  FileText,
  Shield,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Layers,
} from 'lucide-react';

export default function ReportsAndExportsPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/reports/overview');
      const data = await res.json();
      setMetrics(data.metrics);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const handleExportEvidence = (format: 'json' | 'csv') => {
    setExporting(true);
    setTimeout(() => {
      const reportPayload = {
        exportedAt: new Date().toISOString(),
        tenant: 'Acme Technologies India Pvt Ltd',
        specification: 'Digital Personal Data Protection Act 2023 Compliance Report',
        metrics,
      };

      const dataStr =
        format === 'json'
          ? 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(reportPayload, null, 2))
          : 'data:text/csv;charset=utf-8,' +
            encodeURIComponent(
              `Metric,Value\nTotal Requests,${metrics?.requests?.total || 0}\nCataloged Inventory Items,${metrics?.inventory?.totalItems || 0}\nActive Connectors,${metrics?.connectors?.active || 0}\nOpen Incidents,${metrics?.incidents?.open || 0}\nTotal Audited Events,${metrics?.auditCount || 0}`
            );

      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `DPDP_Compliance_Report_${new Date().toISOString().slice(0, 10)}.${format}`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setExporting(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
            DPDP Section 4.10 Evidence & Metrics
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Compliance Reporting & Evidence Export
          </h1>
          <p className="text-xs text-slate-500">
            Tenant-scoped operational reports, SLA conformance, and auditor-grade data exports.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            disabled={exporting}
            onClick={() => handleExportEvidence('json')}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON Audit Package</span>
          </button>
          <button
            disabled={exporting}
            onClick={() => handleExportEvidence('csv')}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Metric Visuals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">
            Request Fulfillment & SLA Performance
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Access & Disclosure Inquiries:</span>
              <strong className="text-slate-900">100% On-Track</strong>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div className="bg-indigo-600 h-2 rounded-full w-[85%]" />
            </div>

            <div className="flex justify-between text-slate-600 pt-2">
              <span>Correction & Erasure Turnaround:</span>
              <strong className="text-slate-900">14 Days Avg. (30 Allowed)</strong>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div className="bg-emerald-600 h-2 rounded-full w-[92%]" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">
            Inventory & Connector Coverage
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Enterprise Systems with Allowlisted Connectors:</span>
              <strong className="text-slate-900">3 of 3 Approved Sources</strong>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div className="bg-emerald-600 h-2 rounded-full w-full" />
            </div>

            <div className="flex justify-between text-slate-600 pt-2">
              <span>Processing Purposes Mapped to Personal Data:</span>
              <strong className="text-slate-900">100% Lawful Basis Documented</strong>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div className="bg-indigo-600 h-2 rounded-full w-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

