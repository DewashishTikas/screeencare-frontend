'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Search,
  AlertTriangle,
  Loader2,
  Package,
  IndianRupee,
  Download,
  CheckCircle2,
  XCircle,
  SlidersHorizontal,
  Boxes,
  ArrowUpDown,
} from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import { vendorFetch } from '../../_lib/vendorApi'
import { vendorPath } from '../../_lib/vendorRouting'

function getStockStatus(p) {
  const qty = Number(p.stockQuantity) || 0
  const threshold = Number(p.lowStockThreshold ?? 10)
  if (qty <= 0) return 'out'
  if (qty <= threshold) return 'low'
  return 'in'
}

function InventoryContent({ entitlements }) {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sortBy, setSortBy] = useState('stock_asc')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [qtyDrafts, setQtyDrafts] = useState({})
  const [thresholdDrafts, setThresholdDrafts] = useState({})
  const [bulkQtyInput, setBulkQtyInput] = useState('25')
  const [bulkThresholdInput, setBulkThresholdInput] = useState('10')
  const [savingBulk, setSavingBulk] = useState(false)

  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => {
    let active = true
    vendorFetch('/api/vendor/products')
      .then((res) => {
        if (active) setProducts(res.products || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const patchProduct = async (productId, payload, optimisticFields) => {
    const prevProducts = products
    setProducts((curr) =>
      curr.map((p) => (p._id === productId ? { ...p, ...optimisticFields } : p))
    )
    try {
      const res = await vendorFetch(`/api/vendor/products/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })
      if (res?.product) {
        setProducts((curr) => curr.map((p) => (p._id === productId ? res.product : p)))
      }
      return true
    } catch (err) {
      setProducts(prevProducts)
      showToast('error', err.message || 'Failed to update inventory; reverted change.')
      return false
    }
  }

  const adjustStock = async (product, delta) => {
    const nextQty = Math.max(0, (Number(product.stockQuantity) || 0) + delta)
    setQtyDrafts((prev) => {
      const copy = { ...prev }
      delete copy[product._id]
      return copy
    })
    await patchProduct(product._id, { stockQuantity: nextQty }, { stockQuantity: nextQty })
  }

  const commitStockDraft = async (product) => {
    const raw = qtyDrafts[product._id]
    if (raw === undefined) return
    const nextQty = Math.max(0, parseInt(raw, 10) || 0)
    setQtyDrafts((prev) => {
      const copy = { ...prev }
      delete copy[product._id]
      return copy
    })
    if (nextQty === (Number(product.stockQuantity) || 0)) return
    const ok = await patchProduct(product._id, { stockQuantity: nextQty }, { stockQuantity: nextQty })
    if (ok) showToast('success', `Updated stock for ${product.sku} to ${nextQty}.`)
  }

  const commitThresholdDraft = async (product) => {
    const raw = thresholdDrafts[product._id]
    if (raw === undefined) return
    const nextThreshold = Math.max(0, parseInt(raw, 10) || 0)
    setThresholdDrafts((prev) => {
      const copy = { ...prev }
      delete copy[product._id]
      return copy
    })
    if (nextThreshold === (Number(product.lowStockThreshold ?? 10))) return
    const ok = await patchProduct(
      product._id,
      { lowStockThreshold: nextThreshold },
      { lowStockThreshold: nextThreshold }
    )
    if (ok) showToast('success', `Updated low-stock alert for ${product.sku} to ${nextThreshold}.`)
  }

  const toggleActive = async (product) => {
    const nextActive = product.isActive === false
    const ok = await patchProduct(
      product._id,
      { isActive: nextActive },
      { isActive: nextActive }
    )
    if (ok) {
      showToast('success', `${product.name} ${nextActive ? 'activated' : 'paused'}.`)
    }
  }

  const handleBulkAction = async (mode, value) => {
    if (selectedIds.length === 0) return
    const num = Math.max(0, parseInt(value, 10) || 0)
    setSavingBulk(true)
    const prevProducts = products

    setProducts((curr) =>
      curr.map((p) => {
        if (!selectedIds.includes(p._id)) return p
        if (mode === 'add') return { ...p, stockQuantity: (Number(p.stockQuantity) || 0) + num }
        if (mode === 'set') return { ...p, stockQuantity: num }
        if (mode === 'threshold') return { ...p, lowStockThreshold: num }
        return p
      })
    )

    try {
      await Promise.all(
        selectedIds.map((id) => {
          const prod = prevProducts.find((p) => p._id === id)
          if (!prod) return Promise.resolve()
          const payload =
            mode === 'add'
              ? { stockQuantity: Math.max(0, (Number(prod.stockQuantity) || 0) + num) }
              : mode === 'set'
                ? { stockQuantity: num }
                : { lowStockThreshold: num }
          return vendorFetch(`/api/vendor/products/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        })
      )
      showToast('success', `Updated ${selectedIds.length} product(s).`)
      setSelectedIds([])
    } catch (err) {
      setProducts(prevProducts)
      showToast('error', err.message || 'Bulk inventory update failed; reverted.')
    } finally {
      setSavingBulk(false)
    }
  }

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean))
    return ['All', ...Array.from(set).sort()]
  }, [products])

  const stats = useMemo(() => {
    let totalUnits = 0
    let totalValue = 0
    let lowCount = 0
    let outCount = 0
    for (const p of products) {
      const qty = Number(p.stockQuantity) || 0
      const price = Number(p.wholesalePrice) || 0
      totalUnits += qty
      totalValue += qty * price
      const st = getStockStatus(p)
      if (st === 'out') outCount += 1
      else if (st === 'low') lowCount += 1
    }
    return {
      totalSkus: products.length,
      totalUnits,
      totalValue,
      lowCount,
      outCount,
    }
  }, [products])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false
      const st = getStockStatus(p)
      if (statusFilter === 'in' && st !== 'in') return false
      if (statusFilter === 'low' && st !== 'low') return false
      if (statusFilter === 'out' && st !== 'out') return false
      if (statusFilter === 'attention' && st === 'in') return false
      if (!q) return true
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.sku || '').toLowerCase().includes(q) ||
        (Array.isArray(p.compatibleModels) &&
          p.compatibleModels.some((m) => String(m).toLowerCase().includes(q)))
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'stock_asc') return (Number(a.stockQuantity) || 0) - (Number(b.stockQuantity) || 0)
      if (sortBy === 'stock_desc') return (Number(b.stockQuantity) || 0) - (Number(a.stockQuantity) || 0)
      if (sortBy === 'value_desc') {
        const valA = (Number(a.stockQuantity) || 0) * (Number(a.wholesalePrice) || 0)
        const valB = (Number(b.stockQuantity) || 0) * (Number(b.wholesalePrice) || 0)
        return valB - valA
      }
      return String(a.name || '').localeCompare(String(b.name || ''))
    })
  }, [products, search, statusFilter, categoryFilter, sortBy])

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((p) => selectedIds.includes(p._id))

  const exportCsv = () => {
    const header = [
      'SKU',
      'Product Name',
      'Category',
      'Unit Price (INR)',
      'Stock Qty',
      'Low Stock Threshold',
      'Inventory Value (INR)',
      'Stock Status',
      'Listing Active',
    ]
    const csvRows = filtered.map((p) => {
      const qty = Number(p.stockQuantity) || 0
      const price = Number(p.wholesalePrice) || 0
      const st = getStockStatus(p)
      const stLabel = st === 'out' ? 'Out of Stock' : st === 'low' ? 'Low Stock' : 'In Stock'
      return [
        p.sku || '',
        `"${String(p.name || '').replace(/"/g, '""')}"`,
        `"${String(p.category || '').replace(/"/g, '""')}"`,
        price,
        qty,
        Number(p.lowStockThreshold ?? 10),
        qty * price,
        stLabel,
        p.isActive === false ? 'Paused' : 'Active',
      ].join(',')
    })
    const blob = new Blob([[header.join(','), ...csvRows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `apexguard-inventory-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#102A56] m-0">
            {entitlements?.inventoryTier === 'advanced'
              ? 'Advanced Inventory Management'
              : 'Inventory Management'}
          </h1>
          <p className="text-sm text-slate-600 mt-1 mb-0">
            Track SKU stock levels, customize low-stock alerts, bulk restock, and export inventory reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-[#102A56] cursor-pointer disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <Link
            href={vendorPath('/products')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] px-4 py-2 text-xs font-semibold text-white no-underline"
          >
            Manage Products
          </Link>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total SKUs</span>
            <Package className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div className="text-2xl font-extrabold text-[#102A56] mt-1">{stats.totalSkus}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Units</span>
            <Boxes className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div className="text-2xl font-extrabold text-[#102A56] mt-1">
            {stats.totalUnits.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Stock Value</span>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-[#102A56] mt-1">
            ₹{stats.totalValue.toLocaleString('en-IN')}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'low' ? 'all' : 'low')}
          className={`text-left rounded-2xl border p-4 shadow-2xs cursor-pointer transition-colors ${
            statusFilter === 'low'
              ? 'border-amber-400 bg-amber-50'
              : 'border-slate-200 bg-white hover:bg-amber-50/40'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
            <span>Low Stock</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">{stats.lowCount}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'out' ? 'all' : 'out')}
          className={`text-left rounded-2xl border p-4 shadow-2xs cursor-pointer transition-colors ${
            statusFilter === 'out'
              ? 'border-rose-400 bg-rose-50'
              : 'border-slate-200 bg-white hover:bg-rose-50/40'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
            <span>Out of Stock</span>
            <XCircle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 mt-1">{stats.outCount}</div>
        </button>
      </div>

      {/* Restock Alert Banner */}
      {(stats.lowCount > 0 || stats.outCount > 0) && statusFilter === 'all' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-900">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              <strong>{stats.outCount}</strong> out-of-stock and <strong>{stats.lowCount}</strong> low-stock SKU(s) need attention.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('attention')}
            className="rounded-xl bg-amber-600 hover:bg-amber-700 px-3.5 py-1.5 text-xs font-bold text-white border-none cursor-pointer"
          >
            View Items Needing Restock
          </button>
        </div>
      )}

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-medium ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Search, Filters & Sorting */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, or compatible model..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent text-xs font-semibold text-slate-700 border-none focus:outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
            <option value="attention">Needs Restock (Low + Out)</option>
          </select>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>

        <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-transparent text-xs font-semibold text-slate-700 border-none focus:outline-none cursor-pointer"
          >
            <option value="stock_asc">Stock: Low to High</option>
            <option value="stock_desc">Stock: High to Low</option>
            <option value="value_desc">Value: High to Low</option>
            <option value="name_asc">Name: A–Z</option>
          </select>
        </div>
      </div>

      {/* Bulk Selection Bar */}
      {selectedIds.length > 0 && (
        <div className="rounded-2xl border border-[#2563EB]/30 bg-[#DBEAFE]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#102A56]">
            {selectedIds.length} SKU(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 bg-white rounded-xl border border-blue-200 px-2 py-1">
              <input
                type="number"
                min={1}
                value={bulkQtyInput}
                onChange={(e) => setBulkQtyInput(e.target.value)}
                className="w-14 text-xs font-bold text-center border-none focus:outline-none"
              />
              <button
                type="button"
                disabled={savingBulk}
                onClick={() => handleBulkAction('add', bulkQtyInput)}
                className="rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] px-2.5 py-1 text-[11px] font-bold text-white border-none cursor-pointer disabled:opacity-50"
              >
                + Restock
              </button>
              <button
                type="button"
                disabled={savingBulk}
                onClick={() => handleBulkAction('set', bulkQtyInput)}
                className="rounded-lg bg-slate-800 hover:bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white border-none cursor-pointer disabled:opacity-50"
              >
                Set Stock
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5 bg-white rounded-xl border border-blue-200 px-2 py-1">
              <input
                type="number"
                min={0}
                value={bulkThresholdInput}
                onChange={(e) => setBulkThresholdInput(e.target.value)}
                className="w-12 text-xs font-bold text-center border-none focus:outline-none"
              />
              <button
                type="button"
                disabled={savingBulk}
                onClick={() => handleBulkAction('threshold', bulkThresholdInput)}
                className="rounded-lg bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-[11px] font-bold text-white border-none cursor-pointer disabled:opacity-50"
              >
                Set Alert Threshold
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Inventory Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <table className="w-full min-w-[920px] text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <th className="px-4 py-3.5 w-10">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filtered.map((p) => p._id) : [])
                  }
                  aria-label="Select all inventory items"
                />
              </th>
              <th className="px-4 py-3.5">SKU &amp; Product</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Stock Qty</th>
              <th className="px-4 py-3.5">Alert Threshold</th>
              <th className="px-4 py-3.5">Stock Value</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Listing</th>
              <th className="px-4 py-3.5 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-5 py-10 text-center text-sm text-slate-500">
                  No inventory items match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const st = getStockStatus(p)
                const qty = Number(p.stockQuantity) || 0
                const price = Number(p.wholesalePrice) || 0
                const threshold = Number(p.lowStockThreshold ?? 10)
                const thumb =
                  (Array.isArray(p.images) && p.images[0]) || p.image || ''

                return (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p._id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, p._id]
                              : prev.filter((id) => id !== p._id)
                          )
                        }
                        aria-label={`Select ${p.name}`}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg border border-slate-200 bg-white object-contain shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center shrink-0">
                            <Package className="h-4 w-4 text-slate-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-[#102A56] truncate max-w-[220px]">
                            {p.name}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {p.sku} • ₹{price.toLocaleString('en-IN')}/unit
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-600">{p.category}</td>
                    <td className="px-4 py-3.5">
                      <input
                        type="number"
                        min={0}
                        value={qtyDrafts[p._id] !== undefined ? qtyDrafts[p._id] : qty}
                        onChange={(e) =>
                          setQtyDrafts((prev) => ({ ...prev, [p._id]: e.target.value }))
                        }
                        onBlur={() => commitStockDraft(p)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur()
                        }}
                        className="w-20 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#102A56] focus:border-[#2563EB] focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <input
                        type="number"
                        min={0}
                        value={
                          thresholdDrafts[p._id] !== undefined ? thresholdDrafts[p._id] : threshold
                        }
                        onChange={(e) =>
                          setThresholdDrafts((prev) => ({ ...prev, [p._id]: e.target.value }))
                        }
                        onBlur={() => commitThresholdDraft(p)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur()
                        }}
                        className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 focus:border-[#2563EB] focus:outline-none"
                        title="Low-stock alert threshold"
                      />
                    </td>
                    <td className="px-4 py-3.5 text-xs font-bold text-[#102A56] whitespace-nowrap">
                      ₹{(qty * price).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3.5">
                      {st === 'out' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                          Out of Stock
                        </span>
                      ) : st === 'low' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                          <AlertTriangle className="h-3 w-3" /> Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          In Stock
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleActive(p)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border cursor-pointer ${
                          p.isActive === false
                            ? 'bg-slate-100 text-slate-600 border-slate-300'
                            : 'bg-blue-50 text-[#2563EB] border-blue-200'
                        }`}
                        title="Click to pause or activate listing"
                      >
                        {p.isActive === false ? 'Paused' : 'Active'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {[-10, -1, 1, 10].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => adjustStock(p, d)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            {d > 0 ? `+${d}` : d}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function VendorInventoryPage() {
  return (
    <VendorShell>
      {({ entitlements }) => <InventoryContent entitlements={entitlements} />}
    </VendorShell>
  )
}
