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
  category: '',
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
  const [newBrandForm, setNewBrandForm] = useState({ name: '' })
  const [savingBrand, setSavingBrand] = useState(false)

  // Product Details Modal state
  const [detailProduct, setDetailProduct] = useState(null)
  const [detailImageIdx, setDetailImageIdx] = useState(0)
  const [detailExpanded, setDetailExpanded] = useState(false)

  // Active Offer & Add Sticker Modal state
  const [hasActiveOffer, setHasActiveOffer] = useState(false)
  const [activeOffer, setActiveOffer] = useState(null)
  const [stickerModalOpen, setStickerModalOpen] = useState(false)
  const [newStickerForm, setNewStickerForm] = useState({
    name: '',
    sku: '',
    colour: '',
    theme: '',
    pattern: '',
    no_of_sticker: 1,
    image: '',
  })
  const [uploadingStickerImg, setUploadingStickerImg] = useState(false)
  const [savingSticker, setSavingSticker] = useState(false)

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
        setCatalogBrands(optRes.allBrands || optRes.brands || [])
        setAllBrands(optRes.allBrands || optRes.brands || [])
        setCatalogPhoneModels(optRes.phoneModels || [])
        setAllPhoneModels(optRes.allPhoneModels || optRes.phoneModels || [])
        setHasActiveOffer(Boolean(optRes.hasActiveOffer))
        setActiveOffer(optRes.activeOffer || null)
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
    const firstCat = catalogCategories[0]
    setForm({
      ...EMPTY_FORM,
      categoryId: firstCat?._id || '',
      category: firstCat?.name || '',
    })
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    const rawList =
      Array.isArray(p.images) && p.images.length > 0
        ? p.images
        : p.image
          ? [p.image]
          : []
    const imgs = rawList.map((url, idx) => ({
      url,
      publicId: p.imagePublicIds?.[idx] || (idx === 0 ? p.imagePublicId || '' : ''),
    }))
    setForm({
      name: p.name || '',
      sku: p.sku || '',
      category: p.category || '',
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
    const rawFiles = Array.from(e.target.files || [])
    e.target.value = ''
    const files = rawFiles
      .filter((f) => !f.name.startsWith('.') && /\.(jpe?g|png|webp)$/i.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }))
    if (!files.length) {
      if (rawFiles.length > 0) {
        showToast('error', 'No supported image files (.jpg, .png, .webp) found in selection.')
      }
      return
    }
    if (form.uploadedImages.length + files.length > limits.imagesPerProduct) {
      showToast(
        'error',
        `Image limit exceeded (${form.uploadedImages.length + files.length} selected). Your subscription plan allows up to ${limits.imagesPerProduct} images per product.`
      )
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

  const handleCreatePhoneBrand = async (e) => {
    e.preventDefault()
    if (!newBrandForm.name?.trim()) {
      showToast('error', 'Brand name is required.')
      return
    }
    setSavingBrand(true)
    try {
      const res = await vendorFetch('/api/vendor/phone-brands', {
        method: 'POST',
        body: JSON.stringify({ name: newBrandForm.name.trim() }),
      })
      const created = res?.brand
      if (!created?._id) {
        throw new Error(res?.error || 'Could not create brand')
      }
      setAllBrands((prev) => (prev.some((b) => b._id === created._id) ? prev : [...prev, created]))
      setCatalogBrands((prev) => (prev.some((b) => b._id === created._id) ? prev : [...prev, created]))
      setNewModelForm((prev) => ({ ...prev, brandId: created._id }))
      setBrandModalOpen(false)
      setNewBrandForm({ name: '' })
      showToast('success', res.existing ? `Brand "${created.name}" selected.` : `Brand "${created.name}" added.`)
    } catch (err) {
      showToast('error', err.message || 'Failed to add brand')
    } finally {
      setSavingBrand(false)
    }
  }

  const handleStickerImageUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      showToast('error', 'Sticker image must be under 5 MB.')
      return
    }
    setUploadingStickerImg(true)
    try {
      const fileData = await readFileAsDataUrl(file)
      const res = await vendorFetch('/api/vendor/upload-image', {
        method: 'POST',
        body: JSON.stringify({ fileData, folder: 'apexguard/stickers' }),
      })
      setNewStickerForm((prev) => ({ ...prev, image: res.url }))
      showToast('success', 'Sticker image uploaded to Cloudinary.')
    } catch (err) {
      showToast('error', err.message || 'Cloudinary upload failed')
    } finally {
      setUploadingStickerImg(false)
    }
  }

  const handleCreateSticker = async (e) => {
    e.preventDefault()
    if (!newStickerForm.name?.trim()) {
      showToast('error', 'Sticker name is required.')
      return
    }
    setSavingSticker(true)
    try {
      const res = await vendorFetch('/api/vendor/stickers', {
        method: 'POST',
        body: JSON.stringify(newStickerForm),
      })
      setStickerModalOpen(false)
      setNewStickerForm({
        name: '',
        sku: '',
        colour: '',
        theme: '',
        pattern: '',
        no_of_sticker: 1,
        image: '',
      })
      showToast('success', `Sticker "${res.sticker?.name}" added to active offer!`)
    } catch (err) {
      showToast('error', err.message || 'Failed to add sticker')
    } finally {
      setSavingSticker(false)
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
      if (created?.brandId?._id) {
        setCatalogBrands((prev) =>
          prev.some((b) => b._id === created.brandId._id)
            ? prev
            : [...prev, created.brandId]
        )
      }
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

  const handleSave = async (e) => {
    e.preventDefault()
    const images = form.uploadedImages.map((img) => img.url).filter(Boolean)
    const imagePublicIds = form.uploadedImages.map((img) => img.publicId).filter(Boolean)

    if (images.length > limits.imagesPerProduct) {
      showToast('error', `Your plan allows up to ${limits.imagesPerProduct} images per product.`)
      return
    }

    const prevProducts = products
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
      image: images[0] || '',
      images,
      imagePublicIds,
      description: form.description,
      features: parseListInput(form.featuresText),
      specifications: parseSpecsInput(form.specificationsText),
    }

    setSaving(true)
    setModalOpen(false)
    const tempId = `temp-vp-${Date.now()}`

    if (editing) {
      setProducts((curr) =>
        curr.map((p) =>
          p._id === editing._id
            ? {
                ...p,
                ...payload,
                compatibleModels: parseListInput(form.compatibleModels),
              }
            : p
        )
      )
    } else {
      const optimisticItem = {
        _id: tempId,
        ...payload,
        compatibleModels: parseListInput(form.compatibleModels),
        approvalStatus: 'approved',
        isActive: true,
      }
      setProducts((curr) => [optimisticItem, ...curr])
    }

    try {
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
        setProducts((curr) =>
          curr.map((p) => (p._id === tempId ? res.product : p))
        )
        showToast('success', 'Product added to catalogue.')
      }
    } catch (err) {
      setProducts(prevProducts)
      showToast('error', err.message || 'Could not save product')
    } finally {
      setSaving(false)
    }
  }

  const handleArchive = async (p) => {
    const prevProducts = products
    setProducts((curr) =>
      curr.map((item) => (item._id === p._id ? { ...item, isActive: false } : item))
    )
    try {
      const res = await vendorFetch(`/api/vendor/products/${p._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: false }),
      })
      setProducts((curr) => curr.map((item) => (item._id === p._id ? res.product : item)))
      showToast('success', 'Product archived.')
    } catch (err) {
      setProducts(prevProducts)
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
    if (!brandFilter) return allPhoneModels
    return allPhoneModels.filter(
      (m) => String(m.brandId?._id || m.brandId || '') === brandFilter
    )
  }, [allPhoneModels, brandFilter])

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
          {hasActiveOffer && (
            <button
              type="button"
              onClick={() => setStickerModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-[#DBEAFE] px-4 py-2.5 text-xs font-semibold text-[#102A56] hover:bg-blue-200 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Sticker
            </button>
          )}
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
          <option value="All">All Categories ({catalogCategories.length})</option>
          {catalogCategories.map((c) => (
            <option key={c._id} value={c.name}>
              {c.name}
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
          {filtered.map((p) => {
            const cardImgs = Array.isArray(p.images) ? p.images.filter(Boolean) : []
            return (
            <div
              key={p._id}
              onClick={() => {
                setDetailProduct(p)
                setDetailImageIdx(0)
                setDetailExpanded(false)
              }}
              className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs flex flex-col justify-between gap-4 cursor-pointer hover:border-[#2563EB] hover:shadow-md transition-all"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-zinc-500">{p.sku}</span>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-700">
                    {p.isActive === false ? 'archived' : p.approvalStatus || 'pending'}
                  </span>
                </div>
                {cardImgs.length > 0 && (
                  <div className="relative h-32 w-full rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden p-2">
                    <img
                      src={cardImgs[0]}
                      alt={p.name}
                      className="max-h-full max-w-full object-contain"
                    />
                    {cardImgs.length > 1 && (
                      <span className="absolute top-2 right-2 rounded-full bg-white/95 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-[#102A56]">
                        {cardImgs.length} photos
                      </span>
                    )}
                  </div>
                )}
                <h3 className="text-base font-bold text-zinc-950 m-0">{p.name}</h3>
                <p className="text-xs text-zinc-500 m-0">
                  {p.category}
                  {(p.phoneBrandId?.name || p.phoneModelId?.brandId?.name || p.phoneModelId?.name) && (
                    <span className="ml-1.5 inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-semibold text-[#102A56]">
                      {p.phoneBrandId?.name || p.phoneModelId?.brandId?.name || ''}
                      {p.phoneModelId?.name ? ` • ${p.phoneModelId.name}` : ''}
                    </span>
                  )}
                </p>
                <div className="flex items-baseline justify-between pt-1">
                  <span className="text-lg font-extrabold text-zinc-950">
                    ₹{Number(p.wholesalePrice).toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11px] font-semibold text-[#2563EB]">
                    View details →
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
                <span className="text-xs font-semibold text-zinc-700">
                  Stock: {p.stockQuantity}
                </span>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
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
            )
          })}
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
                    required
                    value={form.categoryId}
                    onChange={(e) => {
                      const val = e.target.value
                      const matched = catalogCategories.find((c) => c._id === val)
                      setForm({
                        ...form,
                        categoryId: val,
                        category: matched?.name || '',
                      })
                    }}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Select category</option>
                    {catalogCategories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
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

              <div className="relative">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-zinc-700">
                    Compatible Models (Search added models)
                  </label>
                  <button
                    type="button"
                    onClick={() => setModelModalOpen(true)}
                    className="text-[11px] font-semibold text-[#2563EB] hover:underline bg-transparent border-none cursor-pointer p-0"
                  >
                    + Add Phone Model
                  </button>
                </div>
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
                              const firstMatched = allPhoneModels.find((pm) => {
                                const pmLabel = `${pm.brandId?.name ? pm.brandId.name + ' ' : ''}${pm.name}`
                                return pmLabel === nextList[0]
                              })
                              setForm((prev) => ({
                                ...prev,
                                compatibleModels: nextList.join(', '),
                                phoneModelId: firstMatched?._id || '',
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
                      <div className="px-3 py-2.5 text-xs bg-amber-50 text-amber-900 flex items-center justify-between gap-2">
                        <span>
                          Warning: Phone model &ldquo;{compatSearch.trim()}&rdquo; is not present. Please add this model first.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setNewModelForm((prev) => ({ ...prev, name: compatSearch.trim() }))
                            setModelModalOpen(true)
                          }}
                          className="shrink-0 rounded-lg bg-[#2563EB] px-2.5 py-1 text-[11px] font-bold text-white border-none cursor-pointer"
                        >
                          + Add Model
                        </button>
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
                            const firstMatched = allPhoneModels.find((pm) => {
                              const pmLabel = `${pm.brandId?.name ? pm.brandId.name + ' ' : ''}${pm.name}`
                              return pmLabel === nextList[0]
                            })
                            setForm((prev) => ({
                              ...prev,
                              compatibleModels: nextList.join(', '),
                              phoneModelId: firstMatched?._id || '',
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

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-zinc-700">
                    Product Images (Cloudinary Upload • max {limits.imagesPerProduct})
                  </label>
                  {uploadingImages && (
                    <span className="text-[11px] font-semibold text-[#2563EB]">Uploading to Cloudinary...</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingImages || form.uploadedImages.length >= limits.imagesPerProduct}
                    onChange={handleProductImagesUpload}
                    className="block flex-1 min-w-[200px] text-xs text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#2563EB] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#1d4ed8]"
                  />
                  <label
                    className={`inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-50 ${
                      uploadingImages || form.uploadedImages.length >= limits.imagesPerProduct
                        ? 'opacity-40 pointer-events-none'
                        : 'cursor-pointer'
                    }`}
                  >
                    <span>Select Folder</span>
                    <input
                      type="file"
                      webkitdirectory=""
                      directory=""
                      multiple
                      accept="image/*"
                      disabled={uploadingImages || form.uploadedImages.length >= limits.imagesPerProduct}
                      onChange={handleProductImagesUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {form.uploadedImages.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] text-zinc-500">
                      First image is the <strong>Primary</strong> image shown to customers, vendors, and admin. Use ★ or ← / → to reorder.
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {form.uploadedImages.map((img, idx) => (
                        <div key={img.url || idx} className="relative rounded-xl border border-zinc-200 bg-zinc-50 p-1.5 space-y-1.5">
                          {idx === 0 && (
                            <span className="absolute top-1.5 left-1.5 z-10 rounded-full bg-[#2563EB] px-2 py-0.5 text-[9px] font-bold text-white shadow-xs">
                              Primary
                            </span>
                          )}
                          <img src={img.url} alt={`Product ${idx + 1}`} className="w-full h-20 object-contain rounded-lg bg-white" />
                          {img.publicId && (
                            <div className="text-[10px] font-mono text-zinc-500 truncate" title={img.publicId}>
                              ID: {img.publicId}
                            </div>
                          )}
                          <div className="flex items-center justify-center gap-1">
                            {idx > 0 && (
                              <button
                                type="button"
                                title="Set as Primary Image"
                                onClick={() =>
                                  setForm((prev) => {
                                    const chosen = prev.uploadedImages[idx]
                                    return {
                                      ...prev,
                                      uploadedImages: [
                                        chosen,
                                        ...prev.uploadedImages.filter((_, i) => i !== idx),
                                      ],
                                    }
                                  })
                                }
                                className="rounded bg-blue-100 hover:bg-blue-200 px-1.5 py-0.5 text-[10px] font-bold text-[#102A56] border-none cursor-pointer"
                              >
                                ★ Primary
                              </button>
                            )}
                            {idx > 0 && (
                              <button
                                type="button"
                                title="Move Left"
                                onClick={() =>
                                  setForm((prev) => {
                                    const next = [...prev.uploadedImages]
                                    ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                                    return { ...prev, uploadedImages: next }
                                  })
                                }
                                className="rounded bg-zinc-200 hover:bg-zinc-300 px-1.5 py-0.5 text-[10px] font-bold text-zinc-700 border-none cursor-pointer"
                              >
                                ←
                              </button>
                            )}
                            {idx < form.uploadedImages.length - 1 && (
                              <button
                                type="button"
                                title="Move Right"
                                onClick={() =>
                                  setForm((prev) => {
                                    const next = [...prev.uploadedImages]
                                    ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                                    return { ...prev, uploadedImages: next }
                                  })
                                }
                                className="rounded bg-zinc-200 hover:bg-zinc-300 px-1.5 py-0.5 text-[10px] font-bold text-zinc-700 border-none cursor-pointer"
                              >
                                →
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                uploadedImages: prev.uploadedImages.filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute top-1 right-1 rounded-full bg-white/90 border border-zinc-200 p-0.5 text-zinc-600 hover:text-rose-600 cursor-pointer"
                            title="Remove Image"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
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
                  onChange={(e) => setNewBrandForm({ name: e.target.value })}
                  placeholder="e.g. Apple, Samsung, Nothing"
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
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
                  disabled={savingBrand}
                  className="rounded-full bg-[#4361EE] px-6 py-2 text-xs font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer disabled:opacity-50"
                >
                  {savingBrand ? 'Adding...' : 'Save Brand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {stickerModalOpen && hasActiveOffer && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
          onClick={() => setStickerModalOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-zinc-950 m-0">Add Offer Sticker</h2>
                {activeOffer?.title && (
                  <p className="text-[11px] text-[#2563EB] font-semibold m-0 mt-0.5">
                    Active Offer: {activeOffer.title}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setStickerModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 bg-transparent border-none cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSticker} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Sticker Name *</label>
                <input
                  required
                  type="text"
                  value={newStickerForm.name}
                  onChange={(e) => setNewStickerForm({ ...newStickerForm, name: e.target.value })}
                  placeholder="e.g. Cyber Neon Pack"
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">SKU</label>
                  <input
                    type="text"
                    value={newStickerForm.sku}
                    onChange={(e) => setNewStickerForm({ ...newStickerForm, sku: e.target.value.toUpperCase() })}
                    placeholder="STK-001"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Stickers in Pack</label>
                  <input
                    type="number"
                    min={1}
                    value={newStickerForm.no_of_sticker}
                    onChange={(e) => setNewStickerForm({ ...newStickerForm, no_of_sticker: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Theme</label>
                  <input
                    type="text"
                    value={newStickerForm.theme}
                    onChange={(e) => setNewStickerForm({ ...newStickerForm, theme: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Colour</label>
                  <input
                    type="text"
                    value={newStickerForm.colour}
                    onChange={(e) => setNewStickerForm({ ...newStickerForm, colour: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Pattern</label>
                  <input
                    type="text"
                    value={newStickerForm.pattern}
                    onChange={(e) => setNewStickerForm({ ...newStickerForm, pattern: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-zinc-700">Sticker Image (Cloudinary)</label>
                  {uploadingStickerImg && (
                    <span className="text-[11px] font-semibold text-[#2563EB]">Uploading...</span>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingStickerImg}
                  onChange={handleStickerImageUpload}
                  className="block w-full text-xs text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#2563EB] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                {newStickerForm.image && (
                  <img src={newStickerForm.image} alt="Sticker preview" className="w-full h-24 object-contain rounded-xl border border-zinc-200 bg-zinc-50" />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStickerModalOpen(false)}
                  className="rounded-full border border-zinc-200 bg-white px-5 py-2 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSticker || uploadingStickerImg}
                  className="rounded-full bg-[#4361EE] px-6 py-2 text-xs font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer disabled:opacity-50"
                >
                  {savingSticker ? 'Saving...' : 'Save Sticker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {detailProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setDetailProduct(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-mono text-xs font-bold text-zinc-500">{detailProduct.sku}</span>
                  <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#102A56]">
                    {detailProduct.category}
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-700">
                    {detailProduct.isActive === false ? 'archived' : detailProduct.approvalStatus || 'pending'}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-[#102A56] m-0">{detailProduct.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 bg-transparent border-none cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const imgs = Array.isArray(detailProduct.images) ? detailProduct.images.filter(Boolean) : []
              const feats = Array.isArray(detailProduct.features) ? detailProduct.features.filter(Boolean) : []
              const specs = Object.entries(detailProduct.specifications || {}).filter(
                ([k]) => !/^(pricingBasis|compatibility)$/i.test(k)
              )
              const visibleFeats = detailExpanded ? feats : feats.slice(0, 4)
              const hasMore = feats.length > 4 || specs.length > 0

              return (
                <>
                  {imgs.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="relative h-64 w-full rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden p-4">
                        <img
                          src={imgs[detailImageIdx] || imgs[0]}
                          alt={detailProduct.name}
                          className="max-h-full max-w-full object-contain"
                        />
                        {imgs.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setDetailImageIdx((prev) => (prev === 0 ? imgs.length - 1 : prev - 1))
                              }
                              className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center font-bold text-slate-700 cursor-pointer"
                            >
                              ‹
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDetailImageIdx((prev) => (prev === imgs.length - 1 ? 0 : prev + 1))
                              }
                              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center font-bold text-slate-700 cursor-pointer"
                            >
                              ›
                            </button>
                            <span className="absolute top-2.5 right-3 rounded-full bg-white/95 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-[#102A56]">
                              {detailImageIdx + 1} / {imgs.length}
                            </span>
                          </>
                        )}
                      </div>
                      {imgs.length > 1 && (
                        <div className="flex items-center gap-2 overflow-x-auto py-1">
                          {imgs.map((imgUrl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setDetailImageIdx(idx)}
                              className={`w-14 h-14 rounded-xl p-1 bg-white border shrink-0 cursor-pointer overflow-hidden ${
                                detailImageIdx === idx
                                  ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20'
                                  : 'border-slate-200 opacity-70 hover:opacity-100'
                              }`}
                            >
                              <img src={imgUrl} alt="" className="w-full h-full object-contain" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Price</div>
                      <div className="text-base font-extrabold text-[#102A56]">
                        ₹{Number(detailProduct.wholesalePrice).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Stock</div>
                      <div className="text-base font-extrabold text-[#102A56]">
                        {detailProduct.stockQuantity} units
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 col-span-2">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Compatible Models</div>
                      <div className="text-xs font-semibold text-slate-800 mt-0.5">
                        {Array.isArray(detailProduct.compatibleModels) && detailProduct.compatibleModels.length > 0
                          ? detailProduct.compatibleModels.join(', ')
                          : detailProduct.phoneModelId?.name || '—'}
                      </div>
                    </div>
                  </div>

                  {detailProduct.description && (
                    <div>
                      <div className="text-xs font-bold uppercase text-slate-400 mb-1">Description</div>
                      <p className="text-sm text-slate-700 m-0 leading-relaxed">{detailProduct.description}</p>
                    </div>
                  )}

                  {feats.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase text-slate-400">Features</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {visibleFeats.map((feat, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800"
                          >
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {detailExpanded && specs.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase text-slate-400">Specifications</div>
                      <div className="flex flex-wrap gap-1.5">
                        {specs.map(([k, v]) => (
                          <span
                            key={k}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-800"
                          >
                            <span className="text-slate-500 capitalize">{k}:</span>
                            <span>{String(v)}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {hasMore && (
                    <button
                      type="button"
                      onClick={() => setDetailExpanded((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg border border-blue-200 cursor-pointer"
                    >
                      {detailExpanded ? 'View less' : 'View more (features & specifications)'}
                    </button>
                  )}
                </>
              )
            })()}

            <div className="flex justify-end gap-2 border-t border-zinc-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  const p = detailProduct
                  setDetailProduct(null)
                  openEdit(p)
                }}
                className="rounded-full border border-zinc-200 bg-white px-5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Edit Product
              </button>
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="rounded-full bg-[#2563EB] px-6 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8] border-none cursor-pointer"
              >
                Close
              </button>
            </div>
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
