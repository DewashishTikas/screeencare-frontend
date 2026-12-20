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
  },
  'Flip Cover': {
    features: ['360° Protection', 'Magnetic Closure', 'Card Slot Pocket', 'Built-in Kickstand', 'Shockproof Inner Shell'],
    specifications: { Material: 'PU Leather + TPU', Closure: 'Magnetic Flap', Kickstand: 'Yes' },
  },
  'Decorate Me Kit': {
    features: ['Precision Cut', 'Zero Residue Removal', 'Scratch Resistant', 'Waterproof Vinyl'],
    specifications: { Material: '3M Premium Vinyl', Thickness: '0.2mm', Removal: 'Residue-Free' },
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
  stockQuantity: 50,
  lowStockThreshold: 10,
  uploadedImages: [],
  description: '',
  featuresText: '',
  specificationsText: '',
}

function ProductsContent({ entitlements }) {
  const searchParams = useSearchParams()
  const [products, setProducts] = useState([])
  const [catalogCategories, setCatalogCategories] = useState([])
  const [catalogBrands, setCatalogBrands] = useState([])
  const [allBrands, setAllBrands] = useState([])
  const [catalogPhoneModels, setCatalogPhoneModels] = useState([])
  const [allPhoneModels, setAllPhoneModels] = useState([])
  const [limits, setLimits] = useState({
    products: entitlements?.productLimit || 50,
    imagesPerProduct: entitlements?.imagesPerProduct || 5,
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [brandFilter, setBrandFilter] = useState('')
  const [modelFilter, setModelFilter] = useState('')
  const [toast, setToast] = useState(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [compatSearch, setCompatSearch] = useState('')
  const [compatDropdownOpen, setCompatDropdownOpen] = useState(false)

  // Add Phone Model Modal state
  const [modelModalOpen, setModelModalOpen] = useState(false)
  const [newModelForm, setNewModelForm] = useState({ brandId: '', name: '', image: '', imagePublicId: '' })
  const [uploadingModelImage, setUploadingModelImage] = useState(false)
  const [savingModel, setSavingModel] = useState(false)

  // Add Phone Brand Modal state
  const [brandModalOpen, setBrandModalOpen] = useState(false)
  const [newBrandForm, setNewBrandForm] = useState({ name: '', logo: '', logoPublicId: '' })
  const [uploadingBrandLogo, setUploadingBrandLogo] = useState(false)
  const [savingBrand, setSavingBrand] = useState(false)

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
        setCatalogBrands(optRes.brands || [])
        setAllBrands(optRes.allBrands || optRes.brands || [])
        setCatalogPhoneModels(optRes.phoneModels || [])
        setAllPhoneModels(optRes.allPhoneModels || optRes.phoneModels || [])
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
    const imgs = (p.images || []).map((url, idx) => ({
      url,
      publicId: p.imagePublicIds?.[idx] || '',
    }))
    setForm({
      name: p.name || '',
      sku: p.sku || '',
      category: p.category || 'Tempered Glass',
      categoryId: p.categoryId?._id || p.categoryId || '',
      phoneModelId: p.phoneModelId?._id || p.phoneModelId || '',
      compatibleModels: (p.compatibleModels || []).join(', '),
      wholesalePrice: String(p.wholesalePrice || ''),
      stockQuantity: p.stockQuantity ?? 0,
      lowStockThreshold: p.lowStockThreshold ?? 10,
      uploadedImages: imgs,
      description: p.description || '',
      featuresText: Array.isArray(p.features) ? p.features.join(', ') : '',
      specificationsText: formatSpecsInput(p.specifications),
    })
    setModalOpen(true)
  }

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsDataURL(file)
    })

  const handleProductImagesUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    if (form.uploadedImages.length + files.length > limits.imagesPerProduct) {
      showToast('error', `Your plan allows up to ${limits.imagesPerProduct} images per product.`)
      return
    }
    const oversized = files.find((f) => f.size > 5 * 1024 * 1024)
    if (oversized) {
      showToast('error', `"${oversized.name}" exceeds 5 MB.`)
      return
    }

    setUploadingImages(true)
    try {
      const uploaded = []
      for (const file of files) {
        const fileData = await readFileAsDataUrl(file)
        const res = await vendorFetch('/api/vendor/upload-image', {
          method: 'POST',
          body: JSON.stringify({ fileData, folder: 'apexguard/products' }),
        })
        uploaded.push({ url: res.url, publicId: res.publicId })
      }
      setForm((prev) => ({
        ...prev,
        uploadedImages: [...prev.uploadedImages, ...uploaded],
      }))
      showToast('success', `${uploaded.length} image(s) uploaded to Cloudinary.`)
    } catch (err) {
      showToast('error', err.message || 'Cloudinary upload failed')
    } finally {
      setUploadingImages(false)
    }
  }

  const handlePhoneModelImageUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      showToast('error', 'Phone model image must be under 5 MB.')
      return
    }
    setUploadingModelImage(true)
    try {
      const fileData = await readFileAsDataUrl(file)
      const res = await vendorFetch('/api/vendor/upload-image', {
        method: 'POST',
        body: JSON.stringify({ fileData, folder: 'apexguard/phone-models' }),
      })
      setNewModelForm((prev) => ({
        ...prev,
        image: res.url,
        imagePublicId: res.publicId,
      }))
      showToast('success', 'Phone model image uploaded to Cloudinary.')
    } catch (err) {
      showToast('error', err.message || 'Cloudinary upload failed')
    } finally {
      setUploadingModelImage(false)
    }
  }

  const handleBrandLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      showToast('error', 'Brand logo must be under 5 MB.')
      return
    }
    setUploadingBrandLogo(true)
    try {
      const fileData = await readFileAsDataUrl(file)
      const res = await vendorFetch('/api/vendor/upload-image', {
        method: 'POST',
        body: JSON.stringify({ fileData, folder: 'apexguard/phone-models' }),
      })
      setNewBrandForm((prev) => ({
        ...prev,
        logo: res.url,
        logoPublicId: res.publicId,
      }))
      showToast('success', 'Brand logo uploaded to Cloudinary.')
    } catch (err) {
      showToast('error', err.message || 'Cloudinary upload failed')
    } finally {
      setUploadingBrandLogo(false)
    }
  }

  const handleCreatePhoneBrand = async (e) => {
    e.preventDefault()
    setSavingBrand(true)
    try {
      const res = await vendorFetch('/api/vendor/phone-brands', {
        method: 'POST',
        body: JSON.stringify(newBrandForm),
      })
      const created = res.brand
      setAllBrands((prev) => (prev.some((b) => b._id === created._id) ? prev : [...prev, created]))
      setNewModelForm((prev) => ({ ...prev, brandId: created._id }))
      setBrandModalOpen(false)
      setNewBrandForm({ name: '', logo: '', logoPublicId: '' })
      showToast('success', `Brand "${created.name}" ready.`)
    } catch (err) {
      showToast('error', err.message || 'Failed to add brand')
    } finally {
      setSavingBrand(false)
    }
  }

  const handleCreatePhoneModel = async (e) => {
    e.preventDefault()
    setSavingModel(true)
    try {
      const res = await vendorFetch('/api/vendor/phone-models', {
        method: 'POST',
        body: JSON.stringify(newModelForm),
      })
      const created = res.phoneModel
      setAllPhoneModels((prev) => [...prev, created])
      setCatalogPhoneModels((prev) => [...prev, created])
      setForm((prev) => ({
        ...prev,
        phoneModelId: created._id,
        compatibleModels: prev.compatibleModels || `${created.brandId?.name ? created.brandId.name + ' ' : ''}${created.name}`,
      }))
      setModelModalOpen(false)
      setNewModelForm({ brandId: '', name: '', image: '', imagePublicId: '' })
      showToast('success', `Phone model "${created.name}" added.`)
    } catch (err) {
      showToast('error', err.message || 'Failed to add phone model')
    } finally {
      setSavingModel(false)
    }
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
    }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const images = form.uploadedImages.map((img) => img.url).filter(Boolean)
    const imagePublicIds = form.uploadedImages.map((img) => img.publicId).filter(Boolean)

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
        stockQuantity: Number(form.stockQuantity),
        lowStockThreshold: Number(form.lowStockThreshold),
        images,
        imagePublicIds,
        description: form.description,
        features: parseListInput(form.featuresText),
        specifications: parseSpecsInput(form.specificationsText),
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

  const modelsForSelectedBrand = useMemo(() => {
    if (!brandFilter) return catalogPhoneModels
    return catalogPhoneModels.filter(
      (m) => String(m.brandId?._id || m.brandId || '') === brandFilter
    )
  }, [catalogPhoneModels, brandFilter])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false
      if (brandFilter) {
        const pBrandId = String(p.phoneBrandId?._id || p.phoneBrandId || p.phoneModelId?.brandId || '')
        if (pBrandId !== brandFilter) return false
      }
      if (modelFilter) {
        const pModelId = String(p.phoneModelId?._id || p.phoneModelId || '')
        if (pModelId !== modelFilter) return false
      }
      if (!q) return true
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.sku || '').toLowerCase().includes(q)
      )
    })
  }, [products, search, categoryFilter, brandFilter, modelFilter])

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
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBrandModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Brand
          </button>
          <button
            type="button"
            onClick={() => setModelModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Phone Model
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4361EE] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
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
        <select
          value={brandFilter}
          onChange={(e) => {
            setBrandFilter(e.target.value)
            setModelFilter('')
          }}
          className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-700"
        >
          <option value="">All Brands ({catalogBrands.length})</option>
          {catalogBrands.map((b) => (
            <option key={b._id} value={b._id}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          value={modelFilter}
          onChange={(e) => setModelFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-700"
        >
          <option value="">
            {brandFilter ? 'All Models for Brand' : 'All Phone Models'} ({modelsForSelectedBrand.length})
          </option>
          {modelsForSelectedBrand.map((m) => (
            <option key={m._id} value={m._id}>
              {!brandFilter && m.brandId?.name ? `${m.brandId.name} ` : ''}
              {m.name}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Price (₹) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={form.wholesalePrice}
                    onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-zinc-700">
                      Phone Model (Storefront Catalog)
                    </label>
                    <button
                      type="button"
                      onClick={() => setModelModalOpen(true)}
                      className="text-[11px] font-semibold text-[#2563EB] hover:underline bg-transparent border-none cursor-pointer p-0"
                    >
                      + Add Phone Model
                    </button>
                  </div>
                  <select
                    value={form.phoneModelId}
                    onChange={(e) => {
                      const val = e.target.value
                      const matched = allPhoneModels.find((m) => m._id === val)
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
                    {allPhoneModels.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.brandId?.name ? `${m.brandId.name} ` : ''}
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="relative">
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Compatible Models (Search added models)
                  </label>
                  <input
                    type="text"
                    value={compatSearch}
                    onFocus={() => setCompatDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setCompatDropdownOpen(false), 180)}
                    onChange={(e) => {
                      setCompatSearch(e.target.value)
                      setCompatDropdownOpen(true)
                    }}
                    placeholder="Search added phone models..."
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                  {compatDropdownOpen && (
                    <div className="absolute z-20 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-lg">
                      {allPhoneModels
                        .filter((m) => {
                          const label = `${m.brandId?.name ? m.brandId.name + ' ' : ''}${m.name}`.toLowerCase()
                          return !compatSearch.trim() || label.includes(compatSearch.trim().toLowerCase())
                        })
                        .map((m) => {
                          const label = `${m.brandId?.name ? m.brandId.name + ' ' : ''}${m.name}`
                          const currentList = parseListInput(form.compatibleModels)
                          const isAdded = currentList.includes(label)
                          return (
                            <button
                              key={m._id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                const nextList = isAdded
                                  ? currentList.filter((item) => item !== label)
                                  : [...currentList, label]
                                setForm((prev) => ({
                                  ...prev,
                                  compatibleModels: nextList.join(', '),
                                }))
                                setCompatSearch('')
                              }}
                              className="w-full text-left px-3 py-2 text-xs hover:bg-blue-50 flex items-center justify-between bg-transparent border-none cursor-pointer"
                            >
                              <span className="font-medium text-zinc-800">{label}</span>
                              {isAdded && (
                                <span className="text-[10px] font-bold text-[#2563EB]">Selected</span>
                              )}
                            </button>
                          )
                        })}
                      {allPhoneModels.filter((m) => {
                        const label = `${m.brandId?.name ? m.brandId.name + ' ' : ''}${m.name}`.toLowerCase()
                        return !compatSearch.trim() || label.includes(compatSearch.trim().toLowerCase())
                      }).length === 0 && (
                        <div className="px-3 py-2.5 text-xs text-zinc-400">
                          No matching added models found.
                        </div>
                      )}
                    </div>
                  )}
                  {parseListInput(form.compatibleModels).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {parseListInput(form.compatibleModels).map((modelLabel) => (
                        <span
                          key={modelLabel}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#102A56]"
                        >
                          {modelLabel}
                          <button
                            type="button"
                            onClick={() => {
                              const nextList = parseListInput(form.compatibleModels).filter(
                                (item) => item !== modelLabel
                              )
                              setForm((prev) => ({
                                ...prev,
                                compatibleModels: nextList.join(', '),
                              }))
                            }}
                            className="text-zinc-500 hover:text-rose-600 bg-transparent border-none cursor-pointer p-0 leading-none"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-zinc-700">
                    Product Images (Cloudinary Upload • max {limits.imagesPerProduct})
                  </label>
                  {uploadingImages && (
                    <span className="text-[11px] font-semibold text-[#2563EB]">Uploading to Cloudinary...</span>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingImages || form.uploadedImages.length >= limits.imagesPerProduct}
                  onChange={handleProductImagesUpload}
                  className="block w-full text-xs text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#2563EB] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#1d4ed8]"
                />
                {form.uploadedImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                    {form.uploadedImages.map((img, idx) => (
                      <div key={idx} className="relative rounded-xl border border-zinc-200 bg-zinc-50 p-1.5 space-y-1">
                        <img src={img.url} alt={`Product ${idx + 1}`} className="w-full h-20 object-contain rounded-lg bg-white" />
                        {img.publicId && (
                          <div className="text-[10px] font-mono text-zinc-500 truncate" title={img.publicId}>
                            ID: {img.publicId}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              uploadedImages: prev.uploadedImages.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute top-1 right-1 rounded-full bg-white/90 border border-zinc-200 p-0.5 text-zinc-600 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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

      {modelModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setModelModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h2 className="text-lg font-bold text-zinc-950 m-0">Add Phone Model</h2>
              <button
                type="button"
                onClick={() => setModelModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 bg-transparent border-none cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePhoneModel} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-zinc-700">Phone Brand *</label>
                  <button
                    type="button"
                    onClick={() => setBrandModalOpen(true)}
                    className="text-[11px] font-semibold text-[#2563EB] hover:underline bg-transparent border-none cursor-pointer p-0"
                  >
                    + Add Brand
                  </button>
                </div>
                <select
                  required
                  value={newModelForm.brandId}
                  onChange={(e) => setNewModelForm({ ...newModelForm, brandId: e.target.value })}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select brand</option>
                  {allBrands.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone Model Name *</label>
                <input
                  required
                  type="text"
                  value={newModelForm.name}
                  onChange={(e) => setNewModelForm({ ...newModelForm, name: e.target.value })}
                  placeholder="e.g. iPhone 16 Pro Max"
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-zinc-700">
                    Phone Model Image (Cloudinary)
                  </label>
                  {uploadingModelImage && (
                    <span className="text-[11px] font-semibold text-[#2563EB]">Uploading...</span>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingModelImage}
                  onChange={handlePhoneModelImageUpload}
                  className="block w-full text-xs text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#2563EB] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                {newModelForm.image && (
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2 space-y-1">
                    <img src={newModelForm.image} alt="Model preview" className="w-full h-24 object-contain rounded-lg bg-white" />
                    {newModelForm.imagePublicId && (
                      <div className="text-[10px] font-mono text-zinc-500 truncate">
                        ID: {newModelForm.imagePublicId}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModelModalOpen(false)}
                  className="rounded-full border border-zinc-200 bg-white px-5 py-2 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingModel || uploadingModelImage}
                  className="rounded-full bg-[#4361EE] px-6 py-2 text-xs font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer disabled:opacity-50"
                >
                  {savingModel ? 'Adding...' : 'Save Phone Model'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {brandModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
          onClick={() => setBrandModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h2 className="text-lg font-bold text-zinc-950 m-0">Add Phone Brand</h2>
              <button
                type="button"
                onClick={() => setBrandModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 bg-transparent border-none cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePhoneBrand} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Brand Name *</label>
                <input
                  required
                  type="text"
                  value={newBrandForm.name}
                  onChange={(e) => setNewBrandForm({ ...newBrandForm, name: e.target.value })}
                  placeholder="e.g. Apple, Samsung, Nothing"
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-zinc-700">
                    Brand Logo (Cloudinary, optional)
                  </label>
                  {uploadingBrandLogo && (
                    <span className="text-[11px] font-semibold text-[#2563EB]">Uploading...</span>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingBrandLogo}
                  onChange={handleBrandLogoUpload}
                  className="block w-full text-xs text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#2563EB] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                {newBrandForm.logo && (
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2 space-y-1">
                    <img src={newBrandForm.logo} alt="Brand logo" className="w-full h-16 object-contain rounded-lg bg-white" />
                    {newBrandForm.logoPublicId && (
                      <div className="text-[10px] font-mono text-zinc-500 truncate">
                        ID: {newBrandForm.logoPublicId}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBrandModalOpen(false)}
                  className="rounded-full border border-zinc-200 bg-white px-5 py-2 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBrand || uploadingBrandLogo}
                  className="rounded-full bg-[#4361EE] px-6 py-2 text-xs font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer disabled:opacity-50"
                >
                  {savingBrand ? 'Adding...' : 'Save Brand'}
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
