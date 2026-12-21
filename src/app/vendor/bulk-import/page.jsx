'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  FileSpreadsheet,
  FolderOpen,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Trash2,
  UploadCloud,
  Loader2,
  Plus,
  ImagePlus,
} from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import { vendorFetch } from '../../_lib/vendorApi'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'
const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const ALLOWED_EXT = /\.(jpe?g|png|webp)$/i
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const IMPORT_TABS = [
  { id: 'brands', label: '1. Brands (Name Only)' },
  { id: 'models', label: '2. Phone Models (Brand + Image)' },
  { id: 'products', label: '3. Products (Full Catalog)' },
]

function normalizeRowForTab(raw, tab) {
  if (tab === 'brands') {
    return {
      brandName: String(raw.brandName || raw.name || '').trim(),
    }
  }
  if (tab === 'models') {
    return {
      phoneBrand: String(raw.phoneBrand || raw.brandName || '').trim(),
      modelName: String(raw.modelName || raw.name || '').trim(),
    }
  }
  return {
    name: String(raw.name || raw.productName || '').trim(),
    sku: String(raw.sku || raw.productSKU || '').trim().toUpperCase(),
    price: raw.price !== '' && raw.price !== undefined ? String(raw.price) : '',
    category: String(raw.category || '').trim(),
    stock: raw.stock !== '' && raw.stock !== undefined ? String(raw.stock) : '0',
    lowStockThreshold:
      raw.lowStockThreshold !== '' && raw.lowStockThreshold !== undefined
        ? String(raw.lowStockThreshold)
        : '10',
    compatibleModels: String(raw.compatibleModels || '').trim(),
    description: String(raw.description || '').trim(),
    features: String(raw.features || '').trim(),
    specifications:
      typeof raw.specifications === 'object' && raw.specifications !== null
        ? JSON.stringify(raw.specifications)
        : String(raw.specifications || '').trim(),
  }
}

