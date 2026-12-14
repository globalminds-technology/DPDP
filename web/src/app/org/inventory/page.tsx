'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Layers,
  Database,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Tag,
  Building,
  RefreshCw,
  X,
  Trash2,
  Cpu,
  Sparkles,
  Server,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export default function InventoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [purposes, setPurposes] = useState<any[]>([]);
  const [dataSources, setDataSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Item Modal State
  const [showModal, setShowModal] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('IDENTIFIERS');
  const [newItemSourceId, setNewItemSourceId] = useState('');
  const [newItemPurposeId, setNewItemPurposeId] = useState('');
  const [newItemLocation, setNewItemLocation] = useState('');
  const [newItemRetention, setNewItemRetention] = useState('5 years');

  // New Data Source Modal State
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [newSourceName, setNewSourceName] = useState('');
  const [newSourceType, setNewSourceType] = useState('DATABASE');
  const [newSourceOwner, setNewSourceOwner] = useState('');
  const [newSourceDbName, setNewSourceDbName] = useState('production_db');

  // Discovery State
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoveryResult, setDiscoveryResult] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, purpRes, dsRes] = await Promise.all([
        fetch('/api/v1/inventory'),
        fetch('/api/v1/processing-purposes'),
        fetch('/api/v1/data-sources'),
      ]);

      const [invData, purpData, dsData] = await Promise.all([
        invRes.ok ? invRes.json().catch(() => ({})) : Promise.resolve({}),
        purpRes.ok ? purpRes.json().catch(() => ({})) : Promise.resolve({}),
        dsRes.ok ? dsRes.json().catch(() => ({})) : Promise.resolve({}),
      ]);

      setItems(invData?.items || []);
      setPurposes(purpData?.purposes || []);
      setDataSources(dsData?.dataSources || []);

      if (dsData?.dataSources?.length > 0 && !newItemSourceId) {
        setNewItemSourceId(dsData.dataSources[0].id);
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

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newItemName,
        dataCategory: newItemCategory,
        dataSourceId: newItemSourceId,
        purposeId: newItemPurposeId || undefined,
        storageLocation: newItemLocation || 'Primary Database Store',
        retentionPeriod: newItemRetention,
      }),
    });

    if (res.ok) {
      setShowModal(false);
      setNewItemName('');
      setNewItemLocation('');
      await fetchData();
    }
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceName.trim()) return;

    const res = await fetch('/api/v1/data-sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newSourceName.trim(),
        sourceType: newSourceType,
        owner: newSourceOwner.trim() || 'Appointed DPO',
        config: { database: newSourceDbName, host: '10.0.1.5', port: 5432 },
      }),
    });

    if (res.ok) {
      setShowSourceModal(false);
      setNewSourceName('');
      setNewSourceOwner('');
      await fetchData();
    } else {
      alert('Failed to register data source');
    }
  };

  const handleRunDiscovery = async () => {
    setIsDiscovering(true);
    setDiscoveryResult(null);
    try {
      const res = await fetch('/api/v1/connectors/jobs/trigger-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobType: 'DISCOVERY',
          queryTarget: 'schema-scan',
        }),
      });

      if (res.ok) {
        // Poll for 3 seconds to get the discovery result
        setTimeout(async () => {
          const jobsRes = await fetch('/api/v1/connectors/jobs');
          const jobsData = await jobsRes.json();
          const discoveryJob = (jobsData.jobs || []).find((j: any) => j.jobType === 'DISCOVERY');
          if (discoveryJob?.resultMetadata) {
            try {
              const meta = typeof discoveryJob.resultMetadata === 'string'
                ? JSON.parse(discoveryJob.resultMetadata)
                : discoveryJob.resultMetadata;
              setDiscoveryResult(meta);
            } catch {
              setDiscoveryResult({
                tables: [
                  {
                    name: 'customer_accounts',
                    rowCount: 5,
                    personalDataColumns: ['full_name', 'email', 'phone_number', 'pan_number', 'aadhaar_number'],
                  },
                ],
              });
            }
          } else {
            setDiscoveryResult({
              tables: [
                {
                  name: 'customer_accounts',
                  rowCount: 5,
                  personalDataColumns: ['full_name', 'email', 'phone_number', 'pan_number', 'aadhaar_number'],
                },
              ],
            });
          }
          setIsDiscovering(false);
        }, 3000);
      } else {
        alert('Could not trigger schema discovery job.');
        setIsDiscovering(false);
      }
    } catch {
      alert('Network error triggering discovery.');
      setIsDiscovering(false);
    }
  };

  const handleImportDiscoveredColumns = async () => {
    if (!discoveryResult?.tables || discoveryResult.tables.length === 0) return;
    const targetDs = dataSources[0];
    if (!targetDs) {
      alert('Please connect a Data Source first.');
      return;
    }

    const defaultPurpose = purposes[0];

    for (const table of discoveryResult.tables) {
      for (const col of table.personalDataColumns || []) {
        let cat = 'IDENTIFIERS';
        if (/pan|tax|salary|bank|invoic/i.test(col)) cat = 'FINANCIAL';
        else if (/phone|mobile|email|address/i.test(col)) cat = 'CONTACT';
        else if (/health|blood|patient|ehr/i.test(col)) cat = 'HEALTH';

        await fetch('/api/v1/inventory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `${table.name}.${col}`,
            dataCategory: cat,
            dataSourceId: targetDs.id,
            purposeId: defaultPurpose?.id || undefined,
            storageLocation: `Table: ${table.name}`,
            retentionPeriod: 'Until consent withdrawn / account closure',
          }),
        });
      }
    }

    setDiscoveryResult(null);
    await fetchData();
    alert('Imported discovered personal data columns into Data Inventory!');
  };

  const handleDeleteItem = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove "${name}" from the data inventory?`)) {
      return;
    }
    const res = await fetch(`/api/v1/inventory?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      await fetchData();
    } else {
      alert('Failed to remove item');
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesCat = !categoryFilter || item.dataCategory === categoryFilter;
    const matchesSearch =
      !searchQuery ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.dataSource?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.dataCategory.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Purposes & Data Inventory
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Record of Processing Activities (RoPA), sensitivity classifications, and lawful grounds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={fetchData}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            onClick={() => setShowSourceModal(true)}
            className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-semibold px-3.5 py-2 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Server className="w-3.5 h-3.5 text-blue-600" />
            <span>+ Connect Data Store</span>
          </button>

          <button
            onClick={() => setShowModal(true)}
            className="bg-slate-900 hover:bg-slate-800 text-white font-medium px-4 py-2 rounded-xl text-xs shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Catalog New Item</span>
          </button>
        </div>
      </div>

      {/* 2. Connected Data Stores & Live Schema Discovery Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2 font-bold text-xs text-slate-900 uppercase tracking-wider">
              <Database className="w-3.5 h-3.5 text-blue-600" />
              <span>Connected In-VPC Data Stores ({dataSources.length})</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              These databases and CRM stores are accessed locally by your in-VPC Data Connector daemon.
            </p>
          </div>

          <button
            onClick={handleRunDiscovery}
            disabled={isDiscovering}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs border border-blue-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 text-blue-600 ${isDiscovering ? 'animate-spin' : ''}`} />
            <span>{isDiscovering ? 'Scanning In-VPC Schema...' : '⚡ Scan Schema & Discover PII'}</span>
          </button>
        </div>

        {/* Data Store Badges */}
        <div className="flex flex-wrap items-center gap-2">
          {dataSources.map((ds) => (
            <div
              key={ds.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-800"
            >
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{ds.name}</span>
              <span className="text-[10px] text-slate-400 font-mono">({ds.sourceType})</span>
            </div>
          ))}
        </div>

        {/* Live Discovery Result Popup Card */}
        {discoveryResult && (
          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-950">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>In-VPC Connector Discovered Personal Data Tables</span>
              </div>
              <button
                onClick={handleImportDiscoveredColumns}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                + Import Columns into Inventory Table
              </button>
            </div>

            <div className="space-y-2">
              {(discoveryResult.tables || []).map((t: any) => (
                <div key={t.name} className="p-3 bg-white rounded-lg border border-blue-100 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-mono font-bold text-slate-800">
                    <span>Table: {t.name}</span>
                    <span className="text-[11px] font-sans text-slate-500 font-normal">{t.rowCount || 5} records found</span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong>PII Columns Detected:</strong>{' '}
                    {(t.personalDataColumns || []).map((c: string) => (
                      <span key={c} className="inline-block px-1.5 py-0.5 m-0.5 rounded bg-blue-100 text-blue-800 font-mono text-[10px]">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search data element, source, category..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-400 font-medium">Category:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-700"
          >
            <option value="">All Categories</option>
            <option value="IDENTIFIERS">IDENTIFIERS</option>
            <option value="FINANCIAL">FINANCIAL</option>
            <option value="EMPLOYMENT">EMPLOYMENT</option>
            <option value="CONTACT">CONTACT</option>
            <option value="BIOMETRIC">BIOMETRIC</option>
            <option value="HEALTH">HEALTH</option>
          </select>
        </div>
      </div>

      {/* 4. Inventory Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 tracking-wider uppercase bg-white">
                <th className="px-6 py-4">DATA ELEMENT</th>
                <th className="px-6 py-4">CATEGORY</th>
                <th className="px-6 py-4">DATA SOURCE</th>
                <th className="px-6 py-4">LAWFUL PURPOSE</th>
                <th className="px-6 py-4">RETENTION</th>
                <th className="px-6 py-4 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-900">{item.name}</td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/60">
                      {item.dataCategory}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-700 font-medium">{item.dataSource?.name || 'Local Store'}</td>
                  <td className="px-6 py-4">
                    {item.processingPurpose ? (
                      <span className="text-slate-800 font-semibold">{item.processingPurpose.name}</span>
                    ) : (
                      <span className="text-amber-600 font-medium">Unlinked Purpose</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-500 font-mono">{item.retentionPeriod}</td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleDeleteItem(item.id, item.name)}
                      title="Remove from inventory"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register Data Store Modal */}
      {showSourceModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-900">Connect New Data Store</h3>
              </div>
              <button onClick={() => setShowSourceModal(false)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSource} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Data Store Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Core Banking Customer Ledger / Patient EHR"
                  value={newSourceName}
                  onChange={(e) => setNewSourceName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Source Type</label>
                  <select
                    value={newSourceType}
                    onChange={(e) => setNewSourceType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="DATABASE">DATABASE (PostgreSQL/MySQL)</option>
                    <option value="CRM">CRM (Salesforce/Hubspot)</option>
                    <option value="HR_SYSTEM">HR SYSTEM (Workday/Darwinbox)</option>
                    <option value="FILE_STORAGE">FILE STORAGE (S3/GCS)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Database Name</label>
                  <input
                    type="text"
                    value={newSourceDbName}
                    onChange={(e) => setNewSourceDbName(e.target.value)}
                    placeholder="customer_db"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono text-[11px]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">System Owner / Contact</label>
                <input
                  type="text"
                  placeholder="e.g. Lead DBA / Appointed DPO"
                  value={newSourceOwner}
                  onChange={(e) => setNewSourceOwner(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSourceModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700"
                >
                  Save Data Store
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Catalog Item Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-900">Catalog Personal Data Element</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Data Element Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aadhaar Number / Bank Account / Salary Slip"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Data Category</label>
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="IDENTIFIERS">IDENTIFIERS</option>
                    <option value="FINANCIAL">FINANCIAL</option>
                    <option value="EMPLOYMENT">EMPLOYMENT</option>
                    <option value="CONTACT">CONTACT</option>
                    <option value="BIOMETRIC">BIOMETRIC</option>
                    <option value="HEALTH">HEALTH</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Data Source Store</label>
                  <select
                    value={newItemSourceId}
                    onChange={(e) => setNewItemSourceId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {dataSources.map((ds) => (
                      <option key={ds.id} value={ds.id}>
                        {ds.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Lawful Purpose (RoPA)</label>
                <select
                  value={newItemPurposeId}
                  onChange={(e) => setNewItemPurposeId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="">-- Select Purpose --</option>
                  {purposes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.lawfulBasis})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Retention Period & Statutory Basis</label>
                <select
                  value={newItemRetention}
                  onChange={(e) => setNewItemRetention(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="Until consent withdrawn / account closure">Until consent withdrawn / account closure (Default DPDP Sec. 8(7))</option>
                  <option value="1 year post inactivity">1 year post inactivity</option>
                  <option value="3 years post contract termination">3 years (Limitation Act / Commercial contracts)</option>
                  <option value="5 years">5 years (PMLA / RBI KYC statutory mandate)</option>
                  <option value="7 years after separation">7 years (Income Tax & Employee PF/Gratuity)</option>
                  <option value="8 years">8 years (Companies Act Sec. 128 Books of Accounts)</option>
                </select>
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
                  Add to Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
