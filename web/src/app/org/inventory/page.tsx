'use client';

import React, { useState, useEffect } from 'react';
import {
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

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newItemName,
        dataCategory: newItemCategory,
        dataSourceId: newItemSourceId,
        purposeId: newItemPurposeId || undefined,
        storageLocation: newItemLocation,
        retentionPeriod: newItemRetention,
      }),
    });

    if (res.ok) {
      setShowModal(false);
      setNewItemName('');
      setNewItemLocation('');
      fetchData();
    } else {
      const err = await res.json();
      alert(err.error || 'Failed to create inventory item');
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesCat = !categoryFilter || item.dataCategory === categoryFilter;
    const matchesSearch =
      !searchQuery ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.storageLocation.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
            DPDP Section 4.3 Metadata
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Personal Data Inventory & Processing Purposes
          </h1>
          <p className="text-xs text-slate-500">
            Catalog of personal data categories, storage tables, lawful grounds, and retention schedules.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Data Item</span>
          </button>
        </div>
      </div>

      {/* Purpose Registry Cards */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="font-bold text-slate-900 text-sm">
            Lawful Processing Purposes (DPDP Section 4-7)
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {purposes.length} Specified Purposes
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {purposes.map((p) => (
            <div key={p.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">{p.name}</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                  {p.lawfulBasis}
                </span>
              </div>
              <p className="text-xs text-slate-600 line-clamp-2">{p.description}</p>
              <div className="text-[11px] text-slate-400 pt-1">
                Owner: <span className="font-medium text-slate-600">{p.owner}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Inventory Items Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="font-bold text-slate-900 text-sm">
            Cataloged Personal Data Items ({filteredItems.length})
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item or table..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
            >
              <option value="">All Categories</option>
              <option value="IDENTIFIERS">Identifiers</option>
              <option value="FINANCIAL">Financial</option>
              <option value="CONTACT">Contact</option>
              <option value="HEALTH">Health</option>
              <option value="EMPLOYMENT">Employment</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-y border-slate-200 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Item Name</th>
                <th className="py-2.5 px-3">Data Category</th>
                <th className="py-2.5 px-3">Source System</th>
                <th className="py-2.5 px-3">Storage Location</th>
                <th className="py-2.5 px-3">Retention Schedule</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-3 font-semibold text-slate-900">
                    {item.name}
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                      {item.dataCategory}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-600">
                    {item.dataSource?.name}
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                    {item.storageLocation}
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    {item.retentionPeriod}
                  </td>
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center space-x-1 text-emerald-600 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{item.status}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register Item Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Register Personal Data Item</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Item Title *</label>
                <input
                  type="text"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="e.g. Employee Bank Account Details"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Category *</label>
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="IDENTIFIERS">Identifiers</option>
                    <option value="FINANCIAL">Financial</option>
                    <option value="CONTACT">Contact</option>
                    <option value="EMPLOYMENT">Employment</option>
                    <option value="HEALTH">Health</option>
                    <option value="BIOMETRIC">Biometric</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Source System *</label>
                  <select
                    value={newItemSourceId}
                    onChange={(e) => setNewItemSourceId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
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
                <label className="block font-medium text-slate-700 mb-1">Storage Location / Table *</label>
                <input
                  type="text"
                  required
                  value={newItemLocation}
                  onChange={(e) => setNewItemLocation(e.target.value)}
                  placeholder="e.g. postgres.users.bank_details"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Retention Duration</label>
                  <input
                    type="text"
                    value={newItemRetention}
                    onChange={(e) => setNewItemRetention(e.target.value)}
                    placeholder="e.g. 7 years"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Associated Purpose</label>
                  <select
                    value={newItemPurposeId}
                    onChange={(e) => setNewItemPurposeId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">None / Unmapped</option>
                    {purposes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-500"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
