'use client'

import { useEffect, useMemo, useState } from 'react'
import { Search, AlertTriangle, Loader2 } from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import { vendorFetch } from '../../_lib/vendorApi'

function InventoryContent({ entitlements }) {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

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

  const adjustStock = async (product, delta) => {
    const nextQty = Math.max(0, (Number(product.stockQuantity) || 0) + delta)
    setProducts((curr) =>
      curr.map((p) => (p._id === product._id ? { ...p, stockQuantity: nextQty } : p))
    )
    try {
      const res = await vendorFetch(`/api/vendor/products/${product._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ stockQuantity: nextQty }),
      })
      setProducts((curr) => curr.map((p) => (p._id === product._id ? res.product : p)))
    } catch {}
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) =>
      !q
        ? true
        : String(p.name || '').toLowerCase().includes(q) ||
          String(p.sku || '').toLowerCase().includes(q)
    )
  }, [products, search])

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-zinc-950 m-0">
          {entitlements?.inventoryTier === 'advanced' ? 'Advanced Inventory Management' : 'Basic Inventory Dashboard'}
        </h1>
        <p className="text-sm text-zinc-500 mt-1 mb-0">
          Monitor SKU stock levels and adjust available supply quantities in real time.
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search inventory by name or SKU..."
          className="w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-4 py-2 text-sm focus:border-zinc-900 focus:outline-none"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-2xs">
        <table className="w-full min-w-[640px] text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-bold uppercase text-zinc-500">
              <th className="px-5 py-3.5">SKU &amp; Product</th>
              <th className="px-5 py-3.5">Category</th>
              <th className="px-5 py-3.5">Stock Qty</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {filtered.map((p) => {
              const isLow = (p.stockQuantity || 0) <= (p.lowStockThreshold || 10)
              return (
                <tr key={p._id}>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-zinc-900">{p.name}</div>
                    <div className="font-mono text-xs text-zinc-500">{p.sku}</div>
                  </td>
                  <td className="px-5 py-3.5 text-zinc-600">{p.category}</td>
                  <td className="px-5 py-3.5 font-bold text-zinc-950">{p.stockQuantity}</td>
                  <td className="px-5 py-3.5">
                    {isLow ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                        <AlertTriangle className="h-3 w-3" /> Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        In Stock
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {[-10, -1, 1, 10].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => adjustStock(p, d)}
                          className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                        >
                          {d > 0 ? `+${d}` : d}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              )
            })}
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
