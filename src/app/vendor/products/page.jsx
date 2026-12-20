'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Archive,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import { vendorFetch } from '../../_lib/vendorApi'
import { vendorPath } from '../../_lib/vendorRouting'

const CATEGORIES = [
  'Tempered Glass',
  'Flip Cover',
  'Decorate Me Kit',
  'Camera Lens Guard',
  'Other',
]

const CATEGORY_PRESETS = {
  'Tempered Glass': {
    features: ['9H Hardness', 'Oleophobic Coating', 'Bubble-Free Adhesive', 'HD Clarity', '2.5D Curved Edge'],
    specifications: { Hardness: '9H', Thickness: '0.33mm', Clarity: '99.9% HD', Edge: '2.5D Rounded' },
    finish: 'glossy',
    kitItems: ['Tempered Glass', 'Wet & Dry Wipes', 'Dust Absorber Sticker'],
  },
  'Flip Cover': {
    features: ['360° Protection', 'Magnetic Closure', 'Card Slot Pocket', 'Built-in Kickstand', 'Shockproof Inner Shell'],
    specifications: { Material: 'PU Leather + TPU', Closure: 'Magnetic Flap', Kickstand: 'Yes' },
    finish: 'matte',
    kitItems: ['Flip Cover Case'],
  },
  'Decorate Me Kit': {
    features: ['Precision Cut', 'Zero Residue Removal', 'Scratch Resistant', 'Waterproof Vinyl'],
    specifications: { Material: '3M Premium Vinyl', Thickness: '0.2mm', Removal: 'Residue-Free' },
    finish: 'matte',
    kitItems: ['Back Skin', 'Camera Ring Guard', 'Cleaning Kit', 'Application Squeegee'],
  },
}

function parseListInput(text) {
  return String(text || '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function parseSpecsInput(text) {
  const obj = {}
  String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const idx = line.indexOf(':')
      if (idx > 0) {
        const key = line.slice(0, idx).trim()
        const val = line.slice(idx + 1).trim()
        if (key && val) obj[key] = val
      }
    })
  return obj
}

function formatSpecsInput(specs) {
  if (!specs || typeof specs !== 'object' || Array.isArray(specs)) return ''
  return Object.entries(specs)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')
}

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: 'Tempered Glass',
  categoryId: '',
  phoneModelId: '',
  compatibleModels: '',
  wholesalePrice: '',
  moq: 10,
  stockQuantity: 50,
  lowStockThreshold: 10,
  imagesText: '',
  description: '',
  featuresText: '',
  specificationsText: '',
  finish: '',
  theme: '',
  kitItemsText: '',
  stickerEnabled: false,
  stickerId: '',
  stickerName: '',
  stickerImage: '',
  stickerQty: 1,
}

