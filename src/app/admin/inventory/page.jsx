'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { adminFetch } from '../_lib/adminApi';

const stockStatusConfig = {
  in_stock: { label: 'In stock', style: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  low_stock: { label: 'Low stock', style: 'bg-amber-50 text-amber-700 border-amber-200' },
  out_of_stock: { label: 'Out of stock', style: 'bg-red-50 text-red-700 border-red-200' },
};

export default function InventoryPage() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ totalAvailable: 0, outOfStockCount: 0, lowStockCount: 0, totalSkus: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState('');

  // Stock removal modal state
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustQty, setAdjustQty] = useState(1);
  const [thresholdVal, setThresholdVal] = useState(10);
  const [saving, setSaving] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  const loadInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      params.set('limit', '100');
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (lowStockOnly) params.set('lowStockOnly', 'true');
      if (selectedVendor) params.set('vendorId', selectedVendor);

      const res = await adminFetch(`/admin/inventory?${params.toString()}`);
      setItems(res.data || []);
      setVendors(res.vendors || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      setError(err.message || 'Failed to load stock inventory');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, lowStockOnly, selectedVendor]);

  useEffect(() => {
    const t = setTimeout(loadInventory, 200);
    return () => clearTimeout(t);
  }, [loadInventory]);

  const openRemoveModal = (stockItem) => {
    setAdjustTarget(stockItem);
    setAdjustQty(Math.min(1, stockItem.availableQuantity ?? stockItem.quantity ?? 0));
    setThresholdVal(stockItem.lowStockThreshold ?? 10);
  };

  const handleClearStock = async (stockItem) => {
    const productId = stockItem.productId?._id;
    if (!productId) return;
    if (!window.confirm(`Remove all available stock for "${stockItem.productId?.name}"?`)) return;

    const prevItems = items;
    const prevSummary = summary;
    const reserved = stockItem.reservedQuantity || 0;
    const updatedItems = items.map((it) =>
      it._id === stockItem._id
        ? {
            ...it,
            quantity: reserved,
            availableQuantity: 0,
            status: 'out_of_stock',
            isLowStock: true,
          }
        : it
    );
    setItems(updatedItems);
    setSummary({
      totalAvailable: updatedItems.reduce((s, it) => s + (it.availableQuantity ?? it.quantity ?? 0), 0),
      totalSkus: updatedItems.length,
      lowStockCount: updatedItems.filter((it) => it.isLowStock).length,
      outOfStockCount: updatedItems.filter((it) => (it.availableQuantity ?? 0) <= 0).length,
    });

    try {
      setSaving(true);
      await adminFetch(`/admin/inventory/${productId}`, { method: 'DELETE' });
      setActionMsg(`Available stock removed for ${stockItem.productId?.sku}`);
    } catch (err) {
      setItems(prevItems);
      setSummary(prevSummary);
      alert(err.message || 'Failed to remove stock');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAdjustment = async (e) => {
    e.preventDefault();
    if (!adjustTarget?.productId?._id) return;

    const prevItems = items;
    const prevSummary = summary;
    const targetId = adjustTarget._id;
    const productId = adjustTarget.productId._id;
    const targetSku = adjustTarget.productId.sku;

    const removed = Math.max(0, parseInt(adjustQty, 10) || 0);
    const minAllowed = adjustTarget.reservedQuantity || 0;
    const nextQty = Math.max(minAllowed, (adjustTarget.quantity || 0) - removed);
    const body = {
      removeStock: removed,
      lowStockThreshold: Number(thresholdVal),
    };
    const nextThresh = Math.max(0, Number(thresholdVal) || 0);
    const nextAvailable = Math.max(0, nextQty - (adjustTarget.reservedQuantity || 0));
    const nextStatus =
      nextAvailable <= 0 ? 'out_of_stock' : nextAvailable < nextThresh ? 'low_stock' : 'in_stock';
    const nextIsLowStock = nextAvailable <= 0 || nextAvailable < nextThresh;

    // Optimistic update
    const updatedItems = items.map((it) =>
      it._id === targetId
        ? {
            ...it,
            quantity: nextQty,
            availableQuantity: nextAvailable,
            lowStockThreshold: nextThresh,
            status: nextStatus,
            isLowStock: nextIsLowStock,
          }
        : it
    );
    setItems(updatedItems);
    setSummary({
      totalAvailable: updatedItems.reduce((s, it) => s + (it.availableQuantity ?? it.quantity ?? 0), 0),
      totalSkus: updatedItems.length,
      lowStockCount: updatedItems.filter((it) => it.isLowStock).length,
      outOfStockCount: updatedItems.filter((it) => (it.availableQuantity ?? 0) <= 0).length,
    });
    setAdjustTarget(null);

    try {
      setSaving(true);
      await adminFetch(`/admin/inventory/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setActionMsg(`Stock updated for ${targetSku}`);
    } catch (err) {
      setItems(prevItems);
      setSummary(prevSummary);
      alert(err.message || 'Failed to update stock');
    } finally {
      setSaving(false);
    }
  };

  const kpiCards = [
    { label: 'Total stock units', value: summary.totalAvailable, color: 'text-gray-900' },
    { label: 'Tracked SKUs', value: summary.totalSkus || items.length, color: 'text-[#4361EE]' },
    { label: 'Low / out of stock SKUs', value: summary.lowStockCount, color: 'text-red-600' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Inventory management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Live Stock records from MongoDB — tracks quantity, category type, low-stock threshold, and status.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setLowStockOnly((prev) => !prev)}
            className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
              lowStockOnly
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50'
            }`}
          >
            {lowStockOnly ? 'Showing low stock only' : 'Filter low stock'}
          </button>
          <button
            type="button"
            onClick={loadInventory}
            className="px-4 py-2 text-sm font-medium text-white bg-[#4361EE] rounded-lg hover:bg-[#3a56d4] border-none cursor-pointer"
          >
            Refresh stock
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <span>{actionMsg}</span>
          <button
            type="button"
            onClick={() => setActionMsg('')}
            className="text-xs font-bold text-emerald-700 bg-transparent border-none cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadInventory}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-100 text-red-800 border-none cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpiCards.map((card) => (
          <div key={card.label} className="bg-white border border-gray-200 rounded-xl p-5">
            <p className="text-sm text-gray-500 mb-1">{card.label}</p>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Stock Table */}
      <div className="bg-white border border-gray-200 rounded-xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-5 pb-4 gap-3">
          <h2 className="text-lg font-semibold text-gray-900">Vendor stock ({items.length})</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedVendor}
              onChange={(e) => setSelectedVendor(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30"
            >
              <option value="">All vendors ({vendors.length})</option>
              {vendors.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.businessName}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Search SKU or product name"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-gray-200 bg-gray-50/60">
                <th className="text-left font-medium text-gray-500 px-5 py-3">Product</th>
                <th className="text-left font-medium text-gray-500 px-5 py-3">Vendor</th>
                <th className="text-left font-medium text-gray-500 px-5 py-3">SKU</th>
                <th className="text-left font-medium text-gray-500 px-5 py-3">Category</th>
                <th className="text-left font-medium text-gray-500 px-5 py-3">Phone model</th>
                <th className="text-right font-medium text-gray-500 px-5 py-3">Quantity</th>
                <th className="text-right font-medium text-gray-500 px-5 py-3">Threshold</th>
                <th className="text-left font-medium text-gray-500 px-5 py-3">Status</th>
                <th className="text-right font-medium text-gray-500 px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-5 py-8 text-center text-gray-400">
                    Loading stock records...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-8 text-center text-gray-400">
                    No stock records found.
                  </td>
                </tr>
              ) : (
                items.map((st) => {
                  const prod = st.productId || {};
                  const badge = stockStatusConfig[st.status] || stockStatusConfig.in_stock;
                  return (
                    <tr key={st._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
                            {prod.image ? (
                              <Image
                                src={prod.image}
                                alt={prod.name || 'Product'}
                                width={36}
                                height={36}
                                className="w-full h-full object-contain"
                                unoptimized
                              />
                            ) : (
                              <span className="text-sm">📦</span>
                            )}
                          </div>
                          <span className="text-gray-900 font-medium max-w-[200px] truncate">
                            {prod.name || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-gray-700">
                        {st.vendor?.businessName || prod.vendorId?.businessName || 'Platform'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-gray-700">{prod.sku || '—'}</td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex px-2 py-0.5 rounded bg-blue-50 text-[#4361EE] text-xs font-medium capitalize">
                          {(st.categoryType || prod.categoryId?.name || 'other').replace(/-/g, ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-gray-700">
                        {prod.phoneModelId?.brandId?.name ? `${prod.phoneModelId.brandId.name} ` : ''}
                        {prod.phoneModelId?.name || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-gray-900">{st.quantity}</td>
                      <td className="px-5 py-3.5 text-right text-gray-600">{st.lowStockThreshold}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${badge.style}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openRemoveModal(st)}
                          className="text-xs font-semibold text-amber-700 hover:underline bg-transparent border-none cursor-pointer"
                        >
                          Deduct stock
                        </button>
                        <button
                          type="button"
                          onClick={() => handleClearStock(st)}
                          disabled={saving || (st.availableQuantity ?? st.quantity ?? 0) <= 0}
                          className="text-xs font-semibold text-red-600 hover:underline bg-transparent border-none cursor-pointer disabled:opacity-40"
                        >
                          Remove all
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deduct Stock Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-1">
              Deduct stock
            </h3>
            <p className="text-xs text-gray-500 font-mono mb-4">
              {adjustTarget.productId?.sku} · Current quantity: {adjustTarget.quantity}
            </p>
            <form onSubmit={handleSaveAdjustment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Units to remove
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  max={adjustTarget.availableQuantity ?? adjustTarget.quantity ?? 0}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Low-stock alert threshold
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={thresholdVal}
                  onChange={(e) => setThresholdVal(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium border-none cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Updating...' : 'Remove stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
