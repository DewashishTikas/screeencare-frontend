'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Loader2,
  AlertCircle,
  Search,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react'
import { adminFetch } from '../_lib/adminApi'

const STATUS_BADGES = {
  NOT_SUBMITTED: 'bg-slate-100 text-slate-600 border-slate-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  UNDER_REVIEW: 'bg-blue-50 text-blue-700 border-blue-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  RESUBMISSION_REQUIRED: 'bg-orange-50 text-orange-700 border-orange-200',
}

function normStatus(s) {
  return String(s || 'PENDING').toUpperCase()
}

function openPdfInNewTab(dataUrlOrUrl) {
  if (!dataUrlOrUrl || typeof window === 'undefined') return
  if (!String(dataUrlOrUrl).startsWith('data:')) {
    window.open(dataUrlOrUrl, '_blank', 'noopener,noreferrer')
    return
  }
  try {
    const [header, base64] = String(dataUrlOrUrl).split(',')
    const mimeMatch = header.match(/data:([^;]+)/)
    const mime = mimeMatch ? mimeMatch[1] : 'application/pdf'
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    const blob = new Blob([bytes], { type: mime })
    const blobUrl = URL.createObjectURL(blob)
    window.open(blobUrl, '_blank', 'noopener,noreferrer')
  } catch {
    window.open(dataUrlOrUrl, '_blank', 'noopener,noreferrer')
  }
}

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState([])
  const [filter, setFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [docRequestModal, setDocRequestModal] = useState(null)
  const [requestedDocsText, setRequestedDocsText] = useState('')
  const [docRequestNote, setDocRequestNote] = useState('')
  const [previewDoc, setPreviewDoc] = useState(null)

  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await adminFetch('/admin/vendors')
        if (active) setVendors(res.vendors || [])
      } catch (err) {
        if (active) showToast('error', err.message || 'Failed to load vendor applications')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const handleToggleCheck = async (vendor, field) => {
    const nextChecklist = {
      businessVerified: Boolean(vendor.verificationChecklist?.businessVerified),
      addressVerified: Boolean(vendor.verificationChecklist?.addressVerified),
      documentVerified: Boolean(vendor.verificationChecklist?.documentVerified),
      [field]: !vendor.verificationChecklist?.[field],
    }

    const prev = vendors
    setVendors((curr) =>
      curr.map((v) =>
        v._id === vendor._id ? { ...v, verificationChecklist: nextChecklist } : v
      )
    )

    try {
      const res = await adminFetch(`/admin/vendors/${vendor._id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationChecklist: nextChecklist }),
      })
      setVendors((curr) =>
        curr.map((v) => (v._id === vendor._id ? res.vendor : v))
      )
    } catch (err) {
      setVendors(prev)
      showToast('error', err.message || 'Failed to update verification checklist')
    }
  }

  const handleDecision = async (
    vendorId,
    verificationStatus,
    rejectionReason = '',
    extra = {}
  ) => {
    const prev = vendors
    setVendors((curr) =>
      curr.map((v) =>
        v._id === vendorId
          ? {
              ...v,
              verificationStatus,
              rejectionReason,
              ...(verificationStatus === 'APPROVED'
                ? {
                    verificationChecklist: {
                      businessVerified: true,
                      addressVerified: true,
                      documentVerified: true,
                    },
                  }
                : {}),
            }
          : v
      )
    )

    try {
      const res = await adminFetch(`/admin/vendors/${vendorId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus, rejectionReason, ...extra }),
      })
      setVendors((curr) =>
        curr.map((v) =>
          v._id === vendorId
            ? { ...res.vendor, documents: v.documents }
            : v
        )
      )
      showToast('success', `Vendor updated (${verificationStatus.replace(/_/g, ' ')}).`)
    } catch (err) {
      setVendors(prev)
      showToast('error', err.message || 'Failed to update vendor status')
    }
  }

  const handleRequestDocument = async (vendorId, documentName, description) => {
    if (!documentName?.trim() || !description?.trim()) {
      showToast('error', 'Document name and description are required.')
      return
    }
    try {
      const res = await adminFetch(`/admin/vendors/${vendorId}/request-document`, {
        method: 'POST',
        body: JSON.stringify({
          documentName: documentName.trim(),
          description: description.trim(),
        }),
      })
      setVendors((curr) =>
        curr.map((v) =>
          v._id === vendorId
            ? {
                ...v,
                ...res.vendor,
                verificationRecord: res.verificationRecord,
                documents: res.verificationRecord?.documents || v.documents,
              }
            : v
        )
      )
      setDocRequestModal(null)
      showToast('success', `Document request sent for "${documentName.trim()}".`)
    } catch (err) {
      showToast('error', err.message || 'Failed to send document request')
    }
  }

  const handleReviewDocRequest = async (vendorId, requestId, status, reviewNote = '') => {
    try {
      const res = await adminFetch(`/admin/vendors/${vendorId}/document-requests/${requestId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewNote }),
      })
      setVendors((curr) =>
        curr.map((v) =>
          v._id === vendorId
            ? { ...v, verificationRecord: res.verificationRecord }
            : v
        )
      )
      showToast('success', `Document request marked as ${status}.`)
    } catch (err) {
      showToast('error', err.message || 'Failed to update document request')
    }
  }

  const counts = useMemo(() => {
    return {
      all: vendors.length,
      pending: vendors.filter((v) => {
        const st = normStatus(v.verificationStatus)
        return st === 'PENDING' || st === 'UNDER_REVIEW' || st === 'RESUBMISSION_REQUIRED'
      }).length,
      approved: vendors.filter((v) => normStatus(v.verificationStatus) === 'APPROVED').length,
      rejected: vendors.filter((v) => normStatus(v.verificationStatus) === 'REJECTED').length,
    }
  }, [vendors])

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return vendors.filter((v) => {
      const status = normStatus(v.verificationStatus)
      if (filter === 'pending' && !['PENDING', 'UNDER_REVIEW', 'RESUBMISSION_REQUIRED'].includes(status)) return false
      if (filter === 'approved' && status !== 'APPROVED') return false
      if (filter === 'rejected' && status !== 'REJECTED') return false
      if (!q) return true
      return (
        String(v.businessName || v.shopName || '').toLowerCase().includes(q) ||
        String(v.ownerName || v.contactPerson || '').toLowerCase().includes(q) ||
        String(v.city || '').toLowerCase().includes(q) ||
        String(v.gstNumber || '').toLowerCase().includes(q) ||
        String(v.mobileNumber || '').toLowerCase().includes(q)
      )
    })
  }, [vendors, filter, searchQuery])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span>Loading vendor registrations...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Vendor Verification &amp; Approvals
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Verify business details, shop addresses, and proof documents before approving supplier subscriptions.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['all', 'pending', 'approved', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                filter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st} ({counts[st]})
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by business name, owner, city, GST, or phone..."
          className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
        />
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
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

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No vendor applications found.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((vendor) => {
            const chk = vendor.verificationChecklist || {}
            return (
              <div
                key={vendor._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Building2 className="h-4 w-4 text-slate-500" />
                      <h2 className="text-lg font-bold text-slate-900 m-0">
                        {vendor.businessName || vendor.shopName}
                      </h2>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          STATUS_BADGES[normStatus(vendor.verificationStatus)] || STATUS_BADGES.PENDING
                        }`}
                      >
                        {normStatus(vendor.verificationStatus).replace(/_/g, ' ')}
                      </span>
                      {vendor.subscriptionStatus === 'active' && (
                        <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold uppercase text-blue-700">
                          {vendor.subscriptionPlan} ({vendor.billingCycle})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 m-0">
                      Owner: <strong>{vendor.ownerName || vendor.contactPerson}</strong> • {vendor.businessType || 'Supplier'} • GST:{' '}
                      <strong>{vendor.gstNumber || 'N/A'}</strong>
                    </p>
                    <p className="text-xs text-slate-500 m-0">
                      {vendor.businessEmail || vendor.userId?.email} • {vendor.mobileNumber}
                    </p>
                    <p className="text-xs text-slate-500 m-0">
                      {vendor.shopAddress}, {vendor.city} {vendor.pincode}
                    </p>
                    {(() => {
                      const docs =
                        vendor.documents?.length > 0
                          ? vendor.documents
                          : vendor.documentData
                            ? [{ name: vendor.documentName || 'Business Proof', urlOrData: vendor.documentData }]
                            : []
                      if (docs.length === 0) return null
                      return (
                        <div className="pt-2 flex flex-wrap gap-2.5">
                          {docs.map((doc, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  docs,
                                  index: idx,
                                  shopName: vendor.businessName || vendor.shopName,
                                })
                              }
                              className="group inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2 pr-3.5 hover:border-blue-300 hover:bg-blue-50/40 transition-colors cursor-pointer text-left"
                            >
                              {String(doc.urlOrData).startsWith('data:application/pdf') ? (
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 text-rose-600">
                                  <FileText className="h-5 w-5" />
                                </div>
                              ) : (
                                <img
                                  src={doc.urlOrData}
                                  alt={doc.name || 'Business Proof'}
                                  className="h-12 w-12 shrink-0 rounded-lg object-cover border border-slate-200 bg-white"
                                />
                              )}
                              <div>
                                <div className="text-xs font-semibold text-slate-800 group-hover:text-blue-700 max-w-[160px] truncate">
                                  {doc.name || `Document ${idx + 1}`}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  Click to preview
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )
                    })()}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(() => {
                      const docs =
                        vendor.documents?.length > 0
                          ? vendor.documents
                          : vendor.documentData
                            ? [{ name: vendor.documentName || 'Business Proof', urlOrData: vendor.documentData }]
                            : []
                      if (docs.length === 0) return null
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              docs,
                              index: 0,
                              shopName: vendor.businessName || vendor.shopName,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect Proof ({docs.length})
                        </button>
                      )
                    })()}
                    {normStatus(vendor.verificationStatus) === 'APPROVED' ? (
                      <button
                        type="button"
                        disabled
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-800 cursor-not-allowed"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Accepted
                      </button>
                    ) : normStatus(vendor.verificationStatus) === 'REJECTED' ? (
                      <button
                        type="button"
                        disabled
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-100 border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-800 cursor-not-allowed"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Rejected
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDecision(vendor._id, 'UNDER_REVIEW')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                        >
                          Under Review
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(vendor._id, 'APPROVED')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer border-none"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDocRequestModal(vendor)
                            setRequestedDocsText(vendor.verificationRecord?.requestedDocuments || '')
                            setDocRequestNote(vendor.rejectionReason || '')
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100 cursor-pointer"
                        >
                          Ask Document Verification
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectModal(vendor)
                            setRejectReason(vendor.rejectionReason || '')
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Step 3: Verification Checklist */}
                <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs font-medium text-slate-700">
                  <span className="inline-flex items-center gap-1 text-slate-400 font-semibold">
                    <Clock className="h-3.5 w-3.5" /> Verification Checklist:
                  </span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(chk.businessVerified)}
                      onChange={() => handleToggleCheck(vendor, 'businessVerified')}
                    />
                    Business details
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(chk.addressVerified)}
                      onChange={() => handleToggleCheck(vendor, 'addressVerified')}
                    />
                    Address
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(chk.documentVerified)}
                      onChange={() => handleToggleCheck(vendor, 'documentVerified')}
                    />
                    Documents ({vendor.documentName || 'None uploaded'})
                  </label>
                </div>

                {/* Requested Documents Tracker */}
                {vendor.verificationRecord?.documentRequests?.length > 0 && (
                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Requested Additional Documents
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {vendor.verificationRecord.documentRequests.map((reqItem) => (
                        <div
                          key={reqItem._id}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">{reqItem.documentName}</span>
                            <span className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-white border border-slate-200 text-slate-700">
                              {String(reqItem.status || 'PENDING_SUBMISSION').replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="text-slate-600 m-0">{reqItem.description}</p>
                          {reqItem.uploadedDocument?.urlOrData && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <a
                                href={reqItem.uploadedDocument.urlOrData}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                              >
                                View Uploaded ({reqItem.uploadedDocument.name})
                              </a>
                              {reqItem.status !== 'APPROVED' && (
                                <button
                                  type="button"
                                  onClick={() => handleReviewDocRequest(vendor._id, reqItem._id, 'APPROVED')}
                                  className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold border-none cursor-pointer"
                                >
                                  Approve Doc
                                </button>
                              )}
                              {reqItem.status !== 'REJECTED' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const note = window.prompt('Reason for rejecting this document:', reqItem.reviewNote || 'Document unclear, please re-upload');
                                    if (note !== null) {
                                      handleReviewDocRequest(vendor._id, reqItem._id, 'REJECTED', note);
                                    }
                                  }}
                                  className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold border-none cursor-pointer"
                                >
                                  Reject Doc
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {vendor.rejectionReason &&
                  ['REJECTED', 'RESUBMISSION_REQUIRED'].includes(normStatus(vendor.verificationStatus)) && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs text-rose-700">
                    <strong>Feedback / Reason:</strong> {vendor.rejectionReason}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Document Proof Slider Modal */}
      {previewDoc && previewDoc.docs?.length > 0 && (() => {
        const docs = previewDoc.docs
        const activeIdx = Math.min(previewDoc.index || 0, docs.length - 1)
        const currentDoc = docs[activeIdx]
        const isPdf =
          String(currentDoc?.urlOrData || '').startsWith('data:application/pdf') ||
          String(currentDoc?.name || '').toLowerCase().endsWith('.pdf')

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
            onClick={() => setPreviewDoc(null)}
          >
            <div
              className="w-full max-w-3xl rounded-2xl bg-white p-5 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-slate-500 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 m-0 truncate">
                      {previewDoc.shopName} ({activeIdx + 1} of {docs.length})
                    </h3>
                    <p className="text-xs text-slate-500 m-0 truncate">
                      {currentDoc.name || `Document ${activeIdx + 1}`}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {isPdf && (
                    <button
                      type="button"
                      onClick={() => openPdfInNewTab(currentDoc.urlOrData)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 border-none cursor-pointer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open PDF
                    </button>
                  )}
                  <a
                    href={currentDoc.urlOrData}
                    download={currentDoc.name || `document-${activeIdx + 1}`}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 no-underline"
                  >
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(null)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 bg-transparent border-none cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="relative max-h-[65vh] min-h-[260px] overflow-auto rounded-xl bg-slate-50 flex items-center justify-center p-2">
                {docs.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc((prev) => ({
                          ...prev,
                          index: (activeIdx - 1 + docs.length) % docs.length,
                        }))
                      }
                      aria-label="Previous document"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 border-none cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc((prev) => ({
                          ...prev,
                          index: (activeIdx + 1) % docs.length,
                        }))
                      }
                      aria-label="Next document"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 border-none cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}

                {isPdf ? (
                  <div className="w-full space-y-3">
                    <iframe
                      src={currentDoc.urlOrData}
                      title={currentDoc.name || 'PDF Proof'}
                      className="w-full h-[55vh] rounded-lg border-0 bg-white"
                    />
                  </div>
                ) : (
                  <img
                    src={currentDoc.urlOrData}
                    alt={currentDoc.name || 'Business Proof'}
                    className="max-h-[60vh] w-auto rounded-lg object-contain"
                  />
                )}
              </div>

              {docs.length > 1 && (
                <div className="flex items-center justify-center gap-2 overflow-x-auto pt-1">
                  {docs.map((d, idx) => {
                    const thumbPdf = String(d?.urlOrData || '').startsWith('data:application/pdf')
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPreviewDoc((prev) => ({ ...prev, index: idx }))}
                        className={`h-12 w-12 shrink-0 rounded-lg overflow-hidden border-2 p-0 cursor-pointer bg-slate-50 flex items-center justify-center ${
                          idx === activeIdx ? 'border-blue-600' : 'border-slate-200 opacity-70 hover:opacity-100'
                        }`}
                      >
                        {thumbPdf ? (
                          <FileText className="h-5 w-5 text-rose-600" />
                        ) : (
                          <img src={d.urlOrData} alt={d.name} className="h-full w-full object-cover" />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )
      })()}

      {/* Reject Reason Modal */}
      {rejectModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setRejectModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-900 m-0">
              Reject {rejectModal.businessName || rejectModal.shopName}
            </h3>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection (shown to the vendor)..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-slate-900 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDecision(rejectModal._id, 'REJECTED', rejectReason)
                  setRejectModal(null)
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 border-none cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ask Document Verification Modal */}
      {docRequestModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDocRequestModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900 m-0">
                Ask Document Verification
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-0">
                Request specific verification documents from {docRequestModal.businessName || docRequestModal.shopName}.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['GST Certificate', 'Shop License', 'PAN Card', 'Address Proof', 'Cancelled Cheque'].map((docLabel) => (
                <button
                  key={docLabel}
                  type="button"
                  onClick={() =>
                    setRequestedDocsText((prev) =>
                      prev
                        ? prev.includes(docLabel)
                          ? prev
                          : `${prev}, ${docLabel}`
                        : docLabel
                    )
                  }
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  + {docLabel}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Requested Documents *
              </label>
              <input
                type="text"
                value={requestedDocsText}
                onChange={(e) => setRequestedDocsText(e.target.value)}
                placeholder="e.g. GST Certificate, Shop License"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Message / Instructions for Vendor
              </label>
              <textarea
                rows={3}
                value={docRequestNote}
                onChange={(e) => setDocRequestNote(e.target.value)}
                placeholder="Please upload clear copies of the requested documents..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocRequestModal(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handleRequestDocument(
                    docRequestModal._id,
                    requestedDocsText,
                    docRequestNote
                  )
                }
                className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 border-none cursor-pointer"
              >
                Send Document Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
