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
} from 'lucide-react';

export default function InventoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [purposes, setPurposes] = useState<any[]>([]);
  const [dataSources, setDataSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('IDENTIFIERS');
  const [newItemSourceId, setNewItemSourceId] = useState('');
  const [newItemPurposeId, setNewItemPurposeId] = useState('');
  const [newItemLocation, setNewItemLocation] = useState('');
  const [newItemRetention, setNewItemRetention] = useState('5 years');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, purpRes, dsRes] = await Promise.all([
        fetch('/api/v1/inventory'),
        fetch('/api/v1/processing-purposes'),
        fetch('/api/v1/data-sources'),
      ]);

      const [invData, purpData, dsData] = await Promise.all([
        invRes.json(),
        purpRes.json(),
        dsRes.json(),
      ]);

      setItems(invData.items || []);
      setPurposes(purpData.purposes || []);
      setDataSources(dsData.dataSources || []);

      if (dsData.dataSources?.length > 0 && !newItemSourceId) {
        setNewItemSourceId(dsData.dataSources[0].id);
      }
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
            className="bg-slate-900 hover:bg-slate-800 text-white font-medium px-4 py-2 rounded-xl text-xs shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Catalog New Item</span>
          </button>
        </div>
      </div>

      {/* 2. Filter Bar */}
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

      {/* 3. Inventory Table */}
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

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