function BulkImportContent({ entitlements }) {
  const [importType, setImportType] = useState('brands')
  const [spreadsheetFile, setSpreadsheetFile] = useState(null)
  const [rows, setRows] = useState([])
  // Map of rowIndex (number) -> array of { key, file, previewUrl, validFormat, validSize, name }
  const [rowImages, setRowImages] = useState({})

  const [catalogMeta, setCatalogMeta] = useState({ brands: [], models: [], categories: [] })
  const [maxImagesPerProduct, setMaxImagesPerProduct] = useState(
    entitlements?.limits?.imagesPerProduct || 5
  )
  const [importing, setImporting] = useState(false)
  const [job, setJob] = useState(null)
  const [apiError, setApiError] = useState('')
  const [toast, setToast] = useState(null)

  const [addModelModalOpen, setAddModelModalOpen] = useState(false)
  const [newModelForm, setNewModelForm] = useState({
    brandId: '',
    name: '',
    image: '',
    imagePublicId: '',
  })
  const [uploadingModelImg, setUploadingModelImg] = useState(false)
  const [savingNewModel, setSavingNewModel] = useState(false)

  const openAddMissingModel = (rawName) => {
    const clean = String(rawName || '').trim()
    let matchedBrandId = ''
    let modelOnlyName = clean
    for (const b of catalogMeta.brands) {
      const bName = String(b.name || '').trim()
      if (bName && clean.toLowerCase().startsWith(bName.toLowerCase() + ' ')) {
        matchedBrandId = b._id
        modelOnlyName = clean.slice(bName.length).trim()
        break
      }
    }
    setNewModelForm({
      brandId: matchedBrandId || catalogMeta.brands[0]?._id || '',
      name: modelOnlyName,
      image: '',
      imagePublicId: '',
    })
    setAddModelModalOpen(true)
  }

  const handleModelImageUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > MAX_IMAGE_BYTES) {
      showToast('Phone model image must be under 5 MB.')
      return
    }
    setUploadingModelImg(true)
    try {
      const fileData = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
        reader.onerror = () => reject(new Error('Failed to read file'))
        reader.readAsDataURL(file)
      })
      const res = await vendorFetch('/api/vendor/upload-image', {
        method: 'POST',
        body: JSON.stringify({ fileData, folder: 'apexguard/phone-models' }),
      })
      setNewModelForm((prev) => ({
        ...prev,
        image: res.url,
        imagePublicId: res.publicId,
      }))
    } catch (err) {
      showToast(err.message || 'Image upload failed')
    } finally {
      setUploadingModelImg(false)
    }
  }

  const handleCreateMissingModel = async (e) => {
    e.preventDefault()
    if (!newModelForm.brandId || !newModelForm.name.trim()) {
      showToast('Brand and model name are required.')
      return
    }
    setSavingNewModel(true)
    try {
      const res = await vendorFetch('/api/vendor/phone-models', {
        method: 'POST',
        body: JSON.stringify({
          brandId: newModelForm.brandId,
          name: newModelForm.name.trim(),
          image: newModelForm.image || undefined,
          imagePublicId: newModelForm.imagePublicId || undefined,
        }),
      })
      if (res?.phoneModel) {
        setCatalogMeta((prev) => ({
          ...prev,
          models: [...prev.models, res.phoneModel],
        }))
        showToast(`Phone model "${res.phoneModel.name}" added!`)
      }
      setAddModelModalOpen(false)
    } catch (err) {
      showToast(err.message || 'Failed to add phone model')
    } finally {
      setSavingNewModel(false)
    }
  }

  const showToast = (message) => {
    setToast(message)
    setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => {
    vendorFetch('/api/vendor/catalog-options')
      .then((res) => {
        setCatalogMeta({
          brands: res.allBrands || res.brands || [],
          models: res.allPhoneModels || res.phoneModels || [],
          categories: res.categories || [],
        })
      })
      .catch(() => {})
    vendorFetch('/api/vendor/products')
      .then((res) => {
        if (res?.limits?.imagesPerProduct) {
          setMaxImagesPerProduct(res.limits.imagesPerProduct)
        }
      })
      .catch(() => {})
  }, [job?.status])

  useEffect(() => {
    return () => {
      Object.values(rowImages).forEach((list) => {
        ;(list || []).forEach((img) => {
          if (img.previewUrl) URL.revokeObjectURL(img.previewUrl)
        })
      })
    }
  }, [rowImages])

  const switchTab = (nextTab) => {
    setImportType(nextTab)
    setSpreadsheetFile(null)
    setRows([])
    setRowImages({})
    setJob(null)
    setApiError('')
  }

  const handleSpreadsheetChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setApiError('')
    setJob(null)

    if (!/\.(xlsx|csv)$/i.test(file.name)) {
      setApiError('Please select a valid .xlsx or .csv spreadsheet file.')
      return
    }

    try {
      const [buffer, XLSX] = await Promise.all([file.arrayBuffer(), import('xlsx')])
      const wb = XLSX.read(buffer, { type: 'array' })
      const preferred =
        importType === 'brands' ? 'brands' : importType === 'models' ? 'phonemodels' : 'products'
      const matchedName =
        wb.SheetNames.find((n) => n.trim().toLowerCase() === preferred) || wb.SheetNames[0]
      const targetSheet = wb.Sheets[matchedName]
      const parsed = XLSX.utils.sheet_to_json(targetSheet, { defval: '' })
      setSpreadsheetFile(file)
      setRows(parsed.map((r) => normalizeRowForTab(r, importType)))
      setRowImages({})
    } catch {
      setApiError('Could not read the spreadsheet. Please use the downloadable template.')
    }
  }

  const updateRowField = (rowIdx, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === rowIdx ? { ...r, [field]: value } : r)))
  }

  const isRowFulfilled = (r) => {
    if (importType === 'brands') {
      return Boolean(String(r.brandName || '').trim())
    }
    if (importType === 'models') {
      return Boolean(String(r.phoneBrand || '').trim() && String(r.modelName || '').trim())
    }
    return Boolean(
      String(r.name || '').trim() &&
        String(r.sku || '').trim() &&
        Number(r.price) > 0 &&
        String(r.category || '').trim() &&
        String(r.compatibleModels || '').trim()
    )
  }

  const addEmptyRow = () => {
    const incompleteIdx = rows.findIndex((r) => !isRowFulfilled(r))
    if (incompleteIdx !== -1) {
      showToast(
        `Please complete Row ${incompleteIdx + 2} before adding a new row.`
      )
      return
    }
    setRows((prev) => [...prev, normalizeRowForTab({}, importType)])
  }

  const deleteRow = (rowIdx) => {
    setRows((prev) => prev.filter((_, i) => i !== rowIdx))
    setRowImages((prev) => {
      const next = {}
      Object.entries(prev).forEach(([k, v]) => {
        const idx = Number(k)
        if (idx === rowIdx) {
          ;(v || []).forEach((img) => {
            if (img.previewUrl) URL.revokeObjectURL(img.previewUrl)
          })
          return
        }
        next[idx > rowIdx ? idx - 1 : idx] = v
      })
      return next
    })
  }

  const handleRowImagesSelect = (rowIdx, fileList, replaceAll = false) => {
    const files = Array.from(fileList || [])
      .filter((f) => !f.name.startsWith('.') && ALLOWED_EXT.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }))

    if (!files.length) return
    setApiError('')

    const mapped = files.map((file, idx) => {
      const validFormat = ALLOWED_MIME.has(file.type) && ALLOWED_EXT.test(file.name)
      const validSize = file.size <= MAX_IMAGE_BYTES
      return {
        key: `r${rowIdx}-${Date.now()}-${idx}-${file.name}`,
        name: file.name,
        file,
        previewUrl: validFormat ? URL.createObjectURL(file) : null,
        validFormat,
        validSize,
      }
    })

    setRowImages((prev) => {
      const existing = replaceAll ? [] : prev[rowIdx] || []
      const combined = importType === 'models' ? mapped.slice(0, 1) : [...existing, ...mapped]
      return { ...prev, [rowIdx]: combined }
    })
  }

  const removeRowImage = (rowIdx, imgKey) => {
    setRowImages((prev) => {
      const list = prev[rowIdx] || []
      const target = list.find((i) => i.key === imgKey)
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return { ...prev, [rowIdx]: list.filter((i) => i.key !== imgKey) }
    })
  }

  const reorderRowImage = (rowIdx, fromIdx, toIdx) => {
    setRowImages((prev) => {
      const list = [...(prev[rowIdx] || [])]
      if (toIdx < 0 || toIdx >= list.length) return prev
      const [item] = list.splice(fromIdx, 1)
      list.splice(toIdx, 0, item)
      return { ...prev, [rowIdx]: list }
    })
  }

  const makePrimaryRowImage = (rowIdx, idx) => {
    setRowImages((prev) => {
      const list = [...(prev[rowIdx] || [])]
      if (idx <= 0 || idx >= list.length) return prev
      const [chosen] = list.splice(idx, 1)
      return { ...prev, [rowIdx]: [chosen, ...list] }
    })
  }

  const validation = useMemo(() => {
    const errors = []
    let attachedImagesCount = 0
    let invalidImagesCount = 0

    if (importType !== 'brands') {
      Object.entries(rowImages).forEach(([rIdxStr, list]) => {
        const rowNum = Number(rIdxStr) + 2
        ;(list || []).forEach((img) => {
          if (!img.validFormat || !img.validSize) {
            invalidImagesCount += 1
            errors.push({
              sheet: importType === 'models' ? 'PhoneModels' : 'Products',
              row: rowNum,
              field: 'images',
              message: !img.validFormat
                ? `Unsupported format for "${img.name}" (use JPG, PNG, or WEBP)`
                : `"${img.name}" exceeds 5 MB limit`,
            })
          } else {
            attachedImagesCount += 1
          }
        })
      })
    }

    if (importType === 'brands') {
      const seen = new Set()
      rows.forEach((r, i) => {
        const row = i + 2
        const name = String(r.brandName || '').trim()
        if (!name) {
          errors.push({ sheet: 'Brands', row, field: 'brandName', message: 'brandName is required' })
        } else {
          const lower = name.toLowerCase()
          if (seen.has(lower)) {
            errors.push({ sheet: 'Brands', row, field: 'brandName', message: `Duplicate brandName "${name}"` })
          }
          seen.add(lower)
        }
      })
    } else if (importType === 'models') {
      const brandSet = new Set(catalogMeta.brands.map((b) => String(b.name || '').trim().toLowerCase()))
      const seen = new Set()
      rows.forEach((r, i) => {
        const row = i + 2
        const brandName = String(r.phoneBrand || '').trim()
        const modelName = String(r.modelName || '').trim()
        if (!brandName) {
          errors.push({ sheet: 'PhoneModels', row, field: 'phoneBrand', message: 'phoneBrand is required' })
        } else if (brandSet.size > 0 && !brandSet.has(brandName.toLowerCase())) {
          errors.push({
            sheet: 'PhoneModels',
            row,
            field: 'phoneBrand',
            message: `Phone brand "${brandName}" not found. Add it in Brands first.`,
          })
        }
        if (!modelName) {
          errors.push({ sheet: 'PhoneModels', row, field: 'modelName', message: 'modelName is required' })
        } else if (brandName) {
          const key = `${brandName.toLowerCase()}::${modelName.toLowerCase()}`
          if (seen.has(key)) {
            errors.push({ sheet: 'PhoneModels', row, field: 'modelName', message: `Duplicate model "${modelName}"` })
          }
          seen.add(key)
        }
      })
    } else {
      const modelSet = new Set()
      catalogMeta.models.forEach((m) => {
        const mName = String(m.name || '').trim().toLowerCase()
        const bName = String(m.brandId?.name || '').trim().toLowerCase()
        if (mName) modelSet.add(mName)
        if (bName && mName) modelSet.add(`${bName} ${mName}`)
      })
      const catSet = new Set(catalogMeta.categories.map((c) => String(c.name || '').trim().toLowerCase()))
      const seenSkus = new Set()

      rows.forEach((r, i) => {
        const row = i + 2
        const name = String(r.name || '').trim()
        const sku = String(r.sku || '').trim().toUpperCase()
        const price = Number(r.price)
        const category = String(r.category || '').trim()
        const compatList = String(r.compatibleModels || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)

        if (!name) errors.push({ sheet: 'Products', row, field: 'name', message: 'name is required' })
        if (!sku) errors.push({ sheet: 'Products', row, field: 'sku', message: 'sku is required' })
        if (!Number.isFinite(price) || price <= 0) {
          errors.push({ sheet: 'Products', row, field: 'price', message: 'price must be > 0' })
        }
        if (!category) {
          errors.push({ sheet: 'Products', row, field: 'category', message: 'category is required' })
        } else if (catSet.size > 0 && !catSet.has(category.toLowerCase())) {
          errors.push({ sheet: 'Products', row, field: 'category', message: `Category "${category}" not found` })
        }
        if (sku) {
          if (seenSkus.has(sku)) errors.push({ sheet: 'Products', row, field: 'sku', message: `Duplicate SKU "${sku}"` })
          seenSkus.add(sku)
        }
        if (compatList.length === 0) {
          errors.push({ sheet: 'Products', row, field: 'compatibleModels', message: 'compatibleModels is required' })
        } else if (modelSet.size > 0) {
          compatList.forEach((cm) => {
            if (!modelSet.has(cm.toLowerCase())) {
              errors.push({
                sheet: 'Products',
                row,
                field: 'compatibleModels',
                missingModelName: cm,
                message: `Compatible phone model "${cm}" is not present. Please add this phone model first.`,
              })
            }
          })
        }

        const imgsForRow = (rowImages[i] || []).filter((img) => img.validFormat && img.validSize)
        if (imgsForRow.length > maxImagesPerProduct) {
          errors.push({
            sheet: 'Products',
            row,
            field: 'images',
            message: `Too many images (${imgsForRow.length}). Your subscription plan allows up to ${maxImagesPerProduct} image(s) per product.`,
          })
        }
      })
    }

    return {
      totalRows: rows.length,
      attachedImagesCount,
      invalidImagesCount,
      errors,
      canImport: rows.length > 0 && errors.length === 0,
    }
  }, [importType, rows, rowImages, catalogMeta, maxImagesPerProduct])

  const handleStartImport = async () => {
    if (!validation.canImport) return
    setImporting(true)
    setApiError('')
    setJob(null)

    try {
      const formData = new FormData()
      formData.append('importType', importType)
      formData.append('rows', JSON.stringify(rows))

      if (importType !== 'brands') {
        const imageFileKeys = []
        const rowImageKeys = {}
        rows.forEach((_, rowIdx) => {
          const validImgs = (rowImages[rowIdx] || []).filter((img) => img.validFormat && img.validSize)
          if (validImgs.length > 0) {
            rowImageKeys[String(rowIdx)] = validImgs.map((img) => img.key)
            validImgs.forEach((img) => {
              formData.append('images', img.file)
              imageFileKeys.push(img.key)
            })
          }
        })
        formData.append('imageFileKeys', JSON.stringify(imageFileKeys))
        formData.append('rowImageKeys', JSON.stringify(rowImageKeys))
      }

      const res = await fetch(`${BACKEND_URL}/api/vendor/bulk-import/start`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (Array.isArray(data.errors) && data.errors.length > 0) {
          throw new Error(`${data.error} (${data.errors[0].field}: ${data.errors[0].message})`)
        }
        throw new Error(data.error || 'Bulk import failed to start')
      }

      const jobId = data.jobId
      const poll = async () => {
        const statusRes = await fetch(`${BACKEND_URL}/api/vendor/bulk-import/${jobId}`, {
          credentials: 'include',
        })
        const statusData = await statusRes.json().catch(() => ({}))
        if (statusRes.ok && statusData.job) {
          setJob(statusData.job)
          if (statusData.job.status === 'COMPLETED' || statusData.job.status === 'FAILED') {
            setImporting(false)
            return
          }
        }
        setTimeout(poll, 1200)
      }
      poll()
    } catch (err) {
      setApiError(err.message || 'Bulk import failed')
      setImporting(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#DBEAFE] text-[#102A56] mb-1.5">
            Excel / CSV + Editable Preview &amp; Image Upload
          </span>
          <h1 className="text-2xl font-extrabold text-[#102A56] m-0">Bulk Catalogue Import</h1>
          <p className="text-sm text-slate-600 mt-1 mb-0">
            Upload your Excel/CSV file (no image paths needed), edit any details in the table, and attach images directly before saving.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          <a
            href={`${BACKEND_URL}/api/vendor/bulk-import/template?type=${importType}&format=xlsx`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#102A56] no-underline hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" /> Excel Template
          </a>
          <a
            href={`${BACKEND_URL}/api/vendor/bulk-import/template?type=${importType}&format=csv`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#102A56] no-underline hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" /> CSV Template
          </a>
          <a
            href={`${BACKEND_URL}/api/vendor/bulk-import/template?type=${importType}&format=xlsx&sample=true`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#DBEAFE] px-3.5 py-2 text-xs font-semibold text-[#102A56] no-underline hover:bg-blue-200 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" /> Sample File
          </a>
        </div>
      </div>

      {/* 3 Separate Upload Type Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {IMPORT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => switchTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold border cursor-pointer transition-colors ${
              importType === t.id
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {toast && (
        <div
          role="alert"
          className="fixed top-20 right-4 z-50 max-w-sm rounded-2xl border border-amber-300 bg-amber-600 px-4 py-3 text-xs sm:text-sm font-bold text-white shadow-lg flex items-center gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-white/80 hover:text-white bg-transparent border-none cursor-pointer font-bold text-base leading-none p-0"
          >
            ×
          </button>
        </div>
      )}

      {apiError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-center gap-2">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {job?.status === 'COMPLETED' && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>Completed bulk import!</span>
        </div>
      )}

      {/* Step 1: Spreadsheet Upload */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#102A56] m-0">
              Step 1: Upload {importType === 'brands' ? 'Brands' : importType === 'models' ? 'Phone Models' : 'Products'} Spreadsheet
            </h2>
            <p className="text-xs text-slate-500 mt-1 mb-0 leading-relaxed">
              {importType === 'brands'
                ? 'Column: brandName'
                : importType === 'models'
                  ? 'Columns: phoneBrand, modelName (upload images in the table below)'
                  : `Columns: name, sku, price, category, stock, lowStockThreshold, compatibleModels, description, features, specifications (upload up to ${maxImagesPerProduct} images/product in the table below)`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            type="file"
            accept=".xlsx,.csv"
            onChange={handleSpreadsheetChange}
            className="block text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-[#2563EB] file:px-4 file:py-2.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#1d4ed8] cursor-pointer"
          />
          <button
            type="button"
            onClick={addEmptyRow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#102A56] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Row
          </button>
        </div>
      </div>

      {/* Editable Table + Validation Preview */}
      {(spreadsheetFile || rows.length > 0) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#102A56] m-0">
                Step 2: Edit Details &amp; Upload Images (Before Saving to Database)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-0">
                {spreadsheetFile ? `${spreadsheetFile.name} • ` : ''}Edit any cell directly and upload/reorder images per row.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-semibold text-[#102A56]">
                Rows: <strong>{validation.totalRows}</strong>
              </span>
              {importType !== 'brands' && (
                <span className="rounded-lg bg-blue-50 px-3 py-1.5 font-semibold text-[#2563EB]">
                  Images: <strong>{validation.attachedImagesCount}</strong>
                </span>
              )}
              <span
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  validation.errors.length > 0
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                Errors: <strong>{validation.errors.length}</strong>
              </span>
            </div>
          </div>

          {validation.errors.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-rose-200">
              <table className="w-full text-xs">
                <thead className="bg-rose-50 text-rose-900 text-left">
                  <tr>
                    <th className="px-3.5 py-2.5">Sheet</th>
                    <th className="px-3.5 py-2.5">Row</th>
                    <th className="px-3.5 py-2.5">Field</th>
                    <th className="px-3.5 py-2.5">Error Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100 bg-white">
                  {validation.errors.map((err, i) => (
                    <tr key={i}>
                      <td className="px-3.5 py-2 font-semibold">{err.sheet}</td>
                      <td className="px-3.5 py-2 font-mono">{err.row}</td>
                      <td className="px-3.5 py-2 font-mono text-rose-700">{err.field}</td>
                      <td className="px-3.5 py-2 text-rose-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>{err.message}</span>
                          {err.missingModelName && (
                            <button
                              type="button"
                              onClick={() => openAddMissingModel(err.missingModelName)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] px-2.5 py-1 text-[11px] font-bold text-white border-none cursor-pointer shrink-0"
                            >
                              <Plus className="h-3 w-3" /> Add Model
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Editable Data Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-[#102A56] text-left">
                {importType === 'brands' ? (
                  <tr>
                    <th className="px-3 py-2.5 w-14">Row</th>
                    <th className="px-3 py-2.5">Brand Name *</th>
                    <th className="px-3 py-2.5 w-16 text-right">Remove</th>
                  </tr>
                ) : importType === 'models' ? (
                  <tr>
                    <th className="px-3 py-2.5 w-14">Row</th>
                    <th className="px-3 py-2.5 min-w-[200px]">Phone Model Image</th>
                    <th className="px-3 py-2.5 min-w-[160px]">Phone Brand *</th>
                    <th className="px-3 py-2.5 min-w-[200px]">Model Name *</th>
                    <th className="px-3 py-2.5 w-16 text-right">Remove</th>
                  </tr>
                ) : (
                  <tr>
                    <th className="px-3 py-2.5 w-12">Row</th>
                    <th className="px-3 py-2.5 min-w-[240px]">Product Images (max {maxImagesPerProduct})</th>
                    <th className="px-3 py-2.5 min-w-[220px]">Name, SKU &amp; Description</th>
                    <th className="px-3 py-2.5 min-w-[200px]">Category &amp; Compatible Models</th>
                    <th className="px-3 py-2.5 min-w-[140px]">Price &amp; Stock</th>
                    <th className="px-3 py-2.5 min-w-[220px]">Features &amp; Specifications</th>
                    <th className="px-3 py-2.5 w-14 text-right">Remove</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {rows.map((r, idx) => {
                  const rowNum = idx + 2
                  const imgs = rowImages[idx] || []

                  if (importType === 'brands') {
                    return (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-mono text-slate-500">{rowNum}</td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={r.brandName || ''}
                            onChange={(e) => updateRowField(idx, 'brandName', e.target.value)}
                            placeholder="Brand name"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => deleteRow(idx)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 bg-transparent border-none cursor-pointer"
                            title="Remove row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    )
                  }

                  if (importType === 'models') {
                    return (
                      <tr key={idx} className="align-top">
                        <td className="px-3 py-2.5 font-mono text-slate-500">{rowNum}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2.5">
                            {imgs[0]?.previewUrl ? (
                              <div className="relative">
                                <img
                                  src={imgs[0].previewUrl}
                                  alt={r.modelName || 'Model'}
                                  className="w-12 h-12 object-contain rounded-lg border border-slate-200 bg-slate-50"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeRowImage(idx, imgs[0].key)}
                                  className="absolute -top-1 -right-1 rounded-full bg-white border border-slate-200 px-1 text-[10px] font-bold text-rose-600 cursor-pointer"
                                >
                                  ×
                                </button>
                              </div>
                            ) : null}
                            <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB] bg-blue-50/50 hover:bg-blue-100/70 px-2.5 py-1.5 text-[11px] font-semibold text-[#2563EB] cursor-pointer">
                              <ImagePlus className="h-3.5 w-3.5" />
                              <span>{imgs[0] ? 'Change' : 'Upload Image'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  handleRowImagesSelect(idx, e.target.files, true)
                                  e.target.value = ''
                                }}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            value={r.phoneBrand || ''}
                            onChange={(e) => updateRowField(idx, 'phoneBrand', e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                          >
                            <option value="">Select Brand</option>
                            {catalogMeta.brands.map((b) => (
                              <option key={b._id} value={b.name}>
                                {b.name}
                              </option>
                            ))}
                            {r.phoneBrand &&
                              !catalogMeta.brands.some(
                                (b) => b.name.toLowerCase() === r.phoneBrand.toLowerCase()
                              ) && <option value={r.phoneBrand}>{r.phoneBrand} (not found)</option>}
                          </select>
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="text"
                            value={r.modelName || ''}
                            onChange={(e) => updateRowField(idx, 'modelName', e.target.value)}
                            placeholder="Model name"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => deleteRow(idx)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 bg-transparent border-none cursor-pointer"
                            title="Remove row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    )
                  }

                  return (
                    <tr key={idx} className="align-top">
                      <td className="px-3 py-3 font-mono text-slate-500">{rowNum}</td>
                      <td className="px-3 py-3 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <label className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer">
                            <ImagePlus className="h-3.5 w-3.5" />
                            <span>Add Images</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={(e) => {
                                handleRowImagesSelect(idx, e.target.files, false)
                                e.target.value = ''
                              }}
                              className="hidden"
                            />
                          </label>
                          <label className="inline-flex items-center gap-1 rounded-lg border border-[#2563EB] bg-white hover:bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#2563EB] cursor-pointer">
                            <FolderOpen className="h-3.5 w-3.5" />
                            <span>Folder</span>
                            <input
                              type="file"
                              webkitdirectory=""
                              directory=""
                              multiple
                              accept="image/*"
                              onChange={(e) => {
                                handleRowImagesSelect(idx, e.target.files, false)
                                e.target.value = ''
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>

                        {imgs.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {imgs.map((img, imgIdx) => (
                              <div
                                key={img.key}
                                className="relative rounded-lg border border-slate-200 bg-slate-50 p-1"
                              >
                                {img.previewUrl ? (
                                  <img
                                    src={img.previewUrl}
                                    alt={img.name}
                                    title={img.name}
                                    className="w-12 h-12 object-contain rounded bg-white"
                                  />
                                ) : (
                                  <div className="w-12 h-12 flex items-center justify-center bg-rose-50 text-[9px] text-rose-600 font-bold rounded">
                                    Invalid
                                  </div>
                                )}
                                {imgIdx === 0 && (
                                  <span className="absolute top-0.5 left-0.5 rounded bg-[#2563EB] px-1 text-[8px] font-bold text-white">
                                    Primary
                                  </span>
                                )}
                                <div className="flex items-center justify-center gap-0.5 mt-0.5">
                                  {imgIdx > 0 && (
                                    <button
                                      type="button"
                                      title="Make Primary"
                                      onClick={() => makePrimaryRowImage(idx, imgIdx)}
                                      className="text-[9px] font-bold px-1 rounded bg-blue-100 text-[#102A56] border-none cursor-pointer"
                                    >
                                      ★
                                    </button>
                                  )}
                                  {imgIdx > 0 && (
                                    <button
                                      type="button"
                                      title="Move Left"
                                      onClick={() => reorderRowImage(idx, imgIdx, imgIdx - 1)}
                                      className="text-[9px] font-bold px-1 rounded bg-slate-200 text-slate-700 border-none cursor-pointer"
                                    >
                                      ←
                                    </button>
                                  )}
                                  {imgIdx < imgs.length - 1 && (
                                    <button
                                      type="button"
                                      title="Move Right"
                                      onClick={() => reorderRowImage(idx, imgIdx, imgIdx + 1)}
                                      className="text-[9px] font-bold px-1 rounded bg-slate-200 text-slate-700 border-none cursor-pointer"
                                    >
                                      →
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    title="Remove Image"
                                    onClick={() => removeRowImage(idx, img.key)}
                                    className="text-[9px] font-bold px-1 rounded bg-rose-100 text-rose-700 border-none cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 space-y-1.5">
                        <input
                          type="text"
                          value={r.name || ''}
                          onChange={(e) => updateRowField(idx, 'name', e.target.value)}
                          placeholder="Product name"
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-[#102A56]"
                        />
                        <input
                          type="text"
                          value={r.sku || ''}
                          onChange={(e) => updateRowField(idx, 'sku', e.target.value.toUpperCase())}
                          placeholder="SKU"
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-mono"
                        />
                        <textarea
                          rows={2}
                          value={r.description || ''}
                          onChange={(e) => updateRowField(idx, 'description', e.target.value)}
                          placeholder="Description"
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                        />
                      </td>
                      <td className="px-3 py-3 space-y-1.5">
                        <select
                          value={r.category || ''}
                          onChange={(e) => updateRowField(idx, 'category', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                        >
                          <option value="">Select Category</option>
                          {catalogMeta.categories.map((c) => (
                            <option key={c._id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                          {r.category &&
                            !catalogMeta.categories.some(
                              (c) => c.name.toLowerCase() === r.category.toLowerCase()
                            ) && <option value={r.category}>{r.category} (not found)</option>}
                        </select>
                        <textarea
                          rows={2}
                          value={r.compatibleModels || ''}
                          onChange={(e) => updateRowField(idx, 'compatibleModels', e.target.value)}
                          placeholder="Apple iPhone 15 Pro Max, ..."
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                        />
                      </td>
                      <td className="px-3 py-3 space-y-1.5">
                        <input
                          type="number"
                          min={1}
                          value={r.price || ''}
                          onChange={(e) => updateRowField(idx, 'price', e.target.value)}
                          placeholder="Price (₹)"
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold"
                        />
                        <input
                          type="number"
                          min={0}
                          value={r.stock || ''}
                          onChange={(e) => updateRowField(idx, 'stock', e.target.value)}
                          placeholder="Stock"
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                        />
                        <input
                          type="number"
                          min={0}
                          value={r.lowStockThreshold || ''}
                          onChange={(e) => updateRowField(idx, 'lowStockThreshold', e.target.value)}
                          placeholder="Low threshold"
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                        />
                      </td>
                      <td className="px-3 py-3 space-y-1.5">
                        <textarea
                          rows={2}
                          value={r.features || ''}
                          onChange={(e) => updateRowField(idx, 'features', e.target.value)}
                          placeholder="Features (comma separated)"
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                        />
                        <textarea
                          rows={2}
                          value={r.specifications || ''}
                          onChange={(e) => updateRowField(idx, 'specifications', e.target.value)}
                          placeholder='{"Hardness":"9H"}'
                          className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-mono"
                        />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => deleteRow(idx)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 bg-transparent border-none cursor-pointer"
                          title="Remove row"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={!validation.canImport || importing}
              onClick={handleStartImport}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] px-6 py-2.5 text-sm font-bold text-white border-none cursor-pointer disabled:opacity-40"
            >
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              {importing ? 'Importing...' : 'Confirm & Start Import'}
            </button>
          </div>
        </div>
      )}

      {/* Progress & Final Report */}
      {job && (
        <div className="rounded-2xl border border-blue-200 bg-white p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#102A56] m-0">Import Status: {job.status}</h3>
            <span className="text-sm font-extrabold text-[#2563EB]">{job.progress?.percentage || 0}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-[#2563EB] transition-all duration-300" style={{ width: `${job.progress?.percentage || 0}%` }} />
          </div>
          <p className="text-xs text-slate-600 m-0">{job.progress?.currentStage}</p>

          {job.status === 'COMPLETED' && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-sm">
                <CheckCircle2 className="h-4 w-4" /> Completed bulk import
              </div>
              <div>
                Brands: <strong>{job.summary?.brandsCreated || 0} created</strong>, <strong>{job.summary?.brandsReused || 0} reused</strong> •
                Models: <strong>{job.summary?.modelsCreated || 0} created</strong>, <strong>{job.summary?.modelsReused || 0} reused</strong> •
                Products: <strong>{job.summary?.productsCreated || 0} created</strong>, <strong>{job.summary?.productsSkipped || 0} skipped</strong> •
                Images Uploaded: <strong>{job.summary?.imagesUploaded || 0}</strong>
              </div>
            </div>
          )}

          {job.status === 'FAILED' && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{job.errorMessage || 'Import failed; uploaded images were cleaned up.'}</span>
            </div>
          )}
        </div>
      )}
      {addModelModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setAddModelModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-[#102A56] m-0">Add Missing Phone Model</h2>
              <button
                type="button"
                onClick={() => setAddModelModalOpen(false)}
                className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 bg-transparent border-none cursor-pointer font-bold"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateMissingModel} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Brand *</label>
                <select
                  required
                  value={newModelForm.brandId}
                  onChange={(e) => setNewModelForm((prev) => ({ ...prev, brandId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select brand</option>
                  {catalogMeta.brands.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Model Name *</label>
                <input
                  required
                  type="text"
                  value={newModelForm.name}
                  onChange={(e) => setNewModelForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. iPhone 18 Pro Max"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Model Image (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingModelImg}
                  onChange={handleModelImageUpload}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#2563EB] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                {uploadingModelImg && (
                  <p className="text-[11px] text-[#2563EB] mt-1 mb-0">Uploading image...</p>
                )}
                {newModelForm.image && (
                  <img
                    src={newModelForm.image}
                    alt="Model preview"
                    className="mt-2 w-full h-24 object-contain rounded-xl border border-slate-200 bg-slate-50"
                  />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModelModalOpen(false)}
                  className="rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingNewModel || uploadingModelImg}
                  className="rounded-full bg-[#2563EB] hover:bg-[#1d4ed8] px-6 py-2 text-xs font-semibold text-white border-none cursor-pointer disabled:opacity-50"
                >
                  {savingNewModel ? 'Saving...' : 'Save Model'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default function VendorBulkImportPage() {
  return <VendorShell>{({ entitlements }) => <BulkImportContent entitlements={entitlements} />}</VendorShell>
}
