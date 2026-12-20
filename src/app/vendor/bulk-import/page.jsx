'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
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

function normalizeRelPath(raw) {
  return String(raw || '')
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/^(\.\/)+/, '')
    .replace(/^\/+/, '')
    .trim()
}

function stripRootFolder(relPath) {
  const parts = normalizeRelPath(relPath).split('/')
  if (parts.length >= 2) {
    return parts.slice(1).join('/')
  }
  return normalizeRelPath(relPath)
}

function isDirectImageUrlOrDataUri(val) {
  const s = String(val || '').trim()
  return /^https?:\/\/.+/i.test(s) || /^data:image\/.+;base64,.+/i.test(s)
}

function BulkImportContent() {
  const folderInputRef = useRef(null)
  const fallbackInputRef = useRef(null)

  const [importType, setImportType] = useState('brands')
  const [supportsDirectory, setSupportsDirectory] = useState(true)
  const [spreadsheetFile, setSpreadsheetFile] = useState(null)
  const [rows, setRows] = useState([])
  const [selectedImages, setSelectedImages] = useState([])
  const [fallbackPrefix, setFallbackPrefix] = useState('products/')

  const [catalogMeta, setCatalogMeta] = useState({ brands: [], models: [], categories: [] })
  const [importing, setImporting] = useState(false)
  const [job, setJob] = useState(null)
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const inp = document.createElement('input')
      setSupportsDirectory('webkitdirectory' in inp)
    }
    vendorFetch('/api/vendor/catalog-options')
      .then((res) => {
        setCatalogMeta({
          brands: res.allBrands || res.brands || [],
          models: res.allPhoneModels || res.phoneModels || [],
          categories: res.categories || [],
        })
      })
      .catch(() => {})
  }, [job?.status])

  useEffect(() => {
    return () => {
      selectedImages.forEach((img) => {
        if (img.previewUrl) URL.revokeObjectURL(img.previewUrl)
      })
    }
  }, [selectedImages])

  const switchTab = (nextTab) => {
    setImportType(nextTab)
    setSpreadsheetFile(null)
    setRows([])
    setSelectedImages([])
    setFallbackPrefix(nextTab === 'models' ? 'phones/' : 'products/')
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
      const buffer = await file.arrayBuffer()
      const wb = XLSX.read(buffer, { type: 'array' })
      const firstSheet = wb.Sheets[wb.SheetNames[0]]
      const parsedRows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' })
      setSpreadsheetFile(file)
      setRows(parsedRows)
    } catch {
      setApiError('Could not read the spreadsheet. Please use the downloadable template.')
    }
  }

  const handleFolderSelect = (e, isFallback = false) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    setApiError('')
    setJob(null)

    const prefix = normalizeRelPath(fallbackPrefix)
    const mapped = files
      .filter((f) => !f.name.startsWith('.'))
      .map((file, idx) => {
        const rawRel = file.webkitRelativePath
          ? file.webkitRelativePath
          : isFallback && prefix
            ? `${prefix.replace(/\/$/, '')}/${file.name}`
            : file.name
        const cleanFull = normalizeRelPath(rawRel)
        const relPath = file.webkitRelativePath ? stripRootFolder(cleanFull) : cleanFull
        const validFormat = ALLOWED_MIME.has(file.type) && ALLOWED_EXT.test(file.name)
        const validSize = file.size <= MAX_IMAGE_BYTES

        return {
          id: `${cleanFull}-${idx}-${Date.now()}`,
          file,
          relPath,
          fullPath: cleanFull,
          previewUrl: validFormat ? URL.createObjectURL(file) : null,
          validFormat,
          validSize,
        }
      })

    setSelectedImages(mapped)
  }

  const removeImage = (id) => {
    setSelectedImages((prev) => {
      const target = prev.find((i) => i.id === id)
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((i) => i.id !== id)
    })
  }

  const validation = useMemo(() => {
    const errors = []
    const imgLookup = new Map()
    const invalidImages = []

    if (importType !== 'brands') {
      selectedImages.forEach((img) => {
        if (!img.validFormat || !img.validSize) {
          invalidImages.push(img)
          errors.push({
            sheet: 'Images',
            row: '-',
            field: img.relPath,
            message: !img.validFormat ? 'Unsupported format (use JPG, PNG, or WEBP)' : 'Image exceeds 5 MB',
          })
          return
        }
        imgLookup.set(img.relPath.toLowerCase(), img)
        imgLookup.set(img.fullPath.toLowerCase(), img)
        const baseName = img.fullPath.split('/').pop()?.toLowerCase()
        if (baseName && !imgLookup.has(baseName)) {
          imgLookup.set(baseName, img)
        }
      })
    }

    const matchedKeys = new Set()
    const missingRefs = []

    const checkRef = (sheet, rowNum, field, val, allowMultiple = false) => {
      if (!val || !String(val).trim()) return
      const refs = allowMultiple
        ? String(val).split(',').map((s) => s.trim()).filter(Boolean)
        : [String(val).trim()]
      for (const trimmed of refs) {
        if (isDirectImageUrlOrDataUri(trimmed)) continue
        const clean = normalizeRelPath(trimmed)
        const key = clean.toLowerCase()
        if (!imgLookup.has(key)) {
          missingRefs.push(clean)
          errors.push({ sheet, row: rowNum, field, message: `Missing image "${clean}" in selected folder (or enter an https:// URL)` })
        } else {
          matchedKeys.add(imgLookup.get(key).relPath.toLowerCase())
        }
      }
    }

    if (importType === 'brands') {
      const seen = new Set()
      rows.forEach((r, i) => {
        const row = i + 2
        const name = String(r.brandName || r.name || '').trim()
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
        const brandName = String(r.phoneBrand || r.brandName || '').trim()
        const modelName = String(r.modelName || r.name || '').trim()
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
        checkRef('PhoneModels', row, 'phoneImage', r.phoneImage)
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
        const name = String(r.name || r.productName || '').trim()
        const sku = String(r.sku || r.productSKU || '').trim().toUpperCase()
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
                message: `Phone model "${cm}" not found. Create this phone model first.`,
              })
            }
          })
        }
        checkRef('Products', row, 'productImage', r.productImage, true)
      })
    }

    const unusedCount = selectedImages.filter(
      (img) => img.validFormat && img.validSize && !matchedKeys.has(img.relPath.toLowerCase())
    ).length

    return {
      totalRows: rows.length,
      matchedCount: matchedKeys.size,
      missingCount: missingRefs.length,
      unusedCount,
      invalidImageCount: invalidImages.length,
      errors,
      canImport: Boolean(spreadsheetFile) && rows.length > 0 && errors.length === 0,
    }
  }, [importType, rows, selectedImages, spreadsheetFile, catalogMeta])

  const handleStartImport = async () => {
    if (!validation.canImport) return
    setImporting(true)
    setApiError('')
    setJob(null)

    try {
      const formData = new FormData()
      formData.append('importType', importType)
      formData.append('spreadsheet', spreadsheetFile)
      if (importType !== 'brands') {
        const relPaths = []
        selectedImages.forEach((img) => {
          if (img.validFormat && img.validSize) {
            formData.append('images', img.file)
            relPaths.push(img.relPath)
          }
        })
        formData.append('imageRelativePaths', JSON.stringify(relPaths))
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
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#DBEAFE] text-[#102A56] mb-1.5">
            Excel / CSV + Direct Image URL or Folder
          </span>
          <h1 className="text-2xl font-extrabold text-[#102A56] m-0">Bulk Catalogue Import</h1>
          <p className="text-sm text-slate-600 mt-1 mb-0">
            Enter an image URL directly in Excel/CSV or select a local image folder — no ZIP required.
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

      {apiError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-center gap-2">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Upload Cards */}
      <div className={`grid grid-cols-1 ${importType === 'brands' ? '' : 'lg:grid-cols-2'} gap-5 items-stretch`}>
        {/* Step 1: Spreadsheet */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4 shadow-2xs h-full">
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
                  ? 'Column required: brandName (no logo required)'
                  : importType === 'models'
                    ? 'Columns: phoneBrand, modelName, phoneImage (URL or relative path)'
                    : 'Columns: name, sku, price, category, stock, lowStockThreshold, compatibleModels, productImage (URL or path), description, features, specifications'}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <input
              type="file"
              accept=".xlsx,.csv"
              onChange={handleSpreadsheetChange}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-[#2563EB] file:px-4 file:py-2.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#1d4ed8] cursor-pointer"
            />

            {spreadsheetFile && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                <strong>{spreadsheetFile.name}</strong> • {rows.length} row(s) detected
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Image Folder (Optional if URLs are entered in Excel) */}
        {importType !== 'brands' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4 shadow-2xs h-full">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                <FolderOpen className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#102A56] m-0">
                  Step 2: Select {importType === 'models' ? 'Phone Model' : 'Product'} Image Folder (Optional)
                </h2>
                <p className="text-xs text-slate-500 mt-1 mb-0 leading-relaxed">
                  Only needed if your spreadsheet uses local relative paths instead of https:// image URLs.
                </p>
              </div>
            </div>

            <input
              ref={folderInputRef}
              type="file"
              webkitdirectory=""
              directory=""
              multiple
              accept="image/*"
              onChange={(e) => handleFolderSelect(e, false)}
              className="hidden"
            />
            <input
              ref={fallbackInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => handleFolderSelect(e, true)}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] px-4 py-2.5 text-xs font-semibold text-white border-none cursor-pointer"
              >
                <FolderOpen className="h-4 w-4" />
                Select Image Folder
              </button>
              {selectedImages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedImages([])}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear Folder
                </button>
              )}
            </div>

            {!supportsDirectory && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
                <div>Directory upload unsupported. Select multiple files with folder prefix:</div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={fallbackPrefix}
                    onChange={(e) => setFallbackPrefix(e.target.value)}
                    className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => fallbackInputRef.current?.click()}
                    className="rounded-lg bg-amber-700 px-3 py-1 text-xs font-semibold text-white border-none cursor-pointer"
                  >
                    Select Files
                  </button>
                </div>
              </div>
            )}

            <div className="text-xs text-slate-600">
              Selected: <strong>{selectedImages.length}</strong> • Matched: <strong>{validation.matchedCount}</strong> • Unused: <strong>{validation.unusedCount}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Validation & Preview */}
      {(spreadsheetFile || selectedImages.length > 0) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs">
          <h2 className="text-base font-bold text-[#102A56] m-0">Pre-Import Validation &amp; Preview</h2>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Rows', value: validation.totalRows },
              { label: 'Matched Images', value: validation.matchedCount },
              { label: 'Missing Images', value: validation.missingCount, danger: validation.missingCount > 0 },
              { label: 'Invalid Images', value: validation.invalidImageCount, danger: validation.invalidImageCount > 0 },
              { label: 'Errors', value: validation.errors.length, danger: validation.errors.length > 0 },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200 bg-[#F1F5F9]/60 p-3">
                <div className="text-[11px] font-semibold text-slate-500 uppercase">{s.label}</div>
                <div className={`text-xl font-extrabold mt-0.5 ${s.danger ? 'text-rose-600' : 'text-[#102A56]'}`}>
                  {s.value}
                </div>
              </div>
            ))}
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
                      <td className="px-3.5 py-2 text-rose-800">{err.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {importType !== 'brands' && selectedImages.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 max-h-56 overflow-y-auto p-1">
              {selectedImages.slice(0, 60).map((img) => (
                <div key={img.id} className="relative rounded-xl border border-slate-200 bg-slate-50 p-1.5 space-y-1">
                  {img.previewUrl ? (
                    <img src={img.previewUrl} alt={img.relPath} className="w-full h-16 object-contain rounded-lg bg-white" />
                  ) : (
                    <div className="w-full h-16 rounded-lg bg-rose-50 flex items-center justify-center text-[10px] text-rose-600 font-bold">
                      Invalid
                    </div>
                  )}
                  <div className="text-[10px] font-mono text-slate-600 truncate" title={img.relPath}>
                    {img.relPath}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeImage(img.id)}
                    className="absolute top-1 right-1 rounded-full bg-white border border-slate-200 p-0.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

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
                <CheckCircle2 className="h-4 w-4" /> Bulk Import Completed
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
    </div>
  )
}

export default function VendorBulkImportPage() {
  return <VendorShell>{() => <BulkImportContent />}</VendorShell>
}