function ProductsContent({ entitlements }) {
  const searchParams = useSearchParams()
  const [products, setProducts] = useState([])
  const [catalogCategories, setCatalogCategories] = useState([])
  const [catalogPhoneModels, setCatalogPhoneModels] = useState([])
  const [catalogStickers, setCatalogStickers] = useState([])
  const [limits, setLimits] = useState({
    products: entitlements?.productLimit || 50,
    imagesPerProduct: entitlements?.imagesPerProduct || 5,
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [toast, setToast] = useState(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => {
    let active = true
    Promise.all([
      vendorFetch('/api/vendor/products'),
      vendorFetch('/api/vendor/catalog-options').catch(() => ({ categories: [], phoneModels: [] })),
    ])
      .then(([res, optRes]) => {
        if (!active) return
        setProducts(res.products || [])
        if (res.limits) setLimits(res.limits)
        setCatalogCategories(optRes.categories || [])
        setCatalogPhoneModels(optRes.phoneModels || [])
        setCatalogStickers(optRes.stickers || [])
      })
      .catch((err) => {
        if (active) showToast('error', err.message || 'Failed to load products')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (searchParams.get('add') === '1') {
      setEditing(null)
      setForm(EMPTY_FORM)
      setModalOpen(true)
    }
  }, [searchParams])

  // Only pending + approved consume listing capacity (rejected/archived do not)
  const usedCount = useMemo(
    () =>
      products.filter(
        (p) => p.approvalStatus === 'pending' || p.approvalStatus === 'approved'
      ).length,
    [products]
  )
  const atOrOverLimit = usedCount >= limits.products

  const openCreate = () => {
    if (atOrOverLimit) {
      showToast(
        'error',
        `${usedCount}/${limits.products} products used. Upgrade your plan to list more products.`
      )
      return
    }
    setEditing(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({
      name: p.name || '',
      sku: p.sku || '',
      category: p.category || 'Tempered Glass',
      categoryId: p.categoryId || '',
      phoneModelId: p.phoneModelId || '',
      compatibleModels: (p.compatibleModels || []).join(', '),
      wholesalePrice: String(p.wholesalePrice || ''),
      moq: p.moq || 10,
      stockQuantity: p.stockQuantity ?? 0,
      lowStockThreshold: p.lowStockThreshold ?? 10,
      imagesText: (p.images || []).join('\n'),
      description: p.description || '',
      featuresText: Array.isArray(p.features) ? p.features.join(', ') : '',
      specificationsText: formatSpecsInput(p.specifications),
      finish: p.finish || '',
      theme: p.theme || '',
      kitItemsText: Array.isArray(p.kitItems) ? p.kitItems.join(', ') : '',
      stickerEnabled: Boolean(p.deliverableSticker?.enabled),
      stickerId: p.deliverableSticker?.stickerId || '',
      stickerName: p.deliverableSticker?.name || '',
      stickerImage: p.deliverableSticker?.image || '',
      stickerQty: p.deliverableSticker?.quantity || 1,
    })
    setModalOpen(true)
  }

  const applyCategoryPreset = () => {
    const key = Object.keys(CATEGORY_PRESETS).find((k) =>
      (form.category || '').toLowerCase().includes(k.toLowerCase())
    )
    const preset = CATEGORY_PRESETS[key || 'Tempered Glass']
    if (!preset) return
    setForm((prev) => ({
      ...prev,
      featuresText: preset.features.join(', '),
      specificationsText: formatSpecsInput(preset.specifications),
      finish: prev.finish || preset.finish || '',
      kitItemsText: preset.kitItems.join(', '),
    }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const images = form.imagesText
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)

    if (images.length > limits.imagesPerProduct) {
      showToast('error', `Your plan allows up to ${limits.imagesPerProduct} images per product.`)
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: form.name,
        sku: form.sku,
        category: form.category,
        categoryId: form.categoryId || undefined,
        phoneModelId: form.phoneModelId || undefined,
        compatibleModels: form.compatibleModels,
        wholesalePrice: Number(form.wholesalePrice),
        moq: Number(form.moq),
        stockQuantity: Number(form.stockQuantity),
        lowStockThreshold: Number(form.lowStockThreshold),
        images,
        description: form.description,
        features: parseListInput(form.featuresText),
        specifications: parseSpecsInput(form.specificationsText),
        finish: form.finish || null,
        theme: form.theme?.trim() || null,
        kitItems: parseListInput(form.kitItemsText),
        deliverableSticker: form.stickerEnabled
          ? {
              enabled: true,
              stickerId: form.stickerId || null,
              name: form.stickerName.trim(),
              image: form.stickerImage.trim(),
              quantity: Math.max(1, Number(form.stickerQty) || 1),
            }
          : { enabled: false },
      }
      if (editing) {
        const res = await vendorFetch(`/api/vendor/products/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        setProducts((curr) =>
          curr.map((p) => (p._id === editing._id ? res.product : p))
        )
        showToast('success', 'Product updated.')
      } else {
        const res = await vendorFetch('/api/vendor/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setProducts((curr) => [res.product, ...curr])
        showToast('success', 'Product submitted for approval.')
      }
      setModalOpen(false)
    } catch (err) {
      showToast('error', err.message || 'Could not save product')
    } finally {
      setSaving(false)
    }
  }

  const handleArchive = async (p) => {
    try {
      const res = await vendorFetch(`/api/vendor/products/${p._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: false }),
      })
      setProducts((curr) => curr.map((item) => (item._id === p._id ? res.product : item)))
      showToast('success', 'Product archived.')
    } catch (err) {
      showToast('error', err.message || 'Archive failed')
    }
  }

  const handleDelete = async (id) => {
    const prev = products
    setProducts((curr) => curr.filter((p) => p._id !== id))
    try {
      await vendorFetch(`/api/vendor/products/${id}`, { method: 'DELETE' })
      showToast('success', 'Product deleted.')
    } catch (err) {
      setProducts(prev)
      showToast('error', err.message || 'Delete failed')
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false
      if (!q) return true
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.sku || '').toLowerCase().includes(q)
      )
    })
  }, [products, search, categoryFilter])

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-zinc-950 m-0">Product Catalogue</h1>
          <p className="text-sm text-zinc-500 mt-1 mb-0">
            {usedCount}/{limits.products} active listings used • Max {limits.imagesPerProduct} images/product
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#4361EE] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {atOrOverLimit && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-amber-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            {usedCount}/{limits.products} products used. Upgrade your plan to list more products.
          </span>
          <Link
            href={vendorPath('/change-plan')}
            className="rounded-full bg-[#4361EE] hover:bg-[#3451de] px-4 py-1.5 text-xs font-semibold text-white no-underline shrink-0"
          >
            Upgrade Plan
          </Link>
        </div>
      )}

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products or SKU..."
            className="w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-4 py-2 text-sm focus:border-zinc-900 focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-700"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center text-sm text-zinc-500">
          No products found. Click <strong>Add Product</strong> to create your first listing.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div
              key={p._id}
              className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-zinc-500">{p.sku}</span>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-700">
                    {p.isActive === false ? 'archived' : p.approvalStatus || 'pending'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-zinc-950 m-0">{p.name}</h3>
                <p className="text-xs text-zinc-500 m-0">{p.category}</p>
                <div className="flex items-baseline justify-between pt-1">
                  <span className="text-lg font-extrabold text-zinc-950">
                    ₹{Number(p.wholesalePrice).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-zinc-500">MOQ: {p.moq}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
                <span className="text-xs font-semibold text-zinc-700">
                  Stock: {p.stockQuantity}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 bg-transparent border-none cursor-pointer"
                    title="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchive(p)}
                    className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 bg-transparent border-none cursor-pointer"
                    title="Archive"
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p._id)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 bg-transparent border-none cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h2 className="text-lg font-bold text-zinc-950 m-0">
                {editing ? 'Edit Product' : 'Add Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 bg-transparent border-none cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Product Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">SKU *</label>
                  <input
                    required
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Category</label>
                  <select
                    value={form.categoryId || form.category}
                    onChange={(e) => {
                      const val = e.target.value
                      const matched = catalogCategories.find((c) => c._id === val)
                      if (matched) {
                        setForm({ ...form, categoryId: matched._id, category: matched.name })
                      } else {
                        setForm({ ...form, categoryId: '', category: val })
                      }
                    }}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm"
                  >
                    {catalogCategories.length > 0
                      ? catalogCategories.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name}
                          </option>
                        ))
                      : CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Wholesale Price (₹) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={form.wholesalePrice}
                    onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">MOQ</label>
                  <input
                    type="number"
                    min={1}
                    value={form.moq}
                    onChange={(e) => setForm({ ...form, moq: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stockQuantity}
                    onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Low Stock Threshold</label>
                  <input
                    type="number"
                    min={0}
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Phone Model (Storefront Catalog)
                  </label>
                  <select
                    value={form.phoneModelId}
                    onChange={(e) => {
                      const val = e.target.value
                      const matched = catalogPhoneModels.find((m) => m._id === val)
                      setForm({
                        ...form,
                        phoneModelId: val,
                        compatibleModels:
                          matched && !form.compatibleModels
                            ? `${matched.brandId?.name ? matched.brandId.name + ' ' : ''}${matched.name}`
                            : form.compatibleModels,
                      })
                    }}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Auto-match / Default model</option>
                    {catalogPhoneModels.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.brandId?.name ? `${m.brandId.name} ` : ''}
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Compatible Models (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.compatibleModels}
                    onChange={(e) => setForm({ ...form, compatibleModels: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Product Image URLs (max {limits.imagesPerProduct}, one per line)
                </label>
                <textarea
                  rows={2}
                  value={form.imagesText}
                  onChange={(e) => setForm({ ...form, imagesText: e.target.value })}
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
              </div>

              {/* DB-Stored Features & Specifications Object */}
              <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#102A56]">
                    Features &amp; Specifications Object
                  </span>
                  <button
                    type="button"
                    onClick={applyCategoryPreset}
                    className="rounded-lg bg-white border border-blue-200 px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50 cursor-pointer"
                  >
                    Load {form.category} Preset
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Features (comma or newline separated)
                    </label>
                    <textarea
                      rows={3}
                      value={form.featuresText}
                      onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                      placeholder="9H Hardness, Oleophobic Coating, Bubble-Free"
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Specifications Object (Key: Value per line)
                    </label>
                    <textarea
                      rows={3}
                      value={form.specificationsText}
                      onChange={(e) => setForm({ ...form, specificationsText: e.target.value })}
                      placeholder={"Hardness: 9H\nThickness: 0.33mm\nMaterial: Tempered Glass"}
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Finish</label>
                    <select
                      value={form.finish}
                      onChange={(e) => setForm({ ...form, finish: e.target.value })}
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                    >
                      <option value="">None / Standard</option>
                      <option value="matte">Matte</option>
                      <option value="glossy">Glossy</option>
                      <option value="carbon">Carbon</option>
                      <option value="metallic">Metallic</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Theme</label>
                    <input
                      type="text"
                      value={form.theme}
                      onChange={(e) => setForm({ ...form, theme: e.target.value })}
                      placeholder="e.g. Cyber Matte"
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Kit Items (Decorate Me Kit)
                    </label>
                    <input
                      type="text"
                      value={form.kitItemsText}
                      onChange={(e) => setForm({ ...form, kitItemsText: e.target.value })}
                      placeholder="Back Skin, Camera Guard"
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Deliverable Sticker */}
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3.5 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.stickerEnabled}
                    onChange={(e) => setForm({ ...form, stickerEnabled: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-300 text-[#2563EB]"
                  />
                  <span className="text-xs font-bold text-zinc-900">
                    Include a sticker to deliver with this product
                  </span>
                </label>

                {form.stickerEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {catalogStickers.length > 0 && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          Select Existing Catalog Sticker (optional)
                        </label>
                        <select
                          value={form.stickerId}
                          onChange={(e) => {
                            const id = e.target.value
                            const found = catalogStickers.find((s) => s._id === id)
                            setForm({
                              ...form,
                              stickerId: id,
                              stickerName: found ? found.name : form.stickerName,
                              stickerImage: found?.image ? found.image : form.stickerImage,
                            })
                          }}
                          className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                        >
                          <option value="">Custom sticker details below</option>
                          {catalogStickers.map((s) => (
                            <option key={s._id} value={s._id}>
                              {s.name} {s.theme ? `(${s.theme})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Sticker Name *
                      </label>
                      <input
                        required={form.stickerEnabled}
                        type="text"
                        value={form.stickerName}
                        onChange={(e) => setForm({ ...form, stickerName: e.target.value })}
                        placeholder="e.g. ApexGuard Cyber Sticker Pack"
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Sticker Quantity per Order
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.stickerQty}
                        onChange={(e) => setForm({ ...form, stickerQty: e.target.value })}
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Sticker Image URL (optional)
                      </label>
                      <input
                        type="url"
                        value={form.stickerImage}
                        onChange={(e) => setForm({ ...form, stickerImage: e.target.value })}
                        placeholder="https://..."
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-zinc-200 bg-white px-5 py-2 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[#4361EE] px-6 py-2 text-xs font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default function VendorProductsPage() {
  return (
    <VendorShell>
      {({ entitlements }) => (
        <Suspense fallback={null}>
          <ProductsContent entitlements={entitlements} />
        </Suspense>
      )}
    </VendorShell>
  )
}
